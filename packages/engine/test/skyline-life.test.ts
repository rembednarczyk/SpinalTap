// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseCityProps } from "../src/renderer/city-props";
import { MEGA_SITES, planSkyline, skylineLayoutFor } from "../src/renderer/mapcity/skyline";
import { megaBodies } from "../src/renderer/mapcity/skyline-bodies";
import { AD_CYCLE_GLSL, CYCLING_AD, TRAFFIC, bridgeSeed } from "../src/renderer/mapcity/skyline-life";

/** The skyline's life (ADR-0067 stage 2): pods on the skybridges, ads changing designs, in the same two meshes. */

const read = (name: string): ArrayBuffer => {
  const f = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength) as ArrayBuffer;
};
const bodies = megaBodies(parseCityProps(read("city-props.glb")));
const layout = skylineLayoutFor("high");
const plan = planSkyline(MEGA_SITES, bodies, layout);
const isTraffic = (code: number): boolean => code >= TRAFFIC && code < TRAFFIC + 0.9;

/** The vertices of the bridges' lit undersides, by bridge (a box each, in the order they were built). */
const undersides = (): { along: number[] }[] => {
  const out: { along: number[] }[] = [];
  let last = -2;
  for (let i = 0; i < plan.towers.vertexCount; i++) {
    if (!isTraffic(plan.towers.uvs2[i * 2]!)) continue;
    if (i !== last + 1 || out.at(-1)!.along.length === 24) out.push({ along: [] });
    out.at(-1)!.along.push(plan.towers.colors[i * 4 + 3]!);
    last = i;
  }
  return out;
};

describe("the skyline's life (ADR-0067 stage 2)", () => {
  it("runs pods along every skybridge: its underside carries the metres from one tower to the other", () => {
    const bridges = layout.rows.flatMap((r) => r.bridges.map((b) => ({ a: r.towers[b.a]!, b: r.towers[b.b]! })));
    const strips = undersides();
    expect(bridges.length).toBe(88 + 28);
    expect(strips.length).toBe(bridges.length);
    strips.forEach(({ along }, k) => {
      const { a, b } = bridges[k]!;
      expect(Math.min(...along)).toBeCloseTo(0, 3);
      expect(Math.max(...along)).toBeCloseTo(Math.hypot(b.x - a.x, b.z - a.z), 3);
    });
  });

  it("gives each bridge its own seed without throwing more dice", () => {
    const seeds = new Set(layout.rows.flatMap((r) => r.bridges.map((b) => bridgeSeed(r.towers[b.a]!, r.towers[b.b]!, b.y))));
    expect(seeds.size).toBe(88 + 28);
    for (const s of seeds) expect(s >= 0 && s < 0.9).toBe(true);
    // The bridge bodies and the towers' colours are as before: only the undersides' alpha carries the metres.
    for (let i = 0; i < plan.towers.vertexCount; i++) {
      if (!isTraffic(plan.towers.uvs2[i * 2]!)) expect(plan.towers.colors[i * 4 + 3]).toBe(1);
    }
  });

  it("cycles the megablocks' extra ads, each body tower's `ads` of them; the main ads and beacons stay as they were", () => {
    const want = layout.rows.filter((r) => r.lod === "body").reduce((n, r) => n + r.towers.reduce((m, t) => m + t.ads, 0), 0);
    let cycling = 0;
    for (let i = 0; i < plan.lights.vertexCount; i++) if (plan.lights.uvs2[i * 2 + 1] === CYCLING_AD) cycling++;
    expect(want).toBe(47 * 3 + 14 * 2);
    expect(cycling).toBe(want * 4);
  });

  it("leaves the phone (low) still: no pods, no cycling ads", () => {
    const phone = planSkyline(MEGA_SITES, bodies, skylineLayoutFor("low"));
    for (let i = 0; i < phone.towers.vertexCount; i++) expect(isTraffic(phone.towers.uvs2[i * 2]!)).toBe(false);
    for (let i = 0; i < phone.lights.vertexCount; i++) expect(phone.lights.uvs2[i * 2 + 1]).not.toBe(CYCLING_AD);
  });
});

describe("skyline ads with reduced flashes (ADR-0067 stage 2)", () => {
  it("every blink of a changing ad is multiplied out by the reduce-flashes uniform", () => {
    const blinks = AD_CYCLE_GLSL.split("\n").filter((l) => /\bblink\b\s*=/.test(l));
    expect(blinks.length).toBeGreaterThan(0);
    for (const l of blinks) expect(l).toContain("(1.0 - reduce)");
  });
});
