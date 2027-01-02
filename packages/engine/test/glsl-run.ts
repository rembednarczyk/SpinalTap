/**
 * Runs straight-line pieces of the engine's own GLSL in a test, so a rule of a shader is checked in
 * the source the card compiles and not in a copy of it (ADR-0132 E0). Knows what those pieces use:
 * declarations, `=` (to `.rgb` too) and `*=`, `if (…) statement`, `discard`, arithmetic, comparisons, swizzles,
 * `vec3`, `vec4`, `dot`, `texture2D` and the functions a test gives. Anything else, or a name nobody gave, throws.
 */

export type Value = number | boolean | readonly number[];
export type Env = Record<string, Value>;

/** The source with its `#if` branches taken for `defines` and its comments out, as the compiler sees it. */
export const compiled = (source: string, defines: readonly string[]): string => {
  const on = new Set(defines);
  const holds = (cond: string): boolean => cond.split("&&").every((c) => c.split("||").some((d) => on.has(/defined\((\w+)\)/.exec(d)![1]!)));
  const stack: boolean[] = [];
  return source.replace(/\/\*[\s\S]*?\*\//g, "").split("\n")
    .filter((line) => {
      const l = line.trim();
      if (l.startsWith("#ifdef ")) stack.push(on.has(l.slice(7).trim()));
      else if (l.startsWith("#ifndef ")) stack.push(!on.has(l.slice(8).trim()));
      else if (l.startsWith("#if ")) stack.push(holds(l));
      else if (l === "#else") stack.push(!stack.pop()!);
      else if (l === "#endif") stack.pop();
      else return stack.every(Boolean) && !l.startsWith("//");
      return false;
    })
    .join("\n");
};

/** The body of `main`. */
export const mainOf = (source: string): string => {
  const at = source.indexOf("{", source.indexOf("void main(void)")) + 1;
  return source.slice(at, source.lastIndexOf("}"));
};

type Eval = (env: Env) => Value;
/** True once a `discard` ran. */
type Step = (env: Env) => boolean;

const zip = (a: Value, b: Value, f: (x: number, y: number) => number): Value => {
  if (typeof a === "number" && typeof b === "number") return f(a, b);
  if (typeof a === "number") return (b as readonly number[]).map((y) => f(a, y));
  if (typeof b === "number") return (a as readonly number[]).map((x) => f(x, b));
  return (a as readonly number[]).map((x, i) => f(x, (b as readonly number[])[i]!));
};
const BINARY: readonly Readonly<Record<string, (a: Value, b: Value) => Value>>[] = [
  { "||": (a, b) => (a as boolean) || (b as boolean) },
  { "&&": (a, b) => (a as boolean) && (b as boolean) },
  { "<": (a, b) => a < b, ">": (a, b) => a > b, "<=": (a, b) => a <= b, ">=": (a, b) => a >= b },
  { "+": (a, b) => zip(a, b, (x, y) => x + y), "-": (a, b) => zip(a, b, (x, y) => x - y) },
  { "*": (a, b) => zip(a, b, (x, y) => x * y), "/": (a, b) => zip(a, b, (x, y) => x / y) },
];
const CALLS: Readonly<Record<string, (...args: Value[]) => Value>> = {
  dot: (a, b) => (a as readonly number[]).reduce((s, x, i) => s + x * (b as readonly number[])[i]!, 0),
  vec3: (...v) => (v.length === 1 && typeof v[0] === "number" ? [v[0], v[0], v[0]] : (v.flat() as number[])),
  vec4: (...v) => v.flat() as number[],
};

/** The statements of `source`, ready to run on an environment, which they change. */
export const program = (source: string, given: Readonly<Record<string, (...args: Value[]) => Value>> = {}): Step => {
  const tokens = source.match(/\d+\.?\d*|\w+|\*=|<=|>=|&&|\|\||[-+*/<>=().,;{}]/g) ?? [];
  if (tokens.join("") !== source.replace(/\s+/g, "")) throw new Error(`GLSL: more than the tests read in ${source}`);
  let at = 0;
  const peek = (): string => tokens[at] ?? "";
  const take = (want?: string): string => {
    const t = tokens[at++] ?? "";
    if (want !== undefined && t !== want) throw new Error(`GLSL: "${want}" expected, got "${t}" in ${source}`);
    return t;
  };
  const args = (): Eval[] => {
    const list: Eval[] = [];
    take("(");
    while (peek() !== ")") {
      list.push(expression(0));
      if (peek() === ",") take();
    }
    take(")");
    return list;
  };
  const primary = (): Eval => {
    let value: Eval;
    if (peek() === "(") {
      take();
      value = expression(0);
      take(")");
    } else {
      const t = take();
      if (/^\d/.test(t)) value = () => Number(t);
      else if (t === "texture2D") {
        // The texel the test put under the sampler's name; where it is read is no matter.
        take("(");
        const sampler = take();
        take(",");
        expression(0);
        take(")");
        value = (env) => read(env, sampler);
      } else if (peek() === "(") {
        const f = CALLS[t] ?? given[t];
        if (!f) throw new Error(`GLSL: no "${t}" in the tests`);
        const list = args();
        value = (env) => f(...list.map((a) => a(env)));
      } else value = (env) => read(env, t);
    }
    while (peek() === ".") {
      take();
      const ks = [...take()].map((c) => "xyzwrgba".indexOf(c) % 4);
      const from = value;
      value = (env) => {
        const v = from(env) as readonly number[];
        return ks.length === 1 ? v[ks[0]!]! : ks.map((k) => v[k]!);
      };
    }
    return value;
  };
  const expression = (level: number): Eval => {
    if (level === BINARY.length) return primary();
    let left = expression(level + 1);
    for (let f = BINARY[level]![peek()]; f; f = BINARY[level]![peek()]) {
      take();
      const [a, b, op] = [left, expression(level + 1), f];
      left = (env) => op(a(env), b(env));
    }
    return left;
  };
  const statement = (): Step => {
    if (peek() === "if") {
      take();
      take("(");
      const when = expression(0);
      take(")");
      const then = statement();
      return (env) => (when(env) ? then(env) : false);
    }
    if (peek() === "discard") {
      take();
      take(";");
      return () => true;
    }
    if (/^(float|vec[234])$/.test(peek())) take();
    const name = take();
    if (peek() === ".") {
      for (const t of [".", "rgb", "="]) take(t);
      const value = expression(0);
      take(";");
      return (env) => {
        env[name] = [...(value(env) as readonly number[]), ...(read(env, name) as readonly number[]).slice(3)];
        return false;
      };
    }
    const op = take();
    if (op !== "=" && op !== "*=") throw new Error(`GLSL: "${op}" after "${name}" in ${source}`);
    const value = expression(0);
    take(";");
    return (env) => {
      env[name] = op === "=" ? value(env) : zip(read(env, name), value(env), (x, y) => x * y);
      return false;
    };
  };
  const steps: Step[] = [];
  while (at < tokens.length) steps.push(statement());
  return (env) => steps.some((s) => s(env));
};

const read = (env: Env, name: string): Value => {
  const v = env[name];
  if (v === undefined) throw new Error(`GLSL: nobody gave "${name}"`);
  return v;
};

/** The assignments to `name` in a vertex shader's `main`: what each vertex sends on as that varying. */
export const varying = (vertex: string, defines: readonly string[], name: string): Step =>
  program((mainOf(compiled(vertex, defines)).replace(/^\s*#.*$/gm, "").match(/[^;{}]+;/g) ?? []).filter((s) => new RegExp(`^\\s*${name}\\s*\\*?=`).test(s)).join("\n"));
