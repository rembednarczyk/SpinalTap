/**
 * Runs the functions of a GLSL text on the CPU, for the tests of what a shader paints: enough of the language for our
 * own fragment parts (floats, vectors, swizzles, `if`, `for`, `break`, `continue`, `return`, `out` and `inout`), doubles in
 * place of the GPU's floats, a matrix (a list of its columns) times a vector, no textures and no derivatives (`fwidth` is 0) unless the caller passes them in as `extern`.
 */

export type Value = number | boolean | number[];
type Env = Record<string, Value>;
type Expr = (env: Env) => Value;
type Signal = "next" | "break" | "continue" | { readonly value: Value };
type Stmt = (env: Env) => Signal;
interface Param {
  readonly name: string;
  readonly out: boolean;
}
interface Func {
  readonly params: readonly Param[];
  body: Stmt;
}
/** A call's result, and the values its `out` parameters ended with. */
export interface Called {
  readonly value: Value;
  readonly out: Readonly<Record<string, Value>>;
}

/** The text a compiler sees with these defines on: `#ifdef`, `#ifndef`, `#if defined(…)`, `#elif`, `#else`, `#endif`. */
export const preprocess = (glsl: string, defines: readonly string[] = []): string => {
  const on = new Set(defines);
  const holds = (cond: string): boolean =>
    cond.split("||").some((any) => any.split("&&").every((one) => {
      const m = /(!?)\s*defined\s*\(\s*(\w+)\s*\)/.exec(one);
      if (!m) throw new Error(`condition not read: ${cond}`);
      return on.has(m[2] as string) !== (m[1] === "!");
    }));
  // Per open #if: the text is in now, and a branch of it was already taken.
  const open: { now: boolean; taken: boolean }[] = [];
  const out: string[] = [];
  for (const line of glsl.split("\n")) {
    const m = /^\s*#(ifdef|ifndef|if|elif|else|endif)\b\s*(.*)$/.exec(line);
    if (!m) {
      if (open.every((o) => o.now)) out.push(line);
      continue;
    }
    const [, word, rest = ""] = m;
    const top = open[open.length - 1];
    if (word === "endif") open.pop();
    else if (word === "elif" || word === "else") {
      if (!top) throw new Error(`#${word} without #if`);
      top.now = !top.taken && (word === "else" || holds(rest));
      top.taken ||= top.now;
    } else {
      const now = word === "ifdef" ? on.has(rest.trim()) : word === "ifndef" ? !on.has(rest.trim()) : holds(rest);
      open.push({ now, taken: now });
    }
  }
  return out.join("\n");
};

/** What a run cost: single numbers worked out (a `vec3` times a number is three), and how many times each function was called. */
export interface Tally {
  ops: number;
  readonly calls: Map<string, number>;
}
export const tally = (): Tally => ({ ops: 0, calls: new Map() });
/** What a built-in costs for every number it gives; 1 where it is not here. */
const COST: Readonly<Record<string, number>> = { mix: 3, clamp: 2, mod: 4, smoothstep: 8, distance: 6, length: 6, normalize: 3, cross: 3, reflect: 4, dot: 5, float: 0, int: 0, vec2: 0, vec3: 0, vec4: 0, mat3: 0 };
const many = (v: Value): number => (Array.isArray(v) ? v.length : 1);

