import { readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import ts from "typescript";
import { sources } from "./classes";

/**
 * Who writes a field, by its name: an assignment (`=`, `??=`, `+=`…, also as a target of destructuring), `++`,
 * `--`, `delete`, and a key of an object literal (an `Object.assign`, a copy with a spread, the first state).
 * Names only, no types: a field with a name of its own is what this is for. A key computed at run time is not seen.
 */

export interface FieldWrite {
  /** `packages/sim/src/world/focus.ts#setFocus`: the file and the nearest named declaration round the write. */
  readonly where: string;
  readonly field: string;
}

const nameOf = (n: ts.Node): string | null => {
  if (ts.isPropertyAccessExpression(n)) return n.name.text;
  if (ts.isElementAccessExpression(n) && ts.isStringLiteralLike(n.argumentExpression)) return n.argumentExpression.text;
  return null;
};

const keyOf = (n: ts.PropertyName): string | null => {
  if (ts.isComputedPropertyName(n)) return ts.isStringLiteralLike(n.expression) ? n.expression.text : null;
  return n.text;
};

/** The left side of an assignment down to the places it fills: `({ a: s.x, ...s.y } = v)`; a default in it (`[s.z = 1] = v`) is an assignment itself. */
const targets = (n: ts.Expression): ts.Expression[] => {
  if (ts.isParenthesizedExpression(n) || ts.isAsExpression(n) || ts.isNonNullExpression(n) || ts.isSpreadElement(n)) return targets(n.expression);
  if (ts.isArrayLiteralExpression(n)) return n.elements.flatMap(targets);
  if (ts.isObjectLiteralExpression(n)) return n.properties.flatMap((p) => (ts.isPropertyAssignment(p) ? targets(p.initializer) : ts.isSpreadAssignment(p) ? targets(p.expression) : []));
  return [n];
};

const isAssignment = (n: ts.Node): n is ts.BinaryExpression =>
  ts.isBinaryExpression(n) && n.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && n.operatorToken.kind <= ts.SyntaxKind.LastAssignment;

const isStep = (n: ts.Node): n is ts.PrefixUnaryExpression | ts.PostfixUnaryExpression =>
  (ts.isPrefixUnaryExpression(n) || ts.isPostfixUnaryExpression(n)) && (n.operator === ts.SyntaxKind.PlusPlusToken || n.operator === ts.SyntaxKind.MinusMinusToken);

const written = (n: ts.Node): (string | null)[] => {
  if (isAssignment(n)) return targets(n.left).map(nameOf);
  if (isStep(n)) return targets(n.operand).map(nameOf);
  if (ts.isDeleteExpression(n)) return targets(n.expression).map(nameOf);
  if (ts.isPropertyAssignment(n) || ts.isShorthandPropertyAssignment(n)) return [keyOf(n.name)];
  return [];
};

const declared = (n: ts.Node): string | null =>
  (ts.isFunctionDeclaration(n) || ts.isMethodDeclaration(n) || ts.isVariableDeclaration(n)) && n.name && ts.isIdentifier(n.name) ? n.name.text : null;

/** Every write of one of `fields` in one file's text, in its order. */
export const fieldWrites = (path: string, text: string, fields: ReadonlySet<string>): FieldWrite[] => {
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, false);
  const out: FieldWrite[] = [];
  const visit = (n: ts.Node, inside: string): void => {
    const here = declared(n) ?? inside;
    for (const field of written(n)) if (field !== null && fields.has(field)) out.push({ where: `${path}#${here}`, field });
    ts.forEachChild(n, (c) => visit(c, here));
  };
  visit(source, "");
  return out;
};

/** The writes of `fields` in every source file under `dir` (from `root`), sorted by file. */
export const writesUnder = (root: string, dir: string, fields: ReadonlySet<string>): FieldWrite[] =>
  sources(join(root, dir))
    .sort()
    .flatMap((file) => {
      const text = readFileSync(file, "utf8");
      // Only a file that names a field can write it: the rest is not parsed.
      return [...fields].some((f) => text.includes(f)) ? fieldWrites(relative(root, file).split(sep).join("/"), text, fields) : [];
    });
