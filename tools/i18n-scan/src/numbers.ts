import ts from "typescript";
import { SHOWN_ATTRIBUTES } from "./shown";

/**
 * Numbers written for the player past the language's own format (G-1962, G-1884): `toFixed` gives
 * a decimal point in every language, `toLocaleString("pl-PL")` the Polish form in every one. Text
 * is what JSX shows, an attribute the player reads or hears, and a value put into a catalog text
 * (`t("dash.cooldown", { seconds })`). The coordinates of an SVG, styles and data attributes keep
 * the point and are not counted. A number that reaches the text through a name of its own is not followed.
 */

/** Panels for the developer's measurements: their numbers are copied into reports, always with a point. */
export const MEASUREMENT_FILES: readonly string[] = ["packages/app/src/city-cost-", "packages/app/src/crowd-trial-panel.ts"];

export interface PlainNumber {
  readonly line: number;
  readonly text: string;
}

/** The functions that fill a catalog text with values. */
const FILLS = new Set(["t", "translate"]);

/** `x.toFixed(…)`, or `x.toLocaleString(…)` with no language or one written in. */
const isPlain = (node: ts.Node): node is ts.CallExpression => {
  if (!ts.isCallExpression(node) || !ts.isPropertyAccessExpression(node.expression)) return false;
  const { text } = node.expression.name;
  const [locale] = node.arguments;
  return text === "toFixed" || (text === "toLocaleString" && (!locale || ts.isStringLiteral(locale)));
};

/** Whether the value of `node` ends up in a text: up through the expressions it is a part of to what takes it. */
const reachesText = (node: ts.Node): boolean => {
  const { parent } = node;
  if (ts.isJsxExpression(parent)) return !ts.isJsxAttribute(parent.parent) || SHOWN_ATTRIBUTES.has(parent.parent.name.getText());
  if (ts.isCallExpression(parent)) return ts.isIdentifier(parent.expression) && FILLS.has(parent.expression.text);
  // The test of a condition chooses the text, it is not in it.
  if (ts.isConditionalExpression(parent) && parent.condition === node) return false;
  return ts.isExpression(parent) || ts.isTemplateSpan(parent) || ts.isPropertyAssignment(parent) ? reachesText(parent) : false;
};

export const plainNumbers = (file: string, src: string): PlainNumber[] => {
  if (MEASUREMENT_FILES.some((f) => file.startsWith(f))) return [];
  const source = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const out: PlainNumber[] = [];
  const visit = (node: ts.Node): void => {
    if (isPlain(node) && reachesText(node)) out.push({ line: source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1, text: node.getText(source) });
    ts.forEachChild(node, visit);
  };
  visit(source);
  return out;
};
