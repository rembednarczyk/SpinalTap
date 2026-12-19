import ts from "typescript";

/**
 * Which literals of a source the player is shown as they are (ADR-0056, G-243, G-247): JSX
 * children, the shown attributes of HTML elements, the text props of the game's own components
 * and the arguments of the text functions, followed through the file's own names: constants,
 * objects and arrays of literals, a `.map` over them, `as`, `?:` and template text. A literal
 * passed to any other call (`t("hud.e")`) is an argument, not a shown text. Names are followed
 * within the file only, by their lexical scope; an import is not followed.
 */

export type Literal = ts.StringLiteral | ts.NoSubstitutionTemplateLiteral | ts.TemplateHead | ts.TemplateMiddle | ts.TemplateTail;

/** JSX attributes the player reads or hears (a screen reader reads the aria ones out). */
export const SHOWN_ATTRIBUTES: ReadonlySet<string> = new Set(["aria-label", "aria-description", "aria-roledescription", "aria-valuetext", "aria-placeholder", "title", "placeholder", "alt"]);

/** Props of the game's own components (`<Button label>`, `confirmLabel`) whose value the component shows. */
const TEXT_PROP = /^(?:label|title|text|heading|caption|hint|message|description|subtitle|tooltip|placeholder|prompt|children)$|(?:Label|Text|Title|Heading|Caption|Hint|Message|Description|Tooltip|Placeholder)$/;

/** Functions that put their text arguments on screen: `toast("Saved")`, `ctx.toast(…)`, `notify(…)`. */
export const TEXT_FUNCTIONS: ReadonlySet<string> = new Set(["toast", "notify", "pushToast", "pushToastTimed", "alert", "confirm"]);

/**
 * Not text, when reached through a name, a prop or a call: an i18n key, an id, a CSS class or a
 * path ("hud.e", "x--on", "/icons/a.svg"), or a camelCase identifier ("fastTravel").
 */
const KEY_LIKE = /^[\w-]*[-_.:/][\w./:-]*[\w/]$|^[a-z][a-z\d]*[A-Z][A-Za-z\d]*$/;
/** A bare lowercase word next to other arguments of a text function: its kind (`toast("system", …)`). */
const KIND = /^[a-z][a-z\d]*$/;
/** How many names, members and parameters one shown expression is followed through. */
const MAX_DEPTH = 12;

const isLiteral = (node: ts.Node): node is ts.StringLiteral | ts.NoSubstitutionTemplateLiteral => ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node);

const unwrap = (node: ts.Expression): ts.Expression =>
  ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isNonNullExpression(node) || ts.isTypeAssertionExpression(node) ? unwrap(node.expression) : node;

const nameText = (name: ts.Node | undefined): string | undefined => (name && (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name)) ? name.text : undefined);

/** The declaration that binds `name` in a binding name (`x`, `{ a: { x } }`, `[x]`), if any. */
const bound = (binding: ts.BindingName, name: string): ts.Node | undefined => {
  if (ts.isIdentifier(binding)) return binding.text === name ? binding.parent : undefined;
  for (const element of binding.elements) {
    const found = ts.isBindingElement(element) ? bound(element.name, name) : undefined;
    if (found) return found;
  }
  return undefined;
};

/** The variable, parameter or binding element an identifier refers to, by lexical scope. */
const declarationOf = (id: ts.Identifier): ts.Node | undefined => {
  for (let scope: ts.Node | undefined = id.parent; scope; scope = scope.parent) {
    if (ts.isFunctionLike(scope)) {
      for (const p of scope.parameters) {
        const found = bound(p.name, id.text);
        if (found) return found;
      }
    }
    if (ts.isBlock(scope) || ts.isSourceFile(scope) || ts.isModuleBlock(scope) || ts.isCaseClause(scope) || ts.isDefaultClause(scope)) {
      for (const s of scope.statements) {
        if (!ts.isVariableStatement(s)) continue;
        for (const d of s.declarationList.declarations) {
          const found = bound(d.name, id.text);
          if (found) return found;
        }
      }
    }
  }
  return undefined;
};

