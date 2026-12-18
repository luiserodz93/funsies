// Checks python/extras.js: every warm-up answer is exactly what Python prints, every bonus solution passes its
// check and every starter and known-wrong answer fails, and every example runs. Run: node python/tools/check_extras.mjs python
import fs from "fs"; import vm from "vm"; import path from "path";
const dir = path.resolve(process.argv[2] || "python");
const { loadPyodide } = await import(path.join(dir, "vendor/pyodide/pyodide.mjs"));
const src = fs.readFileSync(path.join(dir, "py-worker.js"), "utf8");
const HELPERS = src.slice(src.indexOf("String.raw`") + 11, src.indexOf("\n`;\n"));
const py = await loadPyodide({ indexURL: path.join(dir, "vendor/pyodide/") + "/", stdout: () => {}, stderr: () => {} });
py.runPython(HELPERS);
const jr = py.globals.get("job_run"), jc = py.globals.get("job_check");
const plain = p => p.toJs({ dict_converter: Object.fromEntries });
const ctx = { window: {} }; vm.createContext(ctx);
for (const f of ["lessons.js", "extras.js"]) vm.runInContext(fs.readFileSync(path.join(dir, f), "utf8"), ctx, { filename: f });
const COURSE = ctx.window.COURSE; let bad = 0, n = { warm: 0, fact: 0, bonus: 0, ex: 0 };
const fail = (...a) => { bad++; console.log("FAIL", ...a); };
const run = (code, inputs = []) => plain(jr(code, py.toPy(inputs), "", py.toPy({}), null));
const check = (code, test, inputs = []) => plain(jc(code, test, py.toPy(inputs), "", py.toPy({}), null));
const only = process.argv[3];
for (const ch of COURSE) for (const L of ch.lessons) {
  if (only && !L.id.startsWith(only)) continue;
  if (ch.project) continue;
  if (!L.bonus && !L.fact) fail(L.id, "no fact");
  if (!L.bonus && !L.warm) fail(L.id, "no warm-up");
  if (L.fact) n.fact++;
  if (L.warm) {
    n.warm++;
    const w = L.warm, r = run(w.code, w.inputs || []);
    const got = (r.error ? "ERROR:" + r.error.text.split("\n").filter(Boolean).pop() : r.out).replace(/\n$/, "");
    if (r.error && !w.error) fail(L.id, "warm-up raised", r.error.text);
    const want = w.choices[w.answer];
    if (w.error ? !(r.error && r.error.text.includes(want)) : got !== want) fail(L.id, "warm-up answer", JSON.stringify(want), "but prints", JSON.stringify(got));
    w.choices.forEach((c, i) => { if (i !== w.answer && c === want) fail(L.id, "duplicate choice"); });
    if (!w.why) fail(L.id, "warm-up has no why");
  }
  if (L.bonus) {
    n.bonus++;
    const ok = check(L.solution, L.test, L.inputs || []);
    if (!ok.pass) fail(L.id, "solution fails:", ok.message, ok.error && ok.error.text);
    const st = check(L.starter, L.test, L.inputs || []);
    if (st.pass) fail(L.id, "starter passes");
    if (!L.hints || L.hints.length !== 3) fail(L.id, "needs 3 hints");
    const ex = [...L.body.matchAll(/^~~~[^\n]*\n([\s\S]*?)^~~~\s*$/gm)].map(m => m[1]);
    for (const e of ex) { n.ex++; const r = run(e, []); if (r.error && L.kind !== "fix") fail(L.id, "example error", r.error.text); else if (process.env.SHOW) console.log("--", L.id, "\n" + r.out); }
    const BB = (ctx.window.EXTRAS_BONUS || []).find(b => b.id === L.id) || {};
    for (const bad of (BB.wrong || [])) { const r = check(bad, L.test, L.inputs || []); if (r.pass) fail(L.id, "wrong answer passes:", bad); else if (process.env.SHOW) console.log("  wrong ->", r.message); }
  }
}
console.log(JSON.stringify(n), bad ? bad + " problems" : "all good");
process.exit(bad ? 1 : 0);
