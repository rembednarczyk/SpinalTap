import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ROOM_DETAIL_SHAPES, SURFACE_LIFT, type StreetPropItem } from "@seki/core";
import type { StaticProp } from "../src/content/builders";
import { INTERIORS, interiorAt } from "../src/content/interior-areas";
import { ROOM_DETAILS } from "../src/content/room-detail-scenery";
import { WORLD_CHUNKS, distanceToRect } from "../src/content/world-map";
import { turnLocal } from "../src/content/lublin/furniture";
import { groundY, laidPlane, surfaceY } from "../src/content/lublin/terrain";
import { onDrawnPaving } from "../src/content/laid-detail";
import { W3_Y } from "../src/content/tessen-w3/site";
import { edgeDistance, makePrism, prismsAt } from "../src/world/prism";

/*
 * G-1490, G-1492: a scene's room-detail model only drawn (no solid of the simulation where it stands) lies on the drawn
 * paving, which stands 4 to 16 cm over the ground where the street lifts it (`surfaceLiftAt`): on the ground, a mat, a
 * grate, the butts in a joint, a settlement's outline flush with the square sat whole in it. A model drawn over its
 * solid stands on the ground with it, as the furniture does (#1821, G-1479); one hung on a wall or a jamb stands on no
 * paving and stays as it is. Every scene, every model where the paving is lifted.
 */

/**
 * G-1501: the factory floor the engine draws in W-3's ground-floor rooms over the yard (`FLOOR_TOP` of
 * `w3-inside-geometry.ts`, from 2 cm over the halls' floor `W3_Y` up to 1.2 cm over the asphalt's lift): what stands in
 * them stands on it, not on the map's paving.
 */
const FLOOR_TOP = SURFACE_LIFT.road + 0.012;
const FLOORED = INTERIORS.filter((i) => i.id === "w3-hall")
  .flatMap((i) => i.rooms)
  .filter((r) => Math.abs(r.bottom - W3_Y) < 0.01);
const onFloor = (x: number, z: number): boolean => FLOORED.some((r) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ);
/** Tessen's office in W-3's tower: no floor of its own drawn, the ground under it uneven (a finding of G-1501's), out of this rule. */
const OFFICE: ReadonlySet<string> = new Set(["tessen-office", "tessen-office-dressing"]);

/**
 * The models on the ground drawn over their solid, by scene and key: how far the model's foot may lie off the solid's
 * footprint (m). The stalls' models and their festoons 0.3 m off their stalls' solids (the awning's front).
 */
