import type { EntityId, Transform, ViewDescriptor } from "@seki/core";
import { groundY, INTERIORS } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { GAME_PROPS } from "../../sim/src/content/street-props";
import { type AbstractMesh, Vector3 } from "../src/babylon";
import type { RendererOptions } from "../src/renderer/babylon-renderer";
import { outline, planCarp } from "../src/renderer/koi-carp/carp-sculpture";
import { isKoiSign } from "../src/renderer/koi-sign";
import { sightBlocked } from "../src/renderer/mapcity/sight";
import type { PropDescriptor } from "../src/renderer/prop-views";
import type { Stage } from "../src/renderer/stage";
import { clinicCell } from "./facade2077-fixture";
import { nullRenderer } from "./fixtures/null-renderer";

/** What of the props is in the glow layer: the signs, the lamps, the bags and Neon Koi's carp. */

const FULL: RendererOptions["look"] = { ink: true, rooms: true, towers: true, facades: true, dusk: true, paint: true, neons: true, wet: true, figures: true };
const koi = GAME_PROPS.find((p) => p.view.kind === "neon" && isKoiSign(p.view))!;
const sign = koi.view as Extract<ViewDescriptor, { kind: "neon" }>;
const at = (p: { x: number; y: number; z: number }): Transform => ({ position: { ...p }, yaw: 0, pitch: 0, speed: 0 });

const world = (look: RendererOptions["look"] | null = FULL) => {
  const r = nullRenderer(look ? { look } : {});
  const { stage } = r as unknown as { stage: Stage };
  // The layer keeps the numbers of its meshes, of the ones that are gone too.
  const listed = (): readonly number[] => (stage.glow as unknown as { _thinEffectLayer: { _includedOnlyMeshes: number[] } })._thinEffectLayer._includedOnlyMeshes;
  const glows = (name: string): boolean => listed().includes((stage.scene.getMeshByName(name) as AbstractMesh).uniqueId);
  return { r, stage, listed, glows };
};

describe("the glow layer's list", () => {
  const PROPS: readonly [string, PropDescriptor][] = [
    ["Neon Koi's sign and its carp", sign],
    ["a plate", { ...sign, label: "KLINIKA" }],
    ["a lamp", { kind: "lamp", color: "#ffd9a0" }],
    ["a bag", { kind: "loot", style: "bag", best: null }],
  ];

  it.each(PROPS)("is as long after five new games as after the first: %s", (_, view) => {
    const { r, listed } = world();
    const bare = listed().length;
    // An empty list would have the layer draw every mesh: the pooled beams are always in it.
    expect(bare).toBeGreaterThan(0);
    const long = Array.from({ length: 5 }, () => {
      r.spawn(7 as EntityId, view, at(koi.center));
      const there = listed().length;
      r.clear();
      return [there - bare, listed().length - bare];
    });
    expect(long[0]![0]).toBeGreaterThan(0);
    expect(long).toEqual(Array.from({ length: 5 }, () => [long[0]![0], 0]));
  });

  it.each<[string, PropDescriptor]>([["bag", { kind: "loot", style: "bag", best: null }], ["pool", { kind: "water", size: { x: 4, y: 0.1, z: 4 } }]])("loses only the one of two that is taken: a %s", (_, view) => {
    const { r, stage, listed } = world();
    const [bare, meshes] = [listed().length, stage.scene.meshes.length];
    for (const id of [7, 8]) r.spawn(id as EntityId, view, at(koi.center));
    const [both, drawn] = [listed().length - bare, stage.scene.meshes.length - meshes];
    expect(drawn).toBeGreaterThan(0);
    const left = [7, 8].map((id) => (r.despawn(id as EntityId), [listed().length - bare, stage.scene.meshes.length - meshes]));
    expect(left).toEqual([[both / 2, drawn / 2], [0, 0]]);
  });
});