/** The members `name` of objects and arrays (every member when `name` is not known). */
const membersOf = (values: readonly ts.Expression[], name: string | undefined, depth: number): ts.Expression[] =>
  values.flatMap((v) => {
    if (ts.isObjectLiteralExpression(v)) {
      return v.properties.flatMap((p) => {
        if (name !== undefined && nameText(p.name) !== name) return [];
        if (ts.isPropertyAssignment(p)) return valuesOf(p.initializer, depth);
        return ts.isShorthandPropertyAssignment(p) ? valuesOf(p.name, depth) : [];
      });
    }
    if (!ts.isArrayLiteralExpression(v) || (name !== undefined && !/^\d+$/.test(name))) return [];
    const elements = name === undefined ? v.elements : v.elements.slice(Number(name), Number(name) + 1);
    return elements.flatMap((e) => (ts.isSpreadElement(e) ? membersOf(valuesOf(e.expression, depth), undefined, depth) : valuesOf(e, depth)));
  });

/** The elements a callback's first parameter takes in `list.map(cb)` or `list.flatMap(cb)`. */
const mappedElements = (param: ts.ParameterDeclaration, depth: number): ts.Expression[] => {
  const fn = param.parent;
  const call = fn.parent;
  if (fn.parameters[0] !== param || !(ts.isArrowFunction(fn) || ts.isFunctionExpression(fn)) || !ts.isCallExpression(call) || call.arguments[0] !== fn) return [];
  const callee = call.expression;
  if (!ts.isPropertyAccessExpression(callee) || !["map", "flatMap"].includes(callee.name.text)) return [];
  return membersOf(valuesOf(callee.expression, depth).filter(ts.isArrayLiteralExpression), undefined, depth);
};

/** The values a declaration gives its name: its initializer, a mapped element, a destructured member, a default. */
const valuesOfDeclaration = (decl: ts.Node, depth: number): ts.Expression[] => {
  if (ts.isVariableDeclaration(decl)) return decl.initializer ? valuesOf(decl.initializer, depth) : [];
  const fallback = (ts.isParameter(decl) || ts.isBindingElement(decl)) && decl.initializer ? valuesOf(decl.initializer, depth) : [];
  if (ts.isParameter(decl)) return [...mappedElements(decl, depth), ...fallback];
  if (!ts.isBindingElement(decl)) return [];
  const pattern = decl.parent;
  const source = valuesOfDeclaration(pattern.parent, depth);
  const member = ts.isObjectBindingPattern(pattern) ? nameText(decl.propertyName ?? decl.name) : String(pattern.elements.indexOf(decl));
  return [...(member === undefined ? [] : membersOf(source, member, depth)), ...fallback];
};

/** The literals, templates, arrays and objects an expression may stand for. */
const valuesOf = (node: ts.Expression, depth: number): ts.Expression[] => {
  if (depth > MAX_DEPTH) return [];
  const n = unwrap(node);
  if (ts.isConditionalExpression(n)) return [...valuesOf(n.whenTrue, depth), ...valuesOf(n.whenFalse, depth)];
  if (ts.isBinaryExpression(n)) {
    const op = n.operatorToken.kind;
    if (op === ts.SyntaxKind.AmpersandAmpersandToken) return valuesOf(n.right, depth);
    return op === ts.SyntaxKind.BarBarToken || op === ts.SyntaxKind.QuestionQuestionToken ? [...valuesOf(n.left, depth), ...valuesOf(n.right, depth)] : [];
  }
  if (ts.isIdentifier(n)) {
    const decl = declarationOf(n);
    return decl ? valuesOfDeclaration(decl, depth + 1) : [];
  }
  if (ts.isPropertyAccessExpression(n)) return membersOf(valuesOf(n.expression, depth + 1), n.name.text, depth + 1);
  if (ts.isElementAccessExpression(n)) {
    const key = unwrap(n.argumentExpression);
    return membersOf(valuesOf(n.expression, depth + 1), ts.isIdentifier(key) ? undefined : nameText(key), depth + 1);
  }
  return isLiteral(n) || ts.isTemplateExpression(n) || ts.isArrayLiteralExpression(n) || ts.isObjectLiteralExpression(n) ? [n] : [];
};