const ON_SOLID: ReadonlyMap<string, number> = new Map([
  ["car-wash/rd-cw-pay", 0],
  ["brama/rd-bk-dumpster", 0],
  // The bowls and cups on Fumiko's counter, 1 m up on its solid, its edge the front wall's face (G-1492).
  ["t1/rd-t1-counter", 0],
  ["t2/rd-t2-tribute", 0],
  ["grodzka/rd-gr-chips", 0],
  // The festoon between the stall's front posts only: its blanket of goods is `rd-pz-blanket`, laid on the paving (G-1503).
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

/**
 * G-1509: the models over a solid nothing stands on (the solid not drawn, `scenery`: the model is its look), on the paving
 * drawn over the ground with what stands on it, along its slope where their shape is `laid`. On the ground with their
 * solids they stood in it off the solids: the gantry's rails (now models of their own) and the chemistry 23-30 cm on
 * the bay's rising south edge, the machine room's door 10 cm, Tetsu's trestles 10 cm, the cart's wheels and the bar's
 * stools 8 cm.
 */
const OVER_SOLID: ReadonlySet<string> = new Set([
  "car-wash/rd-cw-gantry",
  "car-wash/rd-cw-rail",
  "car-wash/rd-cw-machine",
  "car-wash/rd-cw-chem",
  "t1/rd-t1-cart",
  "rynek/rd-ry-table",
  "deptak/rd-dp-bar",
]);

/** How deep a model's geometry off its solids may stand in the drawn paving (m): less than a wheel's or a sleeper's edge. */
const SINK = 0.02;

/** How deep any model of a scene out of doors may stand in the drawn paving (m): a millimetre, the file's rounding and the float's. */
const ON_PAVING = 0.001;
/** A model's foot in its file: its vertices this low over its origin stand on what it stands on (m). */
const FOOT = 0.005;
/**
 * How high a laid model's foot may hang over the drawn paving under it (m): a plane over a bent pad or past a kerb's step
 * lifts it off there (G-1517, the verifier's round 1: the car wash's bay floor 12 cm over its pad, the Brama's booth 17
 * cm over the carriageway past its kerb).
 */
const HANG = 0.03;

/**
 * G-1517: the scenes whose models stand indoors, in a room of `INTERIORS` or under the ground (deeper than `UNDERGROUND`
 * under it), on a floor of their own the map's paving is not drawn on: the bars and the clinic on their floors, the
 * metro's platforms, W-3's basement, Alchemia's car parks, tunnel, shelter, food hall, gallery and its shops (Szymon's
 * papers on a shop's counter, 1 m over its floor and 0.3-2 m under the street: no paving over them). A scene out of
 * doors that shows up here was let out of the rule by a room drawn over it.
 */
const INDOORS: ReadonlySet<string> = new Set([
  // Koi's back yard keeps its stock in the bar's back room, the rest of it out of doors.
  ...["koi", "koi-back", "clinic", "capsule", "trasa", "w3-basement", "shelter", "p2", "p1", "foodhall", "p2-tunnel-dressing"],
  ...["shop-dressing", "shelter-dressing", "p1-dressing", "pavilion-roof"],
  ...["metro-shinsekai-A", "metro-kanal-A", "metro-targ-A", "metro-doki-A"],
]);
/** The laid models whose foot may hang higher over the paving than `HANG`, and how high (m), each with its reason. */
const HANG_OFF: ReadonlyMap<string, number> = new Map([
  // Plac Zamkowy's blanket of goods (G-1503, G-1507): its cloth bridges a paving's edge on three stalls of the sloping
  // square, a corner 6.7 cm over it on stall 756.6,291.0 (its middle held to 8 cm by `plac-zamkowy-blanket`): a cloth
  // lies over a kerb, it does not fold into it. The cloth's alone: the butts and the cup round it, which hung 7.5-8.5 cm
  // in its model, lie on the paving in their own (`rd-pz-butts`, draped, G-1517).
  ["plac-zamkowy/rd-pz-blanket", 0.07],
]);
/** How far under the ground a model's foot stands in a room dug under it (m): a cellar's step, not a dip of the street. */
const UNDERGROUND = 0.3;

const keyOf = (i: StreetPropItem): string => ROOM_DETAIL_SHAPES[i.variant]!.key;

interface Glb {
  readonly nodes: readonly { readonly name: string; readonly mesh?: number }[];
  readonly meshes: readonly { readonly primitives: readonly { readonly attributes: { readonly POSITION: number } }[] }[];
  readonly accessors: readonly { readonly bufferView: number; readonly byteOffset?: number; readonly count: number }[];
  readonly bufferViews: readonly { readonly byteOffset?: number; readonly byteStride?: number }[];
}

/**
 * The vertices of the room-detail files' models of `keys` in a scene's frame (x across, y up, z out of the front, as
 * `tools/blender/shapes.py` builds them: its glTF's x mirrored), read off the files the renderer draws.
 */
const modelVertices = (keys: ReadonlySet<string>): Map<string, Float32Array> => {
  const city = new URL("../../app/public/city/", import.meta.url);
  const out = new Map<string, Float32Array>();
  for (const file of readdirSync(city).filter((f) => /^room-detail-.*\.glb$/.test(f))) {
    const bytes = readFileSync(new URL(file, city));
    const length = bytes.readUInt32LE(12);
    const glb = JSON.parse(bytes.toString("utf8", 20, 20 + length)) as Glb;
    for (const node of glb.nodes) {
      if (node.mesh === undefined || !keys.has(node.name)) continue;
      const a = glb.accessors[glb.meshes[node.mesh]!.primitives[0]!.attributes.POSITION]!;
      const view = glb.bufferViews[a.bufferView]!;
      const [start, stride] = [28 + length + (view.byteOffset ?? 0) + (a.byteOffset ?? 0), view.byteStride ?? 12];
      const v = new Float32Array(a.count * 3);
      for (let k = 0; k < a.count; k++) {
        v[3 * k] = -bytes.readFloatLE(start + k * stride);
        v[3 * k + 1] = bytes.readFloatLE(start + k * stride + 4);
        v[3 * k + 2] = bytes.readFloatLE(start + k * stride + 8);
      }
      out.set(node.name, v);
    }
  }
  return out;
};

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

/**
 * How deep the model's geometry stands in the drawn paving at most where no solid stands (m), and where: its vertices as
 * the renderer places them (`roomDetailXform`: turned by its yaw, sheared along `laidPlane` where its shape is `laid` and it rests on that plane).
 * A vertex in a solid's prism (to a centimetre off its footprint: a wall's face, a block's edge) is the solid's.
 */
const sunkOffSolid = (i: StreetPropItem, v: Float32Array): { depth: number; at: string; hang: number; hangAt: string } => {
  const { laid, draped } = ROOM_DETAIL_SHAPES[i.variant]!;
  const { gx, gz } = (laid && laidPlane(i.x, i.y, i.z, i.yaw, laid)) || { gx: 0, gz: 0 };
  const drape = draped === true && onDrawnPaving(i.x, i.y, i.z);
  const solids = WORLD_CHUNKS.filter((c) => distanceToRect(i.x, i.z, c.bounds) <= 32)
    .flatMap((c) => [...c.props, ...(c.street ?? []), ...(c.rooms ?? [])])
    .filter((p) => p.solid)
    .flatMap(prismsOf)
    .filter((q) => edgeDistance(q, i.x, i.z) < 8);
  const worst = { depth: -Infinity, at: "", hang: -Infinity, hangAt: "" };
  for (let k = 0; k < v.length; k += 3) {
    const d = turnLocal(i.yaw, v[k]!, v[k + 2]!);
    const [x, z] = [i.x + d.x, i.z + d.z];
    const y = drape ? surfaceY(x, z) + v[k + 1]! : i.y + v[k + 1]! + gx * d.x + gz * d.z;
    if (solids.some((q) => edgeDistance(q, x, z) <= 0.01 && q.bottom <= y + 0.05 && q.top >= y)) continue;
    const [depth, at] = [surfaceY(x, z) - y, `${v[k]!.toFixed(2)},${v[k + 1]!.toFixed(2)},${v[k + 2]!.toFixed(2)}`];
    if (depth > worst.depth) Object.assign(worst, { depth, at });
    if (v[k + 1]! <= FOOT && -depth > worst.hang) Object.assign(worst, { hang: -depth, hangAt: at });
  }
  return worst;
};

/** The models of every scene on the ground (within a centimetre) where the paving stands over it, but W-3's floor's and the office's. */
const onGround = () =>
  ROOM_DETAILS.filter((r) => !OFFICE.has(r.name)).flatMap((r) =>
    r.items
      .filter((i) => i.prop === "room-detail" && !onFloor(i.x, i.z) && surfaceY(i.x, i.z) - groundY(i.x, i.z) > 0.01 && Math.abs(i.y - groundY(i.x, i.z)) < 0.01)
      .map((i) => ({ name: `${r.name}/${keyOf(i)}`, i })),
  );

describe("the scenes' models on the paving (G-1490, G-1492, G-1501)", () => {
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

  it("leaves no geometry of a model on or over its solid sunk in the paving off the solid (G-1509)", () => {
    const models = ROOM_DETAILS.flatMap((r) => r.items.filter((i) => i.prop === "room-detail").map((i) => ({ name: `${r.name}/${keyOf(i)}`, i }))).filter(
      ({ name }) => ON_SOLID.has(name) || OVER_SOLID.has(name),
    );
    const vertices = modelVertices(new Set(models.map(({ i }) => keyOf(i))));
    const sunk = models.flatMap(({ name, i }) => {
      const { depth, at } = sunkOffSolid(i, vertices.get(keyOf(i))!);
      return depth > SINK ? [`${name} at ${i.x.toFixed(2)},${i.z.toFixed(2)}: ${(depth * 100).toFixed(1)} cm under the paving at ${at}`] : [];
    });
    expect({ sunk, missing: [...OVER_SOLID].filter((n) => !models.some((m) => m.name === n)) }).toEqual({ sunk: [], missing: [] });
  });

  it("stands every scene's model out of doors on the drawn paving, none of its geometry sunk in it (G-1517)", () => {
    const indoors = (i: StreetPropItem): boolean => i.y < groundY(i.x, i.z) - UNDERGROUND || interiorAt({ x: i.x, y: i.y + 0.05, z: i.z }) !== null;
    const models = ROOM_DETAILS.filter((r) => !OFFICE.has(r.name)).flatMap((r) =>
      r.items.filter((i) => i.prop === "room-detail" && !onFloor(i.x, i.z)).map((i) => ({ scene: r.name, name: `${r.name}/${keyOf(i)}`, i })),
    );
    const out = models.filter(({ name, i }) => !HUNG.has(name) && !indoors(i));
    const vertices = modelVertices(new Set(out.map(({ i }) => keyOf(i))));
    const placed = out.map(({ name, i }) => ({ name, i, ...sunkOffSolid(i, vertices.get(keyOf(i))!) }));
    const where = (name: string, i: StreetPropItem) => `${name} at ${i.x.toFixed(2)},${i.z.toFixed(2)}`;
    const sunk = placed.filter((m) => m.depth > ON_PAVING).map((m) => `${where(m.name, m.i)}: ${(m.depth * 100).toFixed(1)} cm under the paving at ${m.at}`);
    const onIt = (i: StreetPropItem): boolean => {
      const { laid, draped } = ROOM_DETAIL_SHAPES[i.variant]!;
      return laid ? laidPlane(i.x, i.y, i.z, i.yaw, laid) !== null : draped === true && onDrawnPaving(i.x, i.y, i.z);
    };
    const laid = placed.filter(({ i }) => onIt(i));
    const hung = laid.filter((m) => m.hang > (HANG_OFF.get(m.name) ?? HANG)).map((m) => `${where(m.name, m.i)}: its foot ${(m.hang * 100).toFixed(1)} cm over the paving at ${m.hangAt}`);
    // Every draped model out of doors on the drawn paving: off it the renderer stands it level at its foot (`bakeRoomDetail`), not draped.
    const adrift = out
      .filter(({ i }) => ROOM_DETAIL_SHAPES[i.variant]!.draped && !onDrawnPaving(i.x, i.y, i.z))
      .map(({ name, i }) => `${where(name, i)}: its foot ${((i.y - surfaceY(i.x, i.z)) * 100).toFixed(1)} cm off the paving`);
    const inside = [...new Set(models.filter(({ i }) => indoors(i)).map(({ scene }) => scene))];
    expect({ sunk, hung, adrift, outdoors: inside.filter((s) => !INDOORS.has(s)) }).toEqual({ sunk: [], hung: [], adrift: [], outdoors: [] });
    expect(out.length).toBeGreaterThan(300);
  });

  it("stands every model on W-3's factory floor on its top, none sunk in it from the halls' floor", () => {
    const models = ROOM_DETAILS.flatMap((r) => r.items.filter((i) => i.prop === "room-detail" && onFloor(i.x, i.z)).map((i) => ({ name: `${r.name}/${keyOf(i)}`, i })));
    const sunk = models
      .filter(({ i }) => i.y > W3_Y - 0.01 && i.y < W3_Y + FLOOR_TOP - 0.001)
      .map(({ name, i }) => `${name} at ${i.x.toFixed(2)},${i.z.toFixed(2)}: ${((W3_Y + FLOOR_TOP - i.y) * 100).toFixed(1)} cm under the floor`);
    expect(sunk).toEqual([]);
    expect(models.filter(({ i }) => Math.abs(i.y - W3_Y - FLOOR_TOP) < 0.001).length).toBeGreaterThan(10);
  });
});
