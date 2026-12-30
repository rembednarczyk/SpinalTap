import { BARRIER_OPENINGS, BARRIER_THICKNESS, type StreetPropItem, VEHICLE_SIZE, figureFootprint, figureLayout } from "@seki/core";
import { prismsAt } from "../world/prism";
import type { StaticProp } from "./builders";
import { chunkBuildings } from "./lublin/city";
import { furnitureProps } from "./lublin/furniture";
import type { Pt } from "./lublin/road-chains";
import { MAP_REACH } from "./lublin/map-chunks";
import type { LublinChunkData } from "./lublin/types";
import { chunkPassages } from "./lublin/sites";
import { surfaceY } from "./lublin/terrain";
import { GAME_PROPS, streetPropsNear } from "./street-props";
import { projectOn } from "./traffic-lane";
import type { VanRow } from "./lublin/van-slot";
import { type Outline, type VanBody, vanLines } from "./van-line";

/*
 * What a delivery van keeps off on a pedestrian street (G-2224): the solids of the map as the simulation has them (its
 * furniture, its buildings with the passages through them, the game's own props), and what stands there with no solid: a
 * café's garden and the people sitting. The walls, fences and hedges are cut open where a lane runs through them
 * (`nearCarLane`, `barrier-room.ts`), so they cannot be read as they are laid: off the street's axis they are read off the map.
 */

/** Room a van keeps to everything beside, before and behind it (m). */
export const VAN_ROOM = 0.25;
const [WIDTH, LENGTH] = [Math.max(VEHICLE_SIZE.van.width, VEHICLE_SIZE.delivery.width), Math.max(VEHICLE_SIZE.van.length, VEHICLE_SIZE.delivery.length)];
/** Half the bigger van and its room. */
export const VAN_BODY: VanBody = { w: WIDTH / 2 + VAN_ROOM, l: LENGTH / 2 + VAN_ROOM };
/** What tops out lower than this over the street goes under a van; what starts higher than it stands lets it under (m). */
const [UNDER, OVER] = [0.15, Math.max(VEHICLE_SIZE.van.height, VEHICLE_SIZE.delivery.height) + 0.1];
/** Does what stands between these heights stand in a van's way on a street at `y`: neither under it nor over it? */
export const inWay = (q: { readonly top: number; readonly bottom: number }, y: number): boolean => q.top > y + UNDER && q.bottom < y + OVER;
/** The outlines are read this far off the axis: the furthest the line leaves it and the van's own corner (m). */
const REACH = 8;
/** A café garden's deck, half its width and half its depth (`GARDEN` in the importer's `props-gardens.ts`) (m). */
const GARDEN = { x: 2.1, z: 1.5 } as const;

/** The outlines of a piece no body meets, but a van would drive through: a garden's deck, a sitter. */
export const softOutlines = (item: StreetPropItem): Outline[] => {
  const [c, s] = [Math.cos(item.yaw), Math.sin(item.yaw)];
  const box = (x: number, z: number, hx: number, hz: number): Outline =>
    ([[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]] as const).map(([a, b]): Pt => [item.x + (x + a) * c + (z + b) * s, item.z - (x + a) * s + (z + b) * c]);
  if (item.prop === "cafe-garden") return [box(0, 0, GARDEN.x, GARDEN.z)];
  return item.prop === "figure" ? figureFootprint(figureLayout(item.variant)).map((f) => box(f.x, f.z, f.r, f.r)) : [];
};

