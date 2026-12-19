import ts from "typescript";
import { markShown } from "./shown";

/**
 * The texts of a TypeScript or TSX source, read by the TypeScript parser (ADR-0056): string
 * literals, template text (with or without `${…}`) and JSX text. Comments are not nodes, so they
 * never count; neither do regular expressions or identifiers.
 */

export interface Text {
  /** 1-based line of the text. */
  readonly line: number;
  readonly text: string;
  /**
   * Shown to the player as it stands: JSX text, or a literal that reaches JSX, a component's text
   * prop or a text function (`shown.ts`). Such text needs the catalog whatever its letters (G-243: "ruch").
   */
  readonly shown: boolean;
}

export { SHOWN_ATTRIBUTES } from "./shown";

export const textsOf = (file: string, src: string): Text[] => {
  const kind = file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const source = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, kind);
  const out: Text[] = [];
  const shown = new Set<ts.Node>();
  const lineOf = (pos: number) => source.getLineAndCharacterOfPosition(pos).line + 1;
  // Marked first: a constant above a component is shown by the JSX below it (G-247).
  const mark = (node: ts.Node): void => {
    markShown(node, source, shown);
    ts.forEachChild(node, mark);
  };
  mark(source);
  const visit = (node: ts.Node): void => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) {
      out.push({ line: lineOf(node.getStart(source)), text: node.text, shown: shown.has(node) });
    } else if (ts.isJsxText(node)) {
      // JSX text can run over several lines: each line is a finding of its own.
      const first = lineOf(node.pos);
      node.text.split("\n").forEach((text, i) => {
        if (text.trim()) out.push({ line: first + i, text: text.trim(), shown: true });
      });
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return out;
};