/** Marks one literal of a shown expression; `keyLike` when it reads as a key, an id, a class or a path. */
type Mark = (literal: Literal, keyLike: boolean) => void;

/** Marks the literals a shown expression puts on screen: template text and its `${}`, and an array's elements. */
const markText = (node: ts.Expression, mark: Mark, depth = 0): void => {
  for (const v of valuesOf(node, depth)) {
    if (isLiteral(v)) mark(v, KEY_LIKE.test(v.text.trim()));
    else if (ts.isTemplateExpression(v)) {
      // `hud.${k}` is a key as a whole, though its parts are not.
      const keyLike = KEY_LIKE.test(v.head.text + v.templateSpans.map((s) => `x${s.literal.text}`).join(""));
      mark(v.head, keyLike);
      for (const s of v.templateSpans) {
        mark(s.literal, keyLike);
        markText(s.expression, mark, depth + 1);
      }
    } else if (ts.isArrayLiteralExpression(v)) for (const e of v.elements) if (!ts.isSpreadElement(e) && !ts.isOmittedExpression(e)) markText(e, mark, depth + 1);
  }
};

/**
 * Text written into JSX itself counts whatever it is (G-243); text reached through a name, a
 * component's prop or a text function counts unless it reads as a key, an id, a class or a path.
 */
const directly =
  (root: ts.Node, out: Set<ts.Node>): Mark =>
  (literal, keyLike) => {
    if (!keyLike || (literal.pos >= root.pos && literal.end <= root.end)) out.add(literal);
  };
const indirectly =
  (out: Set<ts.Node>, isKind: (text: string) => boolean = () => false): Mark =>
  (literal, keyLike) => {
    if (!keyLike && !isKind(literal.text.trim())) out.add(literal);
  };

const isComponent = (tag: ts.JsxTagNameExpression): boolean => ts.isPropertyAccessExpression(tag) || (ts.isIdentifier(tag) && /^[A-Z]/.test(tag.text));

const calleeNames = (callee: ts.Expression): string[] => {
  if (ts.isIdentifier(callee)) return [callee.text];
  if (!ts.isPropertyAccessExpression(callee)) return [];
  return ts.isIdentifier(callee.expression) ? [callee.name.text, callee.expression.text] : [callee.name.text];
};

/** Marks the literals one node shows: a JSX child `{…}`, a shown attribute or prop, a text function's arguments. */
export const markShown = (node: ts.Node, source: ts.SourceFile, out: Set<ts.Node>): void => {
  if (ts.isJsxExpression(node) && node.expression && (ts.isJsxElement(node.parent) || ts.isJsxFragment(node.parent))) markText(node.expression, directly(node, out));
  else if (ts.isJsxAttribute(node) && node.initializer) {
    const name = node.name.getText(source);
    const component = isComponent(node.parent.parent.tagName);
    if (!(component ? SHOWN_ATTRIBUTES.has(name) || TEXT_PROP.test(name) : SHOWN_ATTRIBUTES.has(name))) return;
    const mark = component ? indirectly(out) : directly(node, out);
    const value = node.initializer;
    if (ts.isStringLiteral(value)) mark(value, KEY_LIKE.test(value.text.trim()));
    else if (ts.isJsxExpression(value) && value.expression) markText(value.expression, mark);
  } else if (ts.isCallExpression(node) && calleeNames(node.expression).some((n) => TEXT_FUNCTIONS.has(n))) {
    const many = node.arguments.length > 1;
    for (const arg of node.arguments) markText(arg, indirectly(out, (text) => many && KIND.test(text)));
  }
};
