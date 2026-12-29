/**
 * The mutators of `pnpm mutate --auto-linie` (decision of the user 28.12), after Stryker: the places
 * of a source's changed lines where the logic is wired or decided, each with what replaces it. They
 * read the TypeScript tree, not the text: a comment, a string, an import, a type and a
 * `const NAME = number` (`--auto-progi` moves those) give nothing, nor does logging or the text of an error.
 *
 * A condition loses one clause at a time (`a && b` without `a`, without `b`): a test that sees each
 * clause gone also sees the whole condition gone, while one that sees the whole says nothing of a clause.
 */
import ts from "typescript";

/** What a mutation does, and how early it is run: the wiring first, then decisions, then arithmetic. */
export const KINDS = { warunek: 0, wywołanie: 0, argument: 0, granica: 1, równość: 1, wynik: 1, działanie: 2 } as const;
export type Kind = keyof typeof KINDS;

export interface Mutant {
  readonly kind: Kind;
  /** The range of the source the mutation replaces with `now`. */
  readonly start: number;
  readonly end: number;
  readonly now: string;
  /** 1-based line of the place. */
  readonly line: number;
  /** The top-level declaration it is in (the tests of its importers hold it too); null: none. */
  readonly symbol: string | null;
  /** The whole of a condition of clauses: tried after its clauses. */
  readonly whole?: true;
  /** The branch the mutation never runs: a type error there comes of the lost narrowing, not of the mutation. */
  readonly dead?: readonly [number, number];
}

const SWAPS = new Map<ts.SyntaxKind, { kind: Kind; now: string }>([
  [ts.SyntaxKind.LessThanToken, { kind: "granica", now: "<=" }],
  [ts.SyntaxKind.LessThanEqualsToken, { kind: "granica", now: "<" }],
  [ts.SyntaxKind.GreaterThanToken, { kind: "granica", now: ">=" }],
  [ts.SyntaxKind.GreaterThanEqualsToken, { kind: "granica", now: ">" }],
  [ts.SyntaxKind.EqualsEqualsEqualsToken, { kind: "równość", now: "!==" }],
  [ts.SyntaxKind.ExclamationEqualsEqualsToken, { kind: "równość", now: "===" }],
  [ts.SyntaxKind.PlusToken, { kind: "działanie", now: "-" }],
  [ts.SyntaxKind.MinusToken, { kind: "działanie", now: "+" }],
  [ts.SyntaxKind.AsteriskToken, { kind: "działanie", now: "/" }],
  [ts.SyntaxKind.SlashToken, { kind: "działanie", now: "*" }],
  [ts.SyntaxKind.PlusEqualsToken, { kind: "działanie", now: "-=" }],
  [ts.SyntaxKind.MinusEqualsToken, { kind: "działanie", now: "+=" }],
  [ts.SyntaxKind.AsteriskEqualsToken, { kind: "działanie", now: "/=" }],
  [ts.SyntaxKind.SlashEqualsToken, { kind: "działanie", now: "*=" }],
]);

const bare = (e: ts.Expression): ts.Expression => (ts.isParenthesizedExpression(e) ? bare(e.expression) : e);

type Logical = ts.BinaryExpression & { readonly operatorToken: ts.Token<ts.SyntaxKind.AmpersandAmpersandToken | ts.SyntaxKind.BarBarToken> };
const isLogical = (e: ts.Expression): e is Logical =>
  ts.isBinaryExpression(e) && (e.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken || e.operatorToken.kind === ts.SyntaxKind.BarBarToken);

const COMPARISONS = new Set([
  ts.SyntaxKind.LessThanToken, ts.SyntaxKind.LessThanEqualsToken, ts.SyntaxKind.GreaterThanToken, ts.SyntaxKind.GreaterThanEqualsToken,
  ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken, ts.SyntaxKind.EqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsToken,
]);