describe("the glow of a bag, of a sign and of a lamp", () => {
  const away = new Vector3(koi.center.x, 1.6, koi.center.z + 20);
  /** Something in the layer, and what hides it: is it in the layer, and which places the sight was asked about. */
  const judged = (view: PropDescriptor, p: { x: number; y: number; z: number }) => {
    const { r, stage, listed } = world();
    const bare = new Set(listed());
    r.spawn(7 as EntityId, view, at(p));
    const own = stage.scene.meshes.filter((m) => listed().includes(m.uniqueId) && !bare.has(m.uniqueId));
    expect(own.length).toBeGreaterThan(0);
    let x = 0;
    /** Every look is from a new place, else nothing is judged again. */
    return (hidden: boolean): { shown: boolean[]; asked: Vector3[] } => {
      const asked: Vector3[] = [];
      r.props.updateGlow(away.add(new Vector3((x += 1), 0, 0)), (_, to) => (asked.push(to.clone()), hidden));
      return { shown: [...new Set(own.map((m) => listed().includes(m.uniqueId)))], asked };
    };
  };

  it("a bag's is out of the layer behind a wall, and in it again once the bag is seen", () => {
    const p = { x: koi.center.x, y: 0.2, z: koi.center.z };
    const look = judged({ kind: "loot", style: "bag", best: null }, p);
    const [seen, hidden, again] = [look(false), look(true), look(false)];
    expect([seen.shown, hidden.shown, again.shown]).toEqual([[true], [false], [true]]);
    // The sight is asked about the place the bag lies at.
    for (const { asked } of [seen, hidden, again]) expect(asked.map(({ x, y, z }) => ({ x, y, z }))).toEqual([p]);
  });

  it.each<[string, PropDescriptor, string]>([
    ["a sign's", sign, "e7-tubes"],
    ["a lamp's", { kind: "lamp", color: "#ffd9a0" }, "e7-bulb"],
  ])("%s is judged at the middle of its lit part, not at the place it is put at", (_, view, part) => {
    const { r, stage } = world();
    r.spawn(7 as EntityId, view, at(koi.center));
    const lit = (stage.scene.getMeshByName(part) as AbstractMesh).getBoundingInfo().boundingBox.centerWorld;
    expect(Vector3.Distance(lit, new Vector3(koi.center.x, koi.center.y, koi.center.z)), "the two are apart").toBeGreaterThan(0.05);
    const asked: Vector3[] = [];
    r.props.updateGlow(away, (_eye, to) => (asked.push(to.clone()), false));
    // The carp over Neon Koi's sign is asked about after it.
    expect(Vector3.Distance(asked[0]!, lit)).toBeLessThan(0.01);
  });
});

/** Is there a house or the ground at the place, as the game asks (`MapCitySlot.sight`)? */
const solid = (x: number, y: number, z: number): boolean => {
  const { entries } = clinicCell();
  return entries.roofOver(x, y, z) || y < (entries.heightAt(x, z) ?? -Infinity) - 0.3;
};
const sight = (from: Vector3, to: Vector3): boolean => sightBlocked(solid, from, to);
const TUBES = planCarp().tubes;
const bar = INTERIORS.find((i) => i.id === "neon-koi")!;

