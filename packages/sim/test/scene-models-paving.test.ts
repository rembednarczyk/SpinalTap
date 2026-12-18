import { describe, expect, it } from "vitest";
import { ROOM_DETAIL_SHAPES, type StreetPropItem } from "@seki/core";
import type { StaticProp } from "../src/content/builders";
import { ROOM_DETAILS } from "../src/content/room-detail-scenery";
import { WORLD_CHUNKS, distanceToRect } from "../src/content/world-map";
import { groundY, surfaceY } from "../src/content/lublin/terrain";
import { edgeDistance, makePrism, prismsAt } from "../src/world/prism";

/*
 * G-1490, G-1492: a scene's room-detail model only drawn (no solid of the simulation where it stands) lies on the drawn
 * paving, which stands 4 to 16 cm over the ground where the street lifts it (`surfaceLiftAt`): on the ground, a mat, a
 * grate, the butts in a joint, a settlement's outline flush with the square sat whole in it. A model drawn over its
 * solid stands on the ground with it, as the furniture does (#1821, G-1479); one hung on a wall or a jamb stands on no
 * paving and stays as it is. Every scene, every model where the paving is lifted.
 */

/** W-3's halls: their models stand on the factory floor the engine draws over the yard (`FLOOR_TOP`), not on the map's paving. */
const HALLS: ReadonlySet<string> = new Set(["tessen-office", "tessen-office-dressing", "w3-hall", "w3-hall-dressing", "w3-basement"]);

/**
 * The models on the ground drawn over their solid, by scene and key: how far the model's foot may lie off the solid's
 * footprint (m). The gantry's foot is the middle between its legs' solids, 2.75 m off each; the machine room's model and
 * its chemistry stand at its block's edge, the bar at its counter's; the stalls' models and their festoons 0.3 m off
 * their stalls' solids (the awning's front).
 */
const ON_SOLID: ReadonlyMap<string, number> = new Map([
  ["car-wash/rd-cw-gantry", 2.8],
  ["car-wash/rd-cw-machine", 0.01],
  ["car-wash/rd-cw-chem", 0.01],
  ["car-wash/rd-cw-pay", 0],
  ["brama/rd-bk-dumpster", 0],
  ["t1/rd-t1-cart", 0],
  // The bowls and cups on Fumiko's counter, 1 m up on its solid, its edge the front wall's face (G-1492).
  ["t1/rd-t1-counter", 0],
  ["t2/rd-t2-tribute", 0],
  ["rynek/rd-ry-table", 0],
  ["grodzka/rd-gr-chips", 0],
  ["deptak/rd-dp-bar", 0.01],
  // Its blanket of goods lies under the drawn paving: G-1503, a fix of its own (the stall's solid and model stay).
  ["plac-zamkowy/rd-pz-stall", 0.31],
  ["targ-market/rd-targ-festoon", 0.31],
]);

/**
 * The models hung on a wall or a jamb, none of their geometry on the ground (their Blender scripts): the scanner from
 * 0.25 m, the neon's box from 2.3 m, Fumiko's hatch from 1 m and her extract over its awning, the metro's lamp from
 * 2.5 m, the Hebi's bulb on its bracket from 3.4 m.
 */
const HUNG: ReadonlySet<string> = new Set([
  "brama/rd-bk-scanner",
  "brama/rd-bk-neon-box",
  "t1/rd-t1-hatch",
  "t1/rd-t1-extract",
  "plac-zamkowy/rd-pz-metro-lamp",
  "dworzec-metro/rd-pz-metro-lamp",
  "hebi-bulbs/rd-targ-bulb-wall",
]);

const keyOf = (i: StreetPropItem): string => ROOM_DETAIL_SHAPES[i.variant]!.key;

/** A solid's prisms: its own, a building's outline, or a block's box. */
const prismsOf = (p: StaticProp) => {
  const defs = p.prisms ?? (p.view.kind === "building" ? [{ points: p.view.outline, bottom: 0, top: p.view.height }] : null);
  if (defs) return prismsAt(defs, p.center);
  if (p.view.kind !== "block") return [];
  const [hx, hy, hz] = [p.view.size.x / 2, p.view.size.y / 2, p.view.size.z / 2];
  const { x, y, z } = p.center;
  return [makePrism([{ x: x - hx, z: z - hz }, { x: x + hx, z: z - hz }, { x: x + hx, z: z + hz }, { x: x - hx, z: z + hz }], y - hy, y + hy)];
};

/**
 * Whether one prism of a solid stands under the model's foot from the ground: the foot within `margin` of its footprint,
 * its bottom at the foot or below, its top over it. An awning or a vault over the foot is no solid under it.
 */
const overSolid = (x: number, z: number, y: number, margin: number): boolean =>
  WORLD_CHUNKS.filter((c) => distanceToRect(x, z, c.bounds) <= 32)
    .flatMap((c) => [...c.props, ...(c.street ?? []), ...(c.rooms ?? [])])
    .some((p) => p.solid && prismsOf(p).some((q) => edgeDistance(q, x, z) <= margin && q.bottom <= y + 0.05 && q.top >= y + 0.1));

/** The models of every scene but W-3's halls on the ground (within a centimetre) where the paving stands over it. */
const onGround = () =>
  ROOM_DETAILS.filter((r) => !HALLS.has(r.name)).flatMap((r) =>
    r.items
      .filter((i) => i.prop === "room-detail" && surfaceY(i.x, i.z) - groundY(i.x, i.z) > 0.01 && Math.abs(i.y - groundY(i.x, i.z)) < 0.01)
      .map((i) => ({ name: `${r.name}/${keyOf(i)}`, i })),
  );

describe("the scenes' models on the paving (G-1490, G-1492)", () => {
  it("stands on the ground under the lifted paving only a model over its solid or hung on a wall", () => {
    const sunk = onGround()
      .filter(({ name, i }) => {
        if (HUNG.has(name)) return false;
        const margin = ON_SOLID.get(name);
        return margin === undefined || !overSolid(i.x, i.z, i.y, margin);
      })
      .map(({ name, i }) => `${name} at ${i.x.toFixed(2)},${i.z.toFixed(2)}: ${((surfaceY(i.x, i.z) - i.y) * 100).toFixed(0)} cm under the paving`);
    expect(sunk).toEqual([]);
  });

  it("keeps each model on its solid or hung where the paving is lifted, so none of them is let through by name alone", () => {
    const names = new Set(onGround().map((m) => m.name));
    expect([...ON_SOLID.keys(), ...HUNG].filter((n) => !names.has(n))).toEqual([]);
  });
});
