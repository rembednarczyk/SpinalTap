import { describe, expect, it } from "vitest";
import { SITE_CABIN, STANDING_LAMPS, type StreetPropItem, figureLayout, isSitting, lampMount, seatAt, siteCabinStacked } from "@seki/core";
import { CROWD_SPOTS, ALCHEMIA_HALL_PROPS, ALCHEMIA_ROOF_PROPS, FRONT_GREEN_PROPS, FRONT_PLAZA_PROPS, C7_PROPS, FRONT_ROOM_MODELS, Simulation, WORLD_CHUNKS, WORLD_SCENERY, WORLD_STREET_PROPS, ground, groundY, rayGeometry, residentOf, surfaceY, ROOM_DETAIL_SCENERY } from "../src";
import { SOLID_FURNITURE, distanceToPiece, furniturePrisms, turnLocal } from "../src/content/lublin/furniture";
import { seatGroups } from "../src/content/lublin/seats";
import { idParts } from "./fixtures/id-parts";
import { steerPoint } from "../src/systems/ai/steering";
import { input, run, teleportPlayer } from "./helpers";

/** A bench of the deptak's chunk with open ground in front of it (the first in table order). */
const benchOf = (chunk: string): StreetPropItem => {
  const b = (WORLD_STREET_PROPS[chunk] ?? []).find((i) => i.prop === "bench");
  if (!b) throw new Error(`no bench in ${chunk}`);
  return b;
};