describe("the glow of Neon Koi's carp", () => {
  const hung = () => {
    const w = world();
    w.r.spawn(7 as EntityId, sign, at(koi.center));
    const from = (x: number, y: number, z: number, blocked = sight): [carp: boolean, sign: boolean] => {
      w.r.props.updateGlow(new Vector3(x, y, z), blocked);
      return [w.glows("koi-carp-tubes"), w.glows("e7-tubes")];
    };
    return { ...w, from };
  };

  it("does not come through the ceiling of the bar, and is there again out on the deptak", () => {
    const { from } = hung();
    const deptak = from(315, 1.6, -80);
    expect(deptak).toEqual([true, true]);
    for (const room of bar.rooms) for (const kx of [0.1, 0.5, 0.9]) for (const kz of [0.1, 0.5, 0.9]) {
      const [x, z] = [room.minX + (room.maxX - room.minX) * kx, room.minZ + (room.maxZ - room.minZ) * kz];
      expect(from(x, room.bottom + 1.6, z)[0], `${x} ${z}`).toBe(false);
    }
    expect(from(315, 1.6, -80)).toEqual(deptak);
  });

  it("is touched only when what is seen changes, and a prop that does not glow is not asked about", () => {
    const { r, stage, from } = hung();
    r.spawn(8 as EntityId, { kind: "block", size: { x: 1, y: 1, z: 1 }, material: "concrete" }, at({ x: 315, y: 0.5, z: -84 }));
    from(315, 1.6, -80);
    let [touched, asked] = [0, 0];
    for (const f of ["addIncludedOnlyMesh", "removeIncludedOnlyMesh"] as const) {
      const own = stage.glow[f].bind(stage.glow);
      stage.glow[f] = (m) => (touched++, own(m));
    }
    const look = (seen: boolean) => (_: Vector3, to: Vector3): boolean => {
      if (to.y < 1) asked++;
      return !seen;
    };
    expect(from(317, 1.6, -80, look(true))).toEqual([true, true]);
    expect(touched).toBe(0);
    expect(from(315, 1.6, -80, look(false))).toEqual([false, false]);
    expect(touched).toBeGreaterThan(0);
    expect(asked).toBe(0);
  });

  it("is judged by itself: the sign under the eaves may be hidden and the carp over them not, and the other way round", () => {
    const { from } = hung();
    expect(from(315, 1.6, -80, (_, to) => to.y < 10)).toEqual([true, false]);
    expect(from(300, 1.6, -80, (_, to) => to.y > 10)).toEqual([false, true]);
    // Seen as long as one place of its outline is.
    const tail = Math.min(...outline(TUBES).map((p) => p[0]));
    expect(from(315, 1.6, -80, (_, to) => to.x > tail + 0.01)[0]).toBe(true);
  });

  it("is not judged from more than 120 m, like a sign's: the fog has it there", () => {
    const { from } = hung();
    const ends = outline(TUBES).map((p) => p[0]);
    const all = (): boolean => true;
    expect(from(Math.max(...ends) - 119, 15.5, -93, all)).toEqual([false, false]);
    expect(from(Math.min(...ends) - 121, 15.5, -93, all)).toEqual([true, true]);
  });

  it("is in the layer again when the sign is hung again after it was hidden", () => {
    const { r, from, glows } = hung();
    expect(from(315, 1.6, -80, () => true)).toEqual([false, false]);
    r.despawn(7 as EntityId);
    r.spawn(7 as EntityId, sign, at(koi.center));
    expect([glows("koi-carp-tubes"), glows("e7-tubes")]).toEqual([true, true]);
    // And judged from where the eye still stands.
    expect(from(315, 1.6, -80, () => true)).toEqual([false, false]);
  });

  it("stays wherever on the streets round it a tube of it is seen", () => {
    const at7 = outline(TUBES).map(([x, y, z]) => ({ x, y, z }));
    const p = TUBES.sink.positions;
    const tubes = Array.from({ length: 60 }, (_, i) => 3 * Math.floor((i * p.length) / 180)).map((i) => ({ x: p[i]!, y: p[i + 1]!, z: p[i + 2]! }));
    /** Nothing at all before it, looked at every 0.3 m. */
    const free = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): boolean => {
      const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / 0.3);
      return !Array.from({ length: n - 1 }, (_, i) => (i + 1) / n).some((k) => solid(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k));
    };
    let [shown, hidden] = [0, 0];
    const lost: string[] = [];
    for (let x = 240; x <= 392; x += 4) for (let z = -160; z <= 8; z += 4) {
      const eye = { x, y: groundY(x, z) + 1.6, z };
      if (solid(eye.x, eye.y, eye.z)) continue;
      if (at7.some((to) => !sightBlocked(solid, eye, to))) {
        shown++;
        continue;
      }
      hidden++;
      if (tubes.some((to) => free(eye, to))) lost.push(`${x} ${z}`);
    }
    expect(lost).toEqual([]);
    // Both are there: the open deptak and the yards behind the houses.
    expect([shown > 150, hidden > 150]).toEqual([true, true]);
  });
});

describe("the outline the carp is judged at", () => {
  it("is the ends and the crest of its tubes, from the nose to the tail", () => {
    const p = TUBES.sink.positions;
    const all = (c: 0 | 1): number[] => Array.from({ length: p.length / 3 }, (_, i) => p[3 * i + c]!);
    const o = outline(TUBES);
    expect(o).toHaveLength(7);
    expect([o[0]![0], o[3]![1], o[6]![0]]).toEqual([Math.max(...all(0)), Math.max(...all(1)), Math.min(...all(0))]);
    o.slice(1).forEach((q, i) => expect(q[0]).toBeLessThan(o[i]![0]));
  });
});