/** A wall, a fence or a hedge nearer than this to the axis is no bank of the street but lies across it, and opens for the van (m). */
const ACROSS = 1.45;
/** The map's walls, fences and hedges beside the axis, a metre at a time. */
export const barrierOutlines = (barriers: NonNullable<LublinChunkData["barriers"]>, axis: readonly Pt[]): Outline[] =>
  barriers.flatMap((b) => {
    if (BARRIER_OPENINGS.has(b.kind)) return [];
    const half = BARRIER_THICKNESS[b.kind] / 2;
    const out: Outline[] = [];
    for (let i = 0; i + 3 < b.line.length; i += 2) {
      const [ax, az, bx, bz] = [b.line[i]!, b.line[i + 1]!, b.line[i + 2]!, b.line[i + 3]!];
      const len = Math.hypot(bx - ax, bz - az);
      const n = Math.max(1, Math.ceil(len));
      const [nx, nz] = len > 0 ? [((bz - az) / len) * half, (-(bx - ax) / len) * half] : [0, 0];
      for (let k = 0; k < n; k++) {
        const [px, pz, qx, qz] = [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n, ax + ((bx - ax) * (k + 1)) / n, az + ((bz - az) * (k + 1)) / n];
        const d = projectOn(axis, (px + qx) / 2, (pz + qz) / 2).d;
        if (d > ACROSS && d < REACH) out.push([[px + nx, pz + nz], [qx + nx, qz + nz], [qx - nx, qz - nz], [px - nx, pz - nz]]);
      }
    }
    return out;
  });

/** What a van on the street along `axis` keeps off, by the outlines whose box comes within its body's reach of a point. */
export const vanOutlines = (axis: readonly Pt[]): ((x: number, z: number) => readonly Outline[]) => {
  const [xs, zs] = [axis.map((p) => p[0]), axis.map((p) => p[1])];
  const box = { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
  const pieces = streetPropsNear(box, REACH);
  const chunks = MAP_REACH.near(box, REACH);
  const solids: StaticProp[] = [...chunks.flatMap((c) => chunkBuildings(c, [], chunkPassages(c))), ...furnitureProps(pieces), ...GAME_PROPS.filter((p) => p.solid)];
  const near = (o: Outline): boolean => o.some((p) => p[0] > box.minX - REACH && p[0] < box.maxX + REACH) && o.some((p) => p[1] > box.minZ - REACH && p[1] < box.maxZ + REACH);
  const met = solids.flatMap((p) =>
    (p.prisms ? prismsAt(p.prisms, p.center) : p.view.kind === "block" ? [blockOf(p.center, p.view.size)] : []).flatMap((q): Outline[] => {
      const o = q.points.map((c): Pt => [c.x, c.z]);
      if (!near(o)) return [];
      const at = o.reduce((b, c) => (projectOn(axis, c[0], c[1]).d < projectOn(axis, b[0], b[1]).d ? c : b));
      const y = surfaceY(at[0], at[1]);
      return inWay(q, y) ? [o] : [];
    }),
  );
  const all = [...met, ...[...pieces.flatMap(softOutlines), ...chunks.flatMap((c) => barrierOutlines(c.barriers ?? [], axis))].filter(near)].map((o) => ({
    o,
    minX: Math.min(...o.map((p) => p[0])) - REACH,
    maxX: Math.max(...o.map((p) => p[0])) + REACH,
    minZ: Math.min(...o.map((p) => p[1])) - REACH,
    maxZ: Math.max(...o.map((p) => p[1])) + REACH,
  }));
  return (x, z) => all.filter((b) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ).map((b) => b.o);
};

/** The lines of a van down the street along `axis`, laid now: a row of the vans' table. */
export const vanRowOf = (axis: readonly Pt[]): VanRow => ({ axis, ways: vanLines(axis, vanOutlines(axis), VAN_BODY) });

const blockOf = (c: { readonly x: number; readonly y: number; readonly z: number }, s: { readonly x: number; readonly y: number; readonly z: number }) => ({
  points: [{ x: c.x - s.x / 2, z: c.z - s.z / 2 }, { x: c.x + s.x / 2, z: c.z - s.z / 2 }, { x: c.x + s.x / 2, z: c.z + s.z / 2 }, { x: c.x - s.x / 2, z: c.z + s.z / 2 }],
  bottom: c.y - s.y / 2,
  top: c.y + s.y / 2,
});