describe("street furniture in the game (ADR-0050)", () => {
  it("the scenery draws every chunk's furniture, on the game's terrain, clear of the set pieces", () => {
    // The map's barriers (ADR-0077) come in views of their own (`barriers.test.ts`), Alchemia's roof green on its roofs (`alchemia-green.test.ts`),
    // its gallery's shops' machines and sellers on its floors (ADR-0093 O2, `alchemia-shops.test.ts`) with its food hall's and P0's fountain's models (O3),
    // its green roof's trees, benches and lamps on the roof (O4, `alchemia-roof.test.ts`), the square before its front with its
    // podium (ADR-0074 C5, `alchemia-front-plaza.test.ts`), the deptak's stalls' sellers and crates and the front's terraces' people (C7, `alchemia-deptak.test.ts`).
    // And the front's rooms' machines, benches, units' models and people (ADR-0093 O5, `alchemia-front-rooms.test.ts`).
    // The set pieces' own views: Alchemia's and the rooms' detail built by Blender (ADR-0098).
    const alchemia = new Set<readonly unknown[]>([FRONT_GREEN_PROPS, ALCHEMIA_HALL_PROPS, ALCHEMIA_ROOF_PROPS, FRONT_PLAZA_PROPS, C7_PROPS, FRONT_ROOM_MODELS, ...ROOM_DETAIL_SCENERY.flatMap((r) => (r.view.kind === "street-props" ? [r.view.items] : []))]);
    const views = WORLD_SCENERY.filter((s) => s.view.kind === "street-props" && !alchemia.has(s.view.items) && !s.view.items.some((i) => i.prop === "barrier"));
    expect(views).toHaveLength(WORLD_CHUNKS.filter((c) => c.street).length);
    let total = 0;
    for (const v of views) {
      if (v.view.kind !== "street-props") continue;
      total += v.view.items.length;
      // A door on a facade (ADR-0058 stage 9) keeps its foot on the paving the import measured (the glitch scan's `door-floating`).
      // A still figure (stage 8): one standing on the paving at its feet, a sitter on its seat's piece.
      // A building site's stacked container (ADR-0087) on the one under it.
      // A lamp on a low wall's crown (G-1122, `lamps-on-walls.test.ts`) stands the wall's height over the ground, kept in decimetres in its
      // variant, so it and its hanging basket (as high as its arm) are that rounding off the ground.
      const mounted = new Set(v.view.items.filter((l) => STANDING_LAMPS.has(l.prop) && lampMount(l.variant) > 0).map((l) => `${l.x},${l.z}`));
      for (const i of v.view.items) {
        if (i.prop === "door" || i.prop === "figure") continue;
        const base = i.y - (STANDING_LAMPS.has(i.prop) ? lampMount(i.variant) : 0) - (i.prop === "site-cabin" && siteCabinStacked(i.variant) ? SITE_CABIN.height : 0);
        if (mounted.has(`${i.x},${i.z}`)) expect(Math.abs(base - groundY(i.x, i.z))).toBeLessThanOrEqual(0.055);
        else expect(base).toBeCloseTo(groundY(i.x, i.z), 1);
      }
    }
    const all = Object.values(WORLD_STREET_PROPS).flat();
    const figures = all.filter((i) => i.prop === "figure");
    expect(figures.length).toBeGreaterThan(200);
    for (const f of figures) {
      if (!isSitting(figureLayout(f.variant).pose)) {
        expect(f.y).toBeCloseTo(surfaceY(f.x, f.z), 1);
        continue;
      }
      const host = all.find((h) => Math.abs(h.x - f.x) < 3 && Math.abs(h.z - f.z) < 3 && seatAt(h, f.x, f.z) !== null);
      expect(host, `sitter at ${f.x}, ${f.z}`).toBeDefined();
      expect(f.y).toBe(host!.y);
    }
    expect(total).toBeGreaterThan(3000);
    // The map's furniture is back on Aleja Tysiąclecia where the market stood until it moved to Alchemia (ADR-0063).
    expect(views.flatMap((v) => (v.view.kind === "street-props" ? v.view.items : [])).some((i) => i.x > 757 && i.x < 813 && i.z > 318 && i.z < 374)).toBe(true);
  });

  it("solid kinds get convex prisms in the piece's frame; small things none", () => {
    expect(SOLID_FURNITURE.has("bench")).toBe(true);
    expect(SOLID_FURNITURE.has("manhole")).toBe(false);
    const bench: StreetPropItem = { prop: "bench", x: 0, y: 0, z: 0, yaw: Math.PI / 2, variant: 0 };
    const [p] = furniturePrisms(bench);
    // Turned a quarter: the 2.2 m bench runs along z.
    const xs = p!.points.map((q) => q.x);
    const zs = p!.points.map((q) => q.z);
    expect(Math.max(...zs) - Math.min(...zs)).toBeCloseTo(2.2);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(0.54);
    expect(distanceToPiece(bench, 0, 0)).toBe(0);
    expect(distanceToPiece(bench, 1, 0)).toBeCloseTo(0.73);
    expect(furniturePrisms({ ...bench, prop: "manhole" })).toEqual([]);
    expect(turnLocal(Math.PI / 2, 0, 1).x).toBeCloseTo(1);
  });

  it("a cast-iron bollard is a slim round post, its solid from its shaft (G-819)", () => {
    const post: StreetPropItem = { prop: "bollard", x: 0, y: 0, z: 0, yaw: 0.4, variant: 0 };
    const [p] = furniturePrisms(post);
    // Lublin's black posts (Plac Łokietka, Plac Wolności): a 0.10 m shaft on a 0.15 m foot, 0.95 m tall.
    for (const q of p!.points) expect(Math.hypot(q.x, q.z)).toBeCloseTo(0.08, 3);
    expect(p!.top).toBeCloseTo(0.95, 3);
    expect(distanceToPiece(post, 0.5, 0)).toBeGreaterThan(0.41);
  });

  it("stream in with their chunk as solids with ids of their own, out with it", () => {
    const sim = Simulation.create({ seed: 1 });
    // The furniture: the parked cars share its ids (`stream-catalog.ts`) but are vehicles with views of their own.
    const { street } = idParts();
    const pieces = [...sim.world].filter((e) => street.has(e.id) && !e.parkedCar);
    expect(pieces.length).toBeGreaterThan(100);
    expect(pieces.every((e) => e.solid && e.prisms && !e.view && e.seeThrough)).toBe(true);
    const chunks = new Set(pieces.map((e) => e.chunk));
    for (const c of chunks) expect(sim.streamer.isLoaded(c!)).toBe(true);
    teleportPlayer(sim, ground(2580, 400));
    run(sim, 2);
    expect([...sim.world].some((e) => street.has(e.id) && e.chunk === "krakowskie-2-0")).toBe(false);
  });

  it("a bench stops the player walking into it; the TPP camera looks past it, bullets do not", () => {
    const bench = benchOf("krakowskie-1-0");
    const sim = Simulation.create({ seed: 1 });
    // Two metres in front of the bench, facing it.
    const front = turnLocal(bench.yaw, 0, 2);
    teleportPlayer(sim, ground(bench.x + front.x, bench.z + front.z), bench.yaw + Math.PI);
    run(sim, 2);
    run(sim, 90, input({ moveZ: 1 }));
    const p = sim.player()!.position;
    expect(distanceToPiece(bench, p.x, p.z)).toBeGreaterThan(0.3);
    const eye = { x: p.x, y: groundY(p.x, p.z) + 0.4, z: p.z };
    const dx = bench.x - p.x;
    const dz = bench.z - p.z;
    const len = Math.hypot(dx, dz);
    const dir = { x: dx / len, y: 0, z: dz / len };
    expect(rayGeometry(sim.world, eye, dir, 3)).not.toBeNull();
    const t = rayGeometry(sim.world, eye, dir, 3, "camera");
    expect(t === null || t > len).toBe(true);
  });

  it("the AI walks round a bench in its way", () => {
    const bench = benchOf("krakowskie-1-0");
    const sim = Simulation.create({ seed: 1 });
    teleportPlayer(sim, ground(bench.x, bench.z + 30));
    run(sim, 2);
    const a = turnLocal(bench.yaw, 0, 1.6);
    const b = turnLocal(bench.yaw, 0, -1.6);
    const from = ground(bench.x + a.x, bench.z + a.z);
    const to = ground(bench.x + b.x, bench.z + b.z);
    const step = steerPoint(sim.world, from, to);
    // Not straight through: the first waypoint is off the bench's line.
    expect(Math.hypot(step.x - to.x, step.z - to.z)).toBeGreaterThan(0.5);
  });

  it("residents sit on the benches and at the café tables, queue at the kiosks, wait under the shelters", () => {
    const seated = CROWD_SPOTS.filter((s) => s.group && s.does[0] === "sit");
    expect(seated.length).toBeGreaterThan(40);
    expect(CROWD_SPOTS.some((s) => s.group && s.does[0] === "talk")).toBe(true);
    // A group fills one after another: some chunk has a seat group whose members are next to each other.
    const all = Array.from({ length: 24 }, (_, i) => residentOf(4, "krakowskie-1-0", i)).flatMap((r) => (r?.role.kind === "stander" ? [r.role.spot] : []));
    const groups = new Map<string, number>();
    for (const s of all) if (s.group) groups.set(s.group, (groups.get(s.group) ?? 0) + 1);
    expect([...groups.values()].some((n) => n >= 2)).toBe(true);
    // A bench seats its sitters in front of it, a body's radius off its solid.
    const bench = benchOf("krakowskie-1-0");
    for (const s of seatGroups(bench)[0]!) expect(distanceToPiece(bench, s.x, s.z)).toBeGreaterThanOrEqual(0.38);
  });
});