const vec = (v: Value): number[] => (Array.isArray(v) ? v : [Number(v)]);
const num = (v: Value): number => (Array.isArray(v) ? (v[0] as number) : Number(v));
const each = (f: (...x: number[]) => number) => (...args: Value[]): Value => {
  const size = Math.max(...args.map((a) => (Array.isArray(a) ? a.length : 0)));
  if (size === 0) return f(...args.map(Number));
  return Array.from({ length: size }, (_, i) => f(...args.map((a) => (Array.isArray(a) ? (a[i] as number) : Number(a)))));
};
const clamp = (x: number, lo: number, hi: number): number => Math.min(Math.max(x, lo), hi);
const dot = (a: Value, b: Value): number => vec(a).reduce((s, x, i) => s + x * (vec(b)[i] as number), 0);
const length = (a: Value): number => Math.sqrt(dot(a, a));
/** Of a matrix, a list of its columns, times a vector of as many numbers. */
const turned = (m: readonly number[][], v: Value): number[] => (m[0] as number[]).map((_, row) => vec(v).reduce((s, x, col) => s + x * ((m[col] as number[])[row] as number), 0));
const isMatrix = (a: Value): boolean => Array.isArray(a) && Array.isArray(a[0]);
const make = (n: number) => (...args: Value[]): Value => {
  const all = args.flatMap(vec);
  return all.length === 1 ? Array.from({ length: n }, () => all[0] as number) : all.slice(0, n);
};
const BUILT_IN: Record<string, (...args: Value[]) => Value> = {
  float: (v) => num(v as Value), int: (v) => Math.trunc(num(v as Value)), vec2: make(2), vec3: make(3), vec4: make(4),
  abs: each(Math.abs), sign: each(Math.sign), floor: each(Math.floor), fract: each((x) => x - Math.floor(x)), sqrt: each(Math.sqrt), exp: each(Math.exp),
  sin: each(Math.sin), cos: each(Math.cos), pow: each(Math.pow), min: each(Math.min), max: each(Math.max), clamp: each(clamp),
  mod: each((x, y) => x - y * Math.floor(x / y)), mix: each((a, b, t) => a + (b - a) * t), step: each((e, x) => (x < e ? 0 : 1)),
  smoothstep: each((lo, hi, x) => {
    const t = clamp((x - lo) / (hi - lo), 0, 1);
    return t * t * (3 - 2 * t);
  }),
  dot, length, distance: (a, b) => Math.hypot(...vec(a as Value).map((x, i) => x - (vec(b as Value)[i] as number))),
  exp2: each((x) => 2 ** x), log2: each(Math.log2), mat3: (m) => (m as unknown as number[][]).slice(0, 3).map((column) => column.slice(0, 3)) as unknown as number[],
  normalize: (a) => vec(a as Value).map((x) => x / length(a as Value)),
  cross: (a, b) => {
    const [x, y, z] = vec(a as Value) as [number, number, number];
    const [u, v, w] = vec(b as Value) as [number, number, number];
    return [y * w - z * v, z * u - x * w, x * v - y * u];
  },
  reflect: (i, n) => vec(i as Value).map((x, k) => x - 2 * dot(n as Value, i as Value) * (vec(n as Value)[k] as number)),
  fwidth: each(() => 0),
  atan: each((y, x) => (x === undefined ? Math.atan(y as number) : Math.atan2(y as number, x))),
};
const BINARY: Record<string, readonly [number, (a: Value, b: Value) => Value]> = {
  "||": [1, (a, b) => Boolean(a) || Boolean(b)], "&&": [2, (a, b) => Boolean(a) && Boolean(b)], "==": [3, (a, b) => num(a) === num(b)], "!=": [3, (a, b) => num(a) !== num(b)],
  "<": [4, (a, b) => num(a) < num(b)], ">": [4, (a, b) => num(a) > num(b)], "<=": [4, (a, b) => num(a) <= num(b)], ">=": [4, (a, b) => num(a) >= num(b)],
  "+": [5, each((a, b) => a + b)], "-": [5, each((a, b) => a - b)], "*": [6, (a, b) => (isMatrix(a) ? turned(a as unknown as number[][], b) : each((x, y) => x * y)(a, b))], "/": [6, each((a, b) => a / b)],
};
const TYPES = /^(void|float|int|bool|vec[234]|mat[34]|sampler2D|samplerCube)$/;
const swizzle = (letters: string): number[] => [...letters].map((c) => ("xyzw".includes(c) ? "xyzw" : "rgba").indexOf(c));

/** One text's parser: a cursor over its tokens, functions read as closures over an environment. */
class Reader {
  readonly functions = new Map<string, Func>();
  /** Variables outside of the functions, and what each begins with. */
  readonly variables = new Map<string, Expr>();
  private readonly tokens: string[];
  private at = 0;

