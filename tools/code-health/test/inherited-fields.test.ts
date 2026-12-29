import { describe, expect, it } from "vitest";
import { type Repo, repoOf } from "../src/inherited";
import { type MeasureName, compareBaseline, measureFile, overLimits } from "../src/measures";

/** Fields a type takes from its bases count as its own (ADR-0031, G-2013), or a split into `extends` passes the limit unsplit. */

const fields = (n: number, from = 0): string => Array.from({ length: n }, (_, i) => `x${from + i}: X;`).join("\n");

/** The count of `A` in `a.ts` among `files`. */
const count = (files: Record<string, string>, measure: MeasureName = "interfaceFields"): number | undefined => {
  const repo: Repo = repoOf(new Map(Object.entries(files)));
  return measureFile("a.ts", files["a.ts"]!, repo)[measure]["a.ts#A"];
};

describe("inherited fields (G-2013)", () => {
  it("does not let a type under the limit by moving fields to a base", () => {
    const red = (own: number): string[] => compareBaseline(overLimits([measureFile("a.ts", `interface B { ${fields(20)} } interface A extends B { ${fields(own, 20)} }`)]), { classFields: {}, interfaceFields: {}, moduleLines: {}, imports: {} });
    expect(red(5)).toEqual([]);
    expect(red(6)).toEqual([expect.stringMatching(/^a\.ts#A: interfaceFields 26, limit 25, baseline none; it grew/)]);
  });

  it.each([
    ["two bases, one of them with its own", `interface C { c: X } interface B extends C { b: X } interface D { d: X } interface A extends B, D { a: X }`, 4],
    ["a field written again counts once", `interface B { b: X; c: X } interface A extends B { b: Y; a: X }`, 3],
    ["a field of two bases counts once", `interface B { b: X; d: X } interface D { d: X } interface A extends B, D { a: X }`, 3],
    ["both parts of an interface", `interface B { b: X } interface C { c: X } interface A extends B { a: X } interface A extends C { d: X }`, 4],
    ["both parts of a base", `interface B { b: X } interface B { c: X } interface A extends B { a: X }`, 3],
    ["an intersection, in brackets too", `type B = { b: X }; interface C { c: X } type A = B & (C & { d: X }) & { a: X };`, 4],
    ["an intersection all in brackets", `interface B { b: X } interface C { c: X } type A = (B & C);`, 2],
    ["Omit, Pick, Partial, Readonly", `interface B { b: X; c: X; d: X } interface A extends Omit<B, "b" | "c">, Pick<E, "e" | "f">, Readonly<Partial<G>> { a: X } interface G { g: X }`, 5],
    ["brackets and an intersection inside another type", `interface C { c: X } interface A extends Partial<(C & { b: X })> { a: X }`, 3],
    ["Omit takes the named fields away", `interface B { b: X; c: X; d: X } interface A extends Omit<B, "b" | "c"> { a: X }`, 2],
    ["Omit takes a field away", `interface B { b: X; c: X; d: X } interface A extends Omit<B, "b"> { a: X }`, 3],
    ["Pick takes the named ones", `interface B { b: X; c: X; d: X } interface A extends Pick<B, "b"> { a: X }`, 2],
    ["another type of the language gives none", `interface B { b: X } interface A extends Array<B> { a: X }`, 1],
    ["methods and signatures", `interface B { m(): X; [k: string]: X; "q-r": X; 7: X } interface A extends B { a: X }`, 5],
    ["a type from outside the repository", `import type { B } from "babylon"; interface A extends B, Array<X> { a: X }`, 1],
    ["a circle of types", `interface B extends A { b: X } interface A extends B { a: X }`, 2],
    ["one name alone is another name of the type", `interface B { b: X } type A = B;`, 0],
    // Its one field again: the count stays with the base, where the fields are.
    ["a narrowed base", `interface B { b?: X; c: X } type A = B & { b: X };`, 1],
    ["a narrowed base in brackets", `interface B { b?: X; c: X } type A = (B & { b: X });`, 1],
    ["a narrowed base and one more field", `interface B { b?: X; c: X } type A = B & { b: X; a: X };`, 3],
    ["two bases that together have every name", `interface B { b: X } interface C { c: X } type A = B & C;`, 2],
  ])("%s", (_, text, n) => {
    expect(count({ "a.ts": text })).toBe(n);
  });

  it("counts a class's base with its constructor's fields and without its methods", () => {
    const base = "class B { b = 1; m() {} f = () => 1; g = function () {}; constructor(private c: X, d: X) {} }";
    expect(count({ "a.ts": `${base} class A extends B { a = 1; }` }, "classFields")).toBe(3);
    // What it implements it writes itself.
    expect(count({ "a.ts": `interface B { b: X; c: X } class A implements B { b = 1; c = 2; }` }, "classFields")).toBe(2);
    expect(count({ "a.ts": `interface B { b: X } class A implements B { c = 2; }` }, "classFields")).toBe(1);
  });

  it("reads a file once, however many names lead to it", () => {
    const read: string[] = [];
    const files: Record<string, string> = { "b.ts": "export interface B { b: X } export interface C { c: X }", "a.ts": `import { B, C } from "./b"; interface A extends B, C { a: X }` };
    const repo: Repo = { files: new Set(Object.keys(files)), modules: new Map(), read: (p) => (read.push(p), files[p]!) };
    expect(measureFile("a.ts", files["a.ts"]!, repo).interfaceFields["a.ts#A"]).toBe(3);
    expect(read.sort()).toEqual(["a.ts", "b.ts"]);
  });

  it("follows a base's name to its file, through renames, stars and a package's index", () => {
    const own = "interface A extends B { a: X }";
    const base = { "types.ts": "export interface B { b: X; c: X }\ninterface Kept { k: X }" };
    expect(count({ ...base, "a.ts": `import type { B } from "./types"; ${own}` })).toBe(3);
    expect(count({ "types.ts": "export interface Base { b: X; c: X }", "a.ts": `import { type Base as B } from "./types"; ${own}` })).toBe(3);
    expect(count({ ...base, "more.ts": `export * from "./none"; export * from "./empty"; export * from "./types";`, "empty.ts": "", "a.ts": `import { B } from "./more"; ${own}` })).toBe(3);
    expect(count({ "types.ts": "export interface Base { b: X; c: X }", "more.ts": `export type { Base as B } from "./types";`, "a.ts": `import { B } from "./more"; ${own}` })).toBe(3);
    expect(count({ "types.ts": "interface Base { b: X; c: X } export { Base as B };", "a.ts": `import { B } from "./types"; ${own}` })).toBe(3);
    expect(count({ ...base, "more.ts": `import { B } from "./types"; export { B };`, "a.ts": `import { B } from "./more"; ${own}` })).toBe(3);
    expect(count({ "packages/core/src/index.ts": `export * from "./b";`, "packages/core/src/b.ts": "export interface B { b: X; c: X }", "a.ts": `import type { B } from "@seki/core"; ${own}` })).toBe(3);
    // What a file only takes from another it does not give on.
    expect(count({ ...base, "more.ts": `import { B } from "./types";`, "a.ts": `import { B } from "./more"; ${own}` })).toBe(1);
    // What a file only passes on is no name in it.
    expect(count({ ...base, "a.ts": `export * from "./types"; ${own}` })).toBe(1);
    // A star back to the file itself ends.
    expect(count({ "more.ts": `export * from "./less";`, "less.ts": `export * from "./more";`, "a.ts": `import { B } from "./more"; ${own}` })).toBe(1);
  });
});
