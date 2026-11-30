/* Runs the player's Python in a background worker, so a loop that never ends can be stopped
   without freezing the page. Messages in: {id, kind:"run"|"check", code, test, inputs}.
   Messages out: {ready} once Python has loaded, then {id, out, error, pass, message} per job. */
import { loadPyodide } from "./vendor/pyodide/pyodide.mjs";

const HELPERS = String.raw`
import sys, io, ast, traceback, builtins

class CheckFail(Exception):
    pass

OUT_CAP = 20000

TIPS = {
    "NameError": "Python doesn't know that name. Check the spelling, and make sure the variable is created before you use it. Text needs quotes around it.",
    "SyntaxError": "Python couldn't read this line. Look for a missing quote, bracket, colon, or a typo.",
    "IndentationError": "The spaces at the start of a line don't line up. Lines inside an if, loop or function need 4 more spaces than the line above.",
    "TabError": "Mixing tabs and spaces. Use the Tab key on the key row, which always inserts 4 spaces.",
    "TypeError": "A value is the wrong type for what you're doing, like adding text to a number. str() and int() convert between them.",
    "ValueError": "The type is right but the value isn't, like int('hello').",
    "ZeroDivisionError": "You divided by zero.",
    "IndexError": "That position doesn't exist. Lists start at 0, so the last item is at len(list) - 1.",
    "KeyError": "That key isn't in the dictionary. Use .get() or check with 'in' first.",
    "AttributeError": "That value doesn't have that method or attribute. Check the spelling and the type.",
    "EOFError": "The code asked for more input() than the lesson gives it.",
    "RecursionError": "A function kept calling itself and never stopped. Check the base case.",
    "UnboundLocalError": "You used a variable inside a function before giving it a value there.",
    "ModuleNotFoundError": "That module isn't available here. The standard library works.",
}

def explain(e):
    name = type(e).__name__
    lines = []
    line = None
    if isinstance(e, SyntaxError):
        line = e.lineno
        where = ("Line %d: " % e.lineno) if e.lineno else ""
        lines.append("%s%s: %s" % (where, name, e.msg))
        if e.text:
            lines.append("    " + e.text.rstrip("\n").strip())
    else:
        frames = [f for f in traceback.extract_tb(e.__traceback__) if f.filename == "<your code>"]
        if frames:
            f = frames[-1]
            line = f.lineno
            lines.append("Line %d: %s: %s" % (f.lineno, name, e))
            if f.line:
                lines.append("    " + f.line.strip())
        else:
            lines.append("%s: %s" % (name, e))
    tip = TIPS.get(name)
    return {"text": "\n".join(lines), "tip": tip or "", "type": name, "line": line}

class Capped(io.StringIO):
    def write(self, s):
        room = OUT_CAP - self.tell()
        if room > 0:
            super().write(str(s)[:room])
        return len(s)

def run_user(src, inputs=None, echo=False):
    """Runs the code with the given input() answers. Returns (output, namespace, error)."""
    out = Capped()
    feed = [str(x) for x in (inputs or [])]
    def fake_input(prompt=""):
        if echo:
            out.write(str(prompt))
        if not feed:
            raise EOFError("input() was called, but there is no more input to read")
        v = feed.pop(0)
        if echo:
            out.write(v + "\n")
        return v
    ns = {"__name__": "__main__", "__builtins__": builtins, "input": fake_input}
    old_out, old_err = sys.stdout, sys.stderr
    sys.stdout = sys.stderr = out
    err = None
    try:
        exec(compile(src, "<your code>", "exec"), ns)
    except SystemExit:
        pass
    except BaseException as e:
        err = e
    finally:
        sys.stdout, sys.stderr = old_out, old_err
    text = out.getvalue()
    if len(text) >= OUT_CAP:
        text += "\n... (output cut short)"
    return text, ns, err

def job_run(src, inputs):
    out, ns, err = run_user(src, inputs, True)
    return {"out": out, "error": explain(err) if err else None}

def job_check(src, test, inputs):
    out, ns, err = run_user(src, inputs)
    if err:
        return {"out": out, "error": explain(err), "pass": False, "message": "Your code stopped with an error. Fix it, then check again."}
    try:
        tree = ast.parse(src)
    except SyntaxError:
        tree = None
    def expect(cond, msg="Not quite yet."):
        if not cond:
            raise CheckFail(msg)
    def uses(*kinds):
        if tree is None: return False
        found = {type(n).__name__ for n in ast.walk(tree)}
        return all(k in found for k in kinds)
    def calls(name):
        if tree is None: return False
        for n in ast.walk(tree):
            if isinstance(n, ast.Call):
                f = n.func
                if (isinstance(f, ast.Name) and f.id == name) or (isinstance(f, ast.Attribute) and f.attr == name):
                    return True
        return False
    def need(name, kind="variable"):
        if name not in ns:
            raise CheckFail("Your code needs a %s called %s." % (kind, name))
        if kind == "function" and not callable(ns[name]):
            raise CheckFail("%s should be a function (use def)." % name)
        return ns[name]
    def run(inputs=None):
        o, n, e = run_user(src, inputs)
        if e:
            raise CheckFail("With input %r your code stopped with %s: %s" % (list(inputs or []), type(e).__name__, e))
        return o
    def lines(text=None):
        return [l.rstrip() for l in (out if text is None else text).strip("\n").split("\n")] if (out if text is None else text).strip() else []
    def same(a, b):
        return a.strip("\n").replace(" \n", "\n").rstrip() == b.strip("\n").replace(" \n", "\n").rstrip()
    def show(v):
        return repr(v)
    def capture(fn, *args, **kwargs):
        """Calls fn and returns (what it printed, what it returned)."""
        buf = io.StringIO()
        prev = sys.stdout
        sys.stdout = buf
        try:
            result = fn(*args, **kwargs)
        finally:
            sys.stdout = prev
        return buf.getvalue(), result
    env = dict(ns)
    env.update(out=out, src=src, ns=ns, expect=expect, uses=uses, calls=calls, need=need, run=run, lines=lines, same=same, show=show, capture=capture, CheckFail=CheckFail)
    old_out = sys.stdout
    sys.stdout = io.StringIO()
    try:
        exec(compile(test, "<check>", "exec"), env)
        return {"out": out, "error": None, "pass": True, "message": ""}
    except CheckFail as e:
        return {"out": out, "error": None, "pass": False, "message": str(e)}
    except Exception as e:
        frames = [f for f in traceback.extract_tb(e.__traceback__) if f.filename == "<your code>"]
        where = (" (line %d of your code)" % frames[-1].lineno) if frames else ""
        return {"out": out, "error": None, "pass": False, "message": "While checking, your code raised %s: %s%s" % (type(e).__name__, e, where)}
    finally:
        sys.stdout = old_out
`;

let py = null;
let jobRun, jobCheck;

async function boot() {
  try {
    py = await loadPyodide({ indexURL: new URL("./vendor/pyodide/", import.meta.url).href, stdout: () => {}, stderr: () => {} });
    py.runPython(HELPERS);
    jobRun = py.globals.get("job_run");
    jobCheck = py.globals.get("job_check");
    postMessage({ ready: true });
  } catch (e) {
    postMessage({ ready: false, failed: String(e && e.message || e) });
  }
}
const booting = boot();

function plain(proxy) {
  const r = proxy.toJs({ dict_converter: Object.fromEntries });
  proxy.destroy && proxy.destroy();
  return r;
}

onmessage = async (ev) => {
  const m = ev.data;
  await booting;
  if (!py) return postMessage({ id: m.id, out: "", error: { text: "Python failed to load.", tip: "" } });
  try {
    const inputs = py.toPy(m.inputs || []);
    const res = m.kind === "check" ? jobCheck(m.code, m.test || "", inputs) : jobRun(m.code, inputs);
    inputs.destroy();
    const r = plain(res);
    r.id = m.id;
    postMessage(r);
  } catch (e) {
    postMessage({ id: m.id, out: "", error: { text: String(e && e.message || e), tip: "" } });
  }
};