/** `number`, `boolean`, `void` or null (anything else): by the checker, without one by the text alone. */
const typeOf = (e: ts.Expression, checker: ts.TypeChecker | null): "number" | "boolean" | "void" | null => {
  const x = bare(e);
  if (ts.isNumericLiteral(x) || (ts.isPrefixUnaryExpression(x) && ts.isNumericLiteral(x.operand))) return "number";
  if (x.kind === ts.SyntaxKind.TrueKeyword || x.kind === ts.SyntaxKind.FalseKeyword) return "boolean";
  if (ts.isPrefixUnaryExpression(x) && x.operator === ts.SyntaxKind.ExclamationToken) return "boolean";
  if (ts.isBinaryExpression(x) && COMPARISONS.has(x.operatorToken.kind)) return "boolean";
  if (!checker) return null;
  const t = checker.getNonNullableType(checker.getTypeAtLocation(x));
  if (t.flags & (ts.TypeFlags.Any | ts.TypeFlags.Never)) return null;
  const parts = t.isUnion() ? t.types : [t];
  const all = (flag: ts.TypeFlags): boolean => parts.every((p) => (p.flags & flag) !== 0);
  if (all(ts.TypeFlags.BooleanLike)) return "boolean";
  if (all(ts.TypeFlags.NumberLike)) return "number";
  if (all(ts.TypeFlags.VoidLike)) return "void";
  const promised = t.symbol?.name === "Promise" ? checker.getTypeArguments(t as ts.TypeReference)[0] : undefined;
  return promised && promised.flags & ts.TypeFlags.VoidLike ? "void" : null;
};

/** `Math.max(0, x)`: a pure function of its arguments, whose own mutations are arithmetic, not wiring. */
const isMath = (call: ts.CallExpression | ts.NewExpression): boolean => /^(?:Math|Number)\b/.test(call.expression.getText());

/** `console.*`, a `log`, `logger` object, or a method that only logs. */
const isLogging = (call: ts.CallExpression): boolean =>
  !isMath(call) && /^(?:this\.)?(?:console|log|logger|this\.log|this\.logger)(?:\.|\?\.|$)|\.(?:log|warn|debug|logger\.\w+)$/.test(call.expression.getText());

const negated = (e: ts.Expression): string => {
  const x = bare(e);
  if (x.kind === ts.SyntaxKind.TrueKeyword) return "false";
  if (x.kind === ts.SyntaxKind.FalseKeyword) return "true";
  if (ts.isPrefixUnaryExpression(x) && x.operator === ts.SyntaxKind.ExclamationToken) return x.operand.getText();
  return ts.isIdentifier(x) || ts.isCallExpression(x) || ts.isPropertyAccessExpression(x) ? `!${x.getText()}` : `!(${x.getText()})`;
};

/** The name of the top-level declaration a node is in. */
const symbolOf = (node: ts.Node): string | null => {
  let top = node;
  while (top.parent && !ts.isSourceFile(top.parent)) top = top.parent;
  if (ts.isVariableStatement(top)) {
    const own = top.declarationList.declarations.find((d) => d.pos <= node.pos && node.end <= d.end);
    return own && ts.isIdentifier(own.name) ? own.name.text : null;
  }
  return (ts.isFunctionDeclaration(top) || ts.isClassDeclaration(top)) && top.name ? top.name.text : null;
};

type Range = readonly [number, number];
const rangeOf = (node: ts.Node): Range => [node.getStart(), node.getEnd()];

/** After `if (…) return;`: the rest of the block, which a condition always true never runs. */
const afterExit = (node: ts.IfStatement): Range | undefined => {
  const last = ts.isBlock(node.thenStatement) ? node.thenStatement.statements.at(-1) : node.thenStatement;
  if (!last || !(ts.isReturnStatement(last) || ts.isThrowStatement(last) || ts.isContinueStatement(last) || ts.isBreakStatement(last))) return undefined;
  return ts.isBlock(node.parent) ? [node.getEnd(), node.parent.getEnd()] : undefined;
};

class Collector {
  readonly out: Mutant[] = [];
  /** Comparisons a mutation of their whole value already covers: no `===` → `!==` on top. */
  private readonly held = new Set<ts.Node>();

  private readonly file: ts.SourceFile;
  private readonly checker: ts.TypeChecker | null;
  private readonly changed: ReadonlySet<number>;

