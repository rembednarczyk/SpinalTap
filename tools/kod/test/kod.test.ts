import { describe, expect, it } from "vitest";
import { MAX_MATCHES, answer, find, outline } from "../src/zarys.ts";

// The outline of a TypeScript file and one declaration by name (context cost, 16.12).
const SRC = [
  "import { x } from './x';", // 1
  "", // 2
  "/** Doc. */", // 3
  "export const A = 1, B = 2;", // 4
  "", // 5
  "export function go(n: number): number {", // 6
  "  return n + 1;", // 7
  "}", // 8
  "", // 9
  "export class Rig {", // 10
  "  private draw = 0;", // 11
  "  update(dt: number): void {", // 12
  "    this.draw += dt;", // 13
  "  }", // 14
  "  go(): void {}", // 15
  "}", // 16
  "", // 17
  "export interface Opt { readonly go?: boolean }", // 18
  "type T = number;", // 19
].join("\n");

describe("kod", () => {
  it("lists declarations with line ranges and class members nested", () => {
    const d = outline("a.ts", SRC);
    expect(d.map((x) => `${x.from}-${x.to} ${x.kind} ${x.name} ${x.depth}`)).toEqual([
      "3-4 const A, B 0",
      "6-8 function go 0",
      "10-16 class Rig 0",
      "11-11 property Rig.draw 1",
      "12-14 method Rig.update 1",
      "15-15 method Rig.go 1",
      "18-18 interface Opt 0",
      "18-18 property Opt.go 1",
      "19-19 type T 0",
    ]);
  });

  it("prints one declaration with its doc comment and numbered lines", () => {
    const r = answer("a.ts", SRC, "B");
    expect(r.code).toBe(0);
    expect(r.lines).toEqual(["a.ts:3-4", "3\t/** Doc. */", "4\texport const A = 1, B = 2;"]);
    expect(answer("a.ts", SRC, "Rig.update").lines[0]).toBe("a.ts:12-14");
  });

  it("finds a bare name in every scope and narrows with Klasa.metoda", () => {
    const d = outline("a.ts", SRC);
    expect(find(d, "go").map((x) => x.name)).toEqual(["go", "Rig.go", "Opt.go"]);
    expect(find(d, "Rig.go").map((x) => x.name)).toEqual(["Rig.go"]);
  });

  it("refuses a miss and too many matches with code 1", () => {
    expect(answer("a.ts", SRC, "nie").code).toBe(1);
    const many = Array.from({ length: MAX_MATCHES + 1 }, (_, i) => `class C${i} { go(): void {} }`).join("\n");
    const r = answer("b.ts", many, "go");
    expect(r.code).toBe(1);
    expect(r.lines).toHaveLength(MAX_MATCHES + 2);
  });
});
