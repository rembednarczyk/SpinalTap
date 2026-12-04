import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { UNMAPPED, decodeVlq, sizeByGroup, spansOf } from "../src/attribute.ts";
import { groupOfPath } from "../src/groups.ts";
import { formatReport, reportOf } from "../src/size.ts";

/** A base64 VLQ field (the encoder's half of `decodeVlq`, for the fixtures). */
const vlq = (n: number): string => {
  const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let v = n < 0 ? (-n << 1) | 1 : n << 1;
  let out = "";
  do {
    let digit = v & 31;
    v >>>= 5;
    if (v > 0) digit |= 32;
    out += B64[digit];
  } while (v > 0);
  return out;
};
const seg = (...f: number[]) => f.map(vlq).join("");

describe("bundle size by source (ADR-0114 E0)", () => {
  it("decodes base64 VLQ, signs and continuation digits", () => {
    expect(decodeVlq("AAAA")).toEqual([0, 0, 0, 0]);
    expect(decodeVlq("D")).toEqual([-1]);
    expect(decodeVlq("gB")).toEqual([16]);
    for (const n of [0, 1, -1, 15, 16, -16, 1000, -123456]) expect(decodeVlq(vlq(n))).toEqual([n]);
    expect(() => decodeVlq("!")).toThrow("not base64 VLQ");
  });

  it("gives each segment the text up to the next one, and glue to nobody", () => {
    // Line 0: "xx" glue, "aaaa" from source 0, "bbb" from source 1; line 1: "c" from source 1 after a column-only segment.
    const map = { version: 3, sources: ["a.ts", "b.ts"], mappings: `${seg(2, 0, 0, 0)},${seg(4, 1, 0, 0)};${seg(0)},${seg(1, 0, 0, 0)}` };
    const lines = ["xxaaaabbb", "-c"];
    expect(spansOf(map, lines)).toEqual([
      { line: 0, start: 0, end: 2, source: -1 },
      { line: 0, start: 2, end: 6, source: 0 },
      { line: 0, start: 6, end: 9, source: 1 },
      { line: 1, start: 0, end: 1, source: -1 },
      { line: 1, start: 1, end: 2, source: 1 },
    ]);
    const sizes = sizeByGroup(lines.join("\n"), map, (s) => s);
    expect(sizes.get("a.ts")?.min).toBe(4);
    expect(sizes.get("b.ts")?.min).toBe(4);
    expect(sizes.get(UNMAPPED)?.min).toBe(3);
  });

  it("counts the city's tables apart from the rest of the simulation and the libraries", () => {
    expect(groupOfPath("packages/sim/src/content/lublin/podzamcze.generated.ts")).toBe("sim/lublin tables");
    expect(groupOfPath("packages/sim/src/content/lublin/index.ts")).toBe("sim/lublin code");
    expect(groupOfPath("packages/sim/src/content/crowd.ts")).toBe("sim/content other");
    expect(groupOfPath("packages/sim/src/simulation.ts")).toBe("sim/rest");
    expect(groupOfPath("packages/engine/src/renderer/clips/body-clips.generated.ts")).toBe("engine");
    expect(groupOfPath("node_modules/.pnpm/@babylonjs+core@8.0.0/node_modules/@babylonjs/core/scene.js")).toBe("babylon");
    expect(groupOfPath("node_modules/.pnpm/react-dom@19.0.0/node_modules/react-dom/index.js")).toBe("react");
    expect(groupOfPath(UNMAPPED)).toBe("other");
  });

  const dir = mkdtempSync(join(tmpdir(), "bundle-size-test-"));
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it("reports a build directory by area, with the simulation's total", () => {
    const assets = join(dir, "assets");
    mkdirSync(assets);
    // The map's sources are relative to the map, as Vite writes them; the fixture's root is its directory.
    const up = "../packages";
    writeFileSync(join(assets, "main.js"), "AAAABBCCC");
    writeFileSync(
      join(assets, "main.js.map"),
      JSON.stringify({ version: 3, sources: [`${up}/sim/src/content/lublin/x.generated.ts`, `${up}/sim/src/world/a.ts`, `${up}/ui/src/b.tsx`], mappings: `${seg(0, 0, 0, 0)},${seg(4, 1, 0, 0)},${seg(2, 1, 0, 0)}` }),
    );
    writeFileSync(join(assets, "plain.js"), "no map here");
    const r = reportOf(dir, dir);
    expect(r.files.map((f) => f.file)).toEqual(["plain.js", "main.js"]);
    expect(r.total.min).toBe(9 + 11);
    expect(r.sim.min).toBe(6);
    expect(r.groups["sim/lublin tables"]?.min).toBe(4);
    expect(r.groups["sim/rest"]?.min).toBe(2);
    expect(r.groups.ui?.min).toBe(3);
    expect(r.groups.other?.min).toBe(11);
    expect(formatReport(r)[1]).toMatch(/^sim: 0\.00 MB min/);
  });
});