  constructor(file: ts.SourceFile, checker: ts.TypeChecker | null, changed: ReadonlySet<number>) {
    this.file = file;
    this.checker = checker;
    this.changed = changed;
  }

  private add(kind: Kind, node: ts.Node, now: string, more: Pick<Mutant, "whole" | "dead"> = {}): void {
    const start = node.getStart(this.file);
    const line = this.file.getLineAndCharacterOfPosition(start).line + 1;
    if (this.changed.has(line) && node.getText(this.file) !== now) this.out.push({ kind, start, end: node.getEnd(), now, line, symbol: symbolOf(node), ...more });
  }

  /** A value whose negation is a mutation; the clauses of a logical one are still tried one by one. */
  private hold(x: ts.Expression): void {
    if (!isLogical(x)) this.held.add(x);
  }

  /** The clauses of a logical value, each made neutral: `true` in an `&&`, `false` in an `||`. */
  private clauses(e: ts.Expression, booleansOnly: boolean): void {
    const x = bare(e);
    if (!isLogical(x)) return;
    const neutral = x.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken ? "true" : "false";
    for (const side of [x.left, x.right]) {
      this.held.add(bare(side));
      if (isLogical(bare(side))) this.clauses(side, booleansOnly);
      // The right side of `a && <X/>` or `a || 5` is a value, not a clause.
      else if (side === x.left || !booleansOnly || typeOf(side, this.checker) === "boolean") this.add("warunek", side, neutral);
    }
  }

  /** The condition of an `if`, a `?:` or a loop (a loop that never ends proves nothing: no `true` there). */
  private condition(e: ts.Expression, loop: boolean, yes?: Range, no?: Range): void {
    const x = bare(e);
    const never = (dead: Range | undefined): Pick<Mutant, "dead"> => (dead ? { dead } : {});
    this.held.add(x);
    if (isLogical(x)) {
      if (!loop) this.clauses(x, false);
      if (loop || x.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) this.add("warunek", x, "false", { whole: true, ...never(yes) });
      else this.add("warunek", x, "true", { whole: true, ...never(no) });
      return;
    }
    if (!loop) this.add("warunek", x, "true", never(no));
    this.add("warunek", x, "false", never(yes));
  }

  /** A value handed over: a call's argument, a field of an argument's object, a JSX attribute. */
  private argument(e: ts.Expression, literals: boolean): void {
    const x = bare(e);
    if (ts.isObjectLiteralExpression(x)) {
      for (const p of x.properties) if (ts.isPropertyAssignment(p)) this.argument(p.initializer, literals);
      return;
    }
    const type = typeOf(x, this.checker);
    if (type === "boolean") {
      this.hold(x);
      this.add("argument", x, negated(x));
    } else if (type === "number" && (literals || !ts.isNumericLiteral(x))) this.add("argument", x, Number(x.getText(this.file)) === 0 ? "1" : "0");
  }

  /** The value of a `return` or of an arrow's body, when it is a boolean. */
  private result(e: ts.Expression): void {
    if (typeOf(e, this.checker) !== "boolean") return;
    this.hold(bare(e));
    this.add("wynik", e, negated(e));
  }

  private call(node: ts.CallExpression | ts.NewExpression): void {
    if (isMath(node)) return;
    for (const a of node.arguments ?? []) this.argument(a, ts.isCallExpression(node));
  }

  private binary(node: ts.BinaryExpression): void {
    if (isLogical(node)) {
      if (!this.held.has(node)) this.clauses(node, true);
      return;
    }
    const swap = SWAPS.get(node.operatorToken.kind);
    if (!swap || (swap.kind === "równość" && this.held.has(node))) return;
    if (swap.kind === "działanie" && [node.left, node.right].some((s) => this.isText(s))) return;
    this.add(swap.kind, node.operatorToken, swap.now);
  }

  /** A side of `+` that joins strings. */
  private isText(e: ts.Expression): boolean {
    const x = bare(e);
    if (ts.isStringLiteralLike(x) || ts.isTemplateExpression(x)) return true;
    if (this.checker) return typeOf(x, this.checker) !== "number";
    return ts.isBinaryExpression(x) && [x.left, x.right].some((s) => this.isText(s));
  }

  visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node) || ts.isTypeNode(node) || ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node)) return;
    // Texts, the words of an error and the log: no behaviour a test should hold.
    if (ts.isTemplateExpression(node) || ts.isThrowStatement(node) || (ts.isCallExpression(node) && isLogging(node))) return;
    if (ts.isIfStatement(node)) this.condition(node.expression, false, rangeOf(node.thenStatement), node.elseStatement ? rangeOf(node.elseStatement) : afterExit(node));
    else if (ts.isConditionalExpression(node)) this.condition(node.condition, false, rangeOf(node.whenTrue), rangeOf(node.whenFalse));
    else if (ts.isWhileStatement(node) || ts.isDoStatement(node)) this.condition(node.expression, true);
    else if (ts.isExpressionStatement(node)) this.statement(node);
    else if (ts.isReturnStatement(node) && node.expression) this.result(node.expression);
    else if (ts.isArrowFunction(node) && !ts.isBlock(node.body)) this.arrow(node.body);
    else if (ts.isJsxAttribute(node) && node.initializer && ts.isJsxExpression(node.initializer) && node.initializer.expression) this.argument(node.initializer.expression, true);
    else if (ts.isCallExpression(node) || ts.isNewExpression(node)) this.call(node);
    else if (ts.isBinaryExpression(node)) this.binary(node);
    if (ts.isForStatement(node)) {
      // The step of a loop turned round only hangs the tests.
      for (const part of [node.initializer, node.condition, node.statement]) if (part) this.visit(part);
      return;
    }
    ts.forEachChild(node, this.visit);
  };

  private statement(node: ts.ExpressionStatement): void {
    const x = bare(node.expression);
    const call = bare(ts.isAwaitExpression(x) || ts.isVoidExpression(x) ? x.expression : x);
    if (!ts.isCallExpression(call) || isLogging(call) || call.expression.kind === ts.SyntaxKind.SuperKeyword) return;
    this.add("wywołanie", node, ";");
  }

  private arrow(body: ts.Expression): void {
    const x = bare(body);
    if (ts.isCallExpression(x) && !isLogging(x) && typeOf(x, this.checker) === "void") this.add("wywołanie", body, "undefined");
    else this.result(body);
  }
}

/** The mutants of the changed lines, in the source's order; `checker` tells the types of names and calls. */
export const mutantsIn = (file: ts.SourceFile, checker: ts.TypeChecker | null, changed: ReadonlySet<number>): Mutant[] => {
  const c = new Collector(file, checker, changed);
  c.visit(file);
  const seen = new Set<string>();
  return c.out
    .filter((m) => {
      const key = `${m.start} ${m.end} ${m.now}`;
      return !seen.has(key) && seen.add(key);
    })
    .sort((a, b) => a.start - b.start || a.end - b.end);
};

// Words only a shader has; `mix(` or `float` alone also stand in prose and in TypeScript.
const GLSL = /\bgl_[A-Z]|\b(?:uniform|varying|attribute|precision|in|out|const|return)\s+(?:highp |mediump |lowp )?(?:float|vec[234]|mat[234]|sampler2D)\b|\b(?:float|vec[234]|mat[234])\s+\w+\s*[=;(]|\bvec[234]\(|\bvoid main\b|\b(?:texture2D|smoothstep|textureLod)\(/;

/** The changed lines inside strings of shader code (GLSL): no mutation reaches them. */
export const shaderLines = (file: ts.SourceFile, changed: ReadonlySet<number>): number[] => {
  const out = new Set<number>();
  const lines = file.text.split("\n");
  const visit = (node: ts.Node): void => {
    if ((ts.isStringLiteralLike(node) || ts.isTemplateExpression(node)) && GLSL.test(node.getText(file))) {
      const [first, last] = [node.getStart(file), node.getEnd()].map((p) => file.getLineAndCharacterOfPosition(p).line + 1);
      for (let n = first!; n <= last!; n++) if (changed.has(n) && lines[n - 1]!.trim() !== "") out.add(n);
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return [...out].sort((a, b) => a - b);
};
