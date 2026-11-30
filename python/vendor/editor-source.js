import { EditorState, Compartment } from "@codemirror/state";
import { EditorView, keymap, lineNumbers, highlightActiveLine, drawSelection } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab, undo, redo, indentMore, indentLess, insertNewlineAndIndent } from "@codemirror/commands";
import { indentUnit, bracketMatching, syntaxHighlighting, HighlightStyle, indentOnInput } from "@codemirror/language";
import { closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { python } from "@codemirror/lang-python";
import { tags as t } from "@lezer/highlight";

const style = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.definitionKeyword, t.moduleKeyword, t.operatorKeyword], color: "var(--c-kw)", fontWeight: "700" },
  { tag: [t.string, t.special(t.string)], color: "var(--c-str)" },
  { tag: [t.number, t.bool, t.null], color: "var(--c-num)" },
  { tag: t.comment, color: "var(--c-com)", fontStyle: "italic" },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: "var(--c-fn)" },
  { tag: [t.definition(t.variableName), t.className, t.definition(t.className)], color: "var(--c-def)" },
  { tag: t.self, color: "var(--c-kw)", fontStyle: "italic" },
]);

function create(parent, doc, onChange) {
  const view = new EditorView({
    parent,
    state: EditorState.create({
      doc,
      extensions: [
        lineNumbers(), history(), drawSelection(), highlightActiveLine(), bracketMatching(), closeBrackets(), indentOnInput(),
        indentUnit.of("    "), EditorState.tabSize.of(4), python(), syntaxHighlighting(style),
        keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, indentWithTab]),
        EditorView.contentAttributes.of({ autocorrect: "off", autocapitalize: "off", spellcheck: "false", autocomplete: "off", "aria-label": "Python code" }),
        EditorView.updateListener.of(u => { if (u.docChanged && onChange) onChange(u.state.doc.toString()); }),
        EditorView.scrollMargins.of(() => ({ top: 60, bottom: (window.__editorPadBottom || 0) + 24 })),
        EditorView.lineWrapping,
      ],
    }),
  });
  return {
    view,
    get: () => view.state.doc.toString(),
    set: (s) => view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: s }, selection: { anchor: s.length } }),
    insert: (text, back) => {
      const r = view.state.selection.main;
      view.dispatch(view.state.replaceSelection(text));
      if (back) { const p = view.state.selection.main.head - back; view.dispatch({ selection: { anchor: p } }); }
      view.focus();
    },
    tab: () => { indentMore(view); view.focus(); },
    untab: () => { indentLess(view); view.focus(); },
    newline: () => { insertNewlineAndIndent(view); view.focus(); },
    undo: () => { undo(view); view.focus(); },
    redo: () => { redo(view); view.focus(); },
    move: (d) => { const h = view.state.selection.main.head; const p = Math.max(0, Math.min(view.state.doc.length, h + d)); view.dispatch({ selection: { anchor: p }, scrollIntoView: true }); view.focus(); },
    focus: () => view.focus(),
    blur: () => view.contentDOM.blur(),
    hasFocus: () => view.hasFocus,
  };
}
window.PyEditor = { create };