  constructor(glsl: string, private readonly extern: Readonly<Record<string, (...args: Value[]) => Value>>, private readonly cost: Tally | null = null) {
    const bare = glsl.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "").replace(/^\s*(precision|uniform|varying|attribute)\b[^;]*;/gm, "");
    // `#define NAME value`: a constant by name, nothing more.
    const names = new Map(Array.from(bare.matchAll(/^\s*#define\s+(\w+)\s+(\S+)\s*$/gm), (m) => [m[1] as string, m[2] as string]));
    const text = bare.replace(/^\s*#define.*$/gm, "").replace(/\b[A-Z]\w*\b/g, (word) => names.get(word) ?? word);
    this.tokens = text.match(/\d*\.?\d+(?:[eE][-+]?\d+)?|\w+|[-+*/]=|\+\+|--|&&|\|\||[=!<>]=|\S/g) ?? [];
    while (this.at < this.tokens.length) this.topLevel();
  }

  private peek(ahead = 0): string {
    return this.tokens[this.at + ahead] ?? "";
  }
  private take(): string {
    return this.tokens[this.at++] ?? "";
  }
  private want(token: string): void {
    const got = this.take();
    if (got !== token) throw new Error(`"${token}" expected, "${got}" read near: ${this.tokens.slice(this.at - 12, this.at + 4).join(" ")}`);
  }
  private has(token: string): boolean {
    if (this.peek() !== token) return false;
    this.at++;
    return true;
  }

  private topLevel(): void {
    if (!TYPES.test(this.take())) throw new Error(`a type expected near: ${this.tokens.slice(this.at - 2, this.at + 6).join(" ")}`);
    const name = this.take();
    if (this.has("=")) {
      this.variables.set(name, this.expression());
      this.want(";");
      return;
    }
    this.want("(");
    const params: Param[] = [];
    while (!this.has(")")) {
      if (this.peek() === "void" && this.peek(1) === ")") {
        this.at++;
        continue;
      }
      const way = this.has("out") || this.has("inout");
      this.has("in");
      this.take();
      params.push({ name: this.take(), out: way });
      this.has(",");
    }
    const func: Func = { params, body: () => "next" };
    this.functions.set(name, func);
    func.body = this.statement();
  }

  private statement(): Stmt {
    if (this.has("{")) {
      const list: Stmt[] = [];
      while (!this.has("}")) list.push(this.statement());
      return (env) => {
        const scope = Object.create(env) as Env;
        for (const s of list) {
          const done = s(scope);
          if (done !== "next") return done;
        }
        return "next";
      };
    }
    if (this.has("if")) {
      this.want("(");
      const cond = this.expression();
      this.want(")");
      const yes = this.statement();
      const no = this.has("else") ? this.statement() : null;
      return (env) => (cond(env) ? yes(env) : no ? no(env) : "next");
    }
    if (this.has("for")) return this.loop();
    if (this.has("return")) {
      const value = this.peek() === ";" ? () => 0 : this.expression();
      this.want(";");
      return (env) => ({ value: value(env) });
    }
    for (const word of ["break", "continue"] as const) {
      if (this.has(word)) {
        this.want(";");
        return () => word;
      }
    }
    const s = this.simple();
    this.want(";");
    return s;
  }

  private loop(): Stmt {
    this.want("(");
    const start = this.simple();
    this.want(";");
    const cond = this.expression();
    this.want(";");
    const next = this.simple();
    this.want(")");
    const body = this.statement();
    return (env) => {
      const scope = Object.create(env) as Env;
      for (start(scope); cond(scope); next(scope)) {
        const done = body(scope);
        if (done === "break") break;
        if (typeof done === "object") return done;
      }
      return "next";
    };
  }

  /** A declaration, an assignment or a bare call, without its semicolon. */
  private simple(): Stmt {
    this.has("const");
    if (TYPES.test(this.peek()) && /^\w+$/.test(this.peek(1)) && this.peek(1) !== "") {
      const size = Number(/^vec(\d)$/.exec(this.take())?.[1] ?? 0);
      const list: [string, Expr][] = [];
      do {
        const name = this.take();
        list.push([name, this.has("=") ? this.expression() : () => (size ? new Array<number>(size).fill(0) : 0)]);
      } while (this.has(","));
      return (env) => {
        for (const [name, value] of list) Object.defineProperty(env, name, { value: value(env), writable: true, enumerable: true, configurable: true });
        return "next";
      };
    }
    const target = this.peek();
    const part = this.peek(1) === "." && /^[+\-*/]?=$/.test(this.peek(3)) ? swizzle(this.peek(2)) : null;
    const op = this.peek(part ? 3 : 1);
    if (/^([+\-*/]?=|\+\+|--)$/.test(op)) {
      this.at += part ? 4 : 2;
      const value: Expr = op === "++" || op === "--" ? () => 1 : this.expression();
      const join = op === "=" ? null : (BINARY[op[0] as string]?.[1] ?? null);
      return (env) => {
        const old = env[target] as Value;
        const was = part ? part.map((i) => (old as number[])[i] as number) : old;
        let now = join ? join(was, value(env)) : value(env);
        if (join && this.cost) this.cost.ops += many(now);
        if (part) {
          const whole = [...(old as number[])];
          part.forEach((i, k) => (whole[i] = Array.isArray(now) ? (now[k] as number) : Number(now)));
          now = whole;
        }
        assign(env, target, now);
        return "next";
      };
    }
    const call = this.expression();
    return (env) => {
      call(env);
      return "next";
    };
  }

  private expression(): Expr {
    const cond = this.binary(0);
    if (!this.has("?")) return cond;
    const yes = this.expression();
    this.want(":");
    const no = this.expression();
    return (env) => (cond(env) ? yes(env) : no(env));
  }

  private binary(level: number): Expr {
    let left = this.unary();
    for (let op = BINARY[this.peek()]; op && op[0] > level; op = BINARY[this.peek()]) {
      this.at++;
      const [bind, run] = op;
      const word = this.tokens[this.at - 1];
      const a = left;
      const b = this.binary(bind);
      // As on the card, the second side of && and || is not looked at where the first one settles it.
      const { cost } = this;
      const both = cost ? (x: Value, y: Value): Value => {
        const v = run(x, y);
        cost.ops += many(v);
        return v;
      } : run;
      left = word === "&&" ? (env) => Boolean(a(env)) && Boolean(b(env)) : word === "||" ? (env) => Boolean(a(env)) || Boolean(b(env)) : (env) => both(a(env), b(env));
    }
    return left;
  }

  private unary(): Expr {
    if (this.has("-")) {
      const e = this.unary();
      return (env) => each((x) => -x)(e(env));
    }
    if (this.has("!")) {
      const e = this.unary();
      return (env) => !e(env);
    }
    let e = this.primary();
    while (this.peek() === "." || this.peek() === "[") {
      const of = e;
      if (this.take() === "[") {
        // One of an array (the lamps'), which the caller hands in as a list.
        const at = this.expression();
        this.want("]");
        e = (env) => (of(env) as Value[])[num(at(env))] ?? fail("past the end of an array");
        continue;
      }
      const part = swizzle(this.take());
      e = (env) => {
        const v = of(env) as number[];
        return part.length === 1 ? (v[part[0] as number] as number) : part.map((i) => v[i] as number);
      };
    }
    return e;
  }

  private primary(): Expr {
    const t = this.take();
    if (t === "(") {
      const e = this.expression();
      this.want(")");
      return e;
    }
    if (/^[\d.]/.test(t)) return () => Number(t);
    if (t === "true" || t === "false") return () => t === "true";
    if (!this.has("(")) return (env) => env[t] ?? fail(`${t} has no value`);
    const args: Expr[] = [];
    const names: string[] = [];
    while (!this.has(")")) {
      names.push(this.peek());
      args.push(this.expression());
      this.has(",");
    }
    return (env) => {
      const values = args.map((a) => a(env));
      const own = this.functions.get(t);
      if (this.cost) this.cost.calls.set(t, (this.cost.calls.get(t) ?? 0) + 1);
      if (!own) {
        const v = (this.extern[t] ?? BUILT_IN[t] ?? fail(`${t}() is not known`))(...values);
        if (this.cost) this.cost.ops += (COST[t] ?? 1) * many(v);
        return v;
      }
      const { value, out } = invoke(own, values, root(env));
      own.params.forEach((p, i) => p.out && assign(env, names[i] as string, out[p.name] as Value));
      return value;
    };
  }
}

const fail = (why: string): never => {
  throw new Error(why);
};

const GLOBAL = "#global";
/** The uniforms' environment, whatever the scope. */
const root = (env: Env): Env => (env as unknown as Record<string, Env>)[GLOBAL] as Env;

const assign = (env: Env, name: string, value: Value): void => {
  for (let e: Env | null = env; e; e = Object.getPrototypeOf(e) as Env | null) {
    if (!Object.hasOwn(e, name)) continue;
    e[name] = value;
    return;
  }
  fail(`${name} is not declared`);
};

const invoke = (func: Func, args: readonly Value[], global: Env): Called => {
  const env = Object.create(global) as Env;
  func.params.forEach((p, i) => (env[p.name] = args[i] ?? 0));
  const done = func.body(env);
  return { value: typeof done === "object" ? done.value : 0, out: env };
};

export interface GlslProgram {
  /** Calls a function of the text; uniforms and varyings go in `globals`. */
  call(name: string, args: readonly Value[], globals?: Readonly<Record<string, Value>>): Called;
}

/** The functions of `glsl` as compiled with `defines`; what they cost is added to `cost`. */
export const glslProgram = (glsl: string, defines: readonly string[] = [], extern: Readonly<Record<string, (...args: Value[]) => Value>> = {}, cost: Tally | null = null): GlslProgram => {
  const { functions, variables } = new Reader(preprocess(glsl, defines), extern, cost);
  return {
    call(name, args, globals = {}) {
      const env = { ...globals } as Env;
      Object.defineProperty(env, GLOBAL, { value: env });
      for (const [variable, begin] of variables) env[variable] ??= begin(env);
      return invoke(functions.get(name) ?? fail(`no function ${name}`), args, env);
    },
  };
};

/** A GLSL function's text from its signature to its closing brace. */
export const functionText = (glsl: string, signature: string): string => {
  const start = glsl.indexOf(signature);
  if (start < 0) return fail(`no ${signature} in the text`);
  let depth = 0;
  for (let i = glsl.indexOf("{", start); i < glsl.length; i++) {
    if (glsl[i] === "{") depth++;
    else if (glsl[i] === "}" && --depth === 0) return glsl.slice(start, i + 1);
  }
  return fail(`${signature} not closed`);
};
