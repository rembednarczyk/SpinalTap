import type { StreetPropItem } from "../../../packages/core/src";
import { type CityProps, transformProp } from "../../../packages/engine/src/renderer/city-props";
import { toWorld } from "../../../packages/engine/src/renderer/mapcity/prop-batch";
import { rackXforms } from "../../../packages/engine/src/renderer/mapcity/street-models";

/**
 * `bike-wheel-floating` (G-1019): a bike rack with a parked bike or scooter (the models of
 * `street-props.glb` the renderer bakes across its hoops, `rackXforms`) one of whose tyres hangs
 * more than `FLOAT` over the ground under it (`groundY`, where the rack's foot was measured): a
 * level bike on a slope, its lower end in the air. A tyre is the lowest point of its half of the
 * bike, ahead of or behind the bike's middle along the rack's yaw. A finding is a rack, keyed by its metre.
 */

type Finding = { readonly at: string; readonly what: string };

/** How far over the ground a tyre may hang (m): the table's rounding of the rack's foot and a bend of the terrain under a wheel. */
export const FLOAT = 0.05;

/** The lowest vertex of each half of a model placed in the world, ahead of and behind `mid` along `along`. */
const lowestEnds = (positions: Float32Array, mid: { x: number; z: number }, along: { x: number; z: number }): { x: number; y: number; z: number }[] => {
  const low: ({ x: number; y: number; z: number } | null)[] = [null, null];
  for (let i = 0; i < positions.length; i += 3) {
    const v = { x: positions[i]!, y: positions[i + 1]!, z: positions[i + 2]! };
    const k = (v.x - mid.x) * along.x + (v.z - mid.z) * along.z > 0 ? 1 : 0;
    if (!low[k] || v.y < low[k]!.y) low[k] = v;
  }
  return low.filter((v) => v !== null);
};

/** Every rack of `pieces` whose parked bikes, as the renderer places them, have a tyre more than `FLOAT` over `groundY`. */
export const bikeWheelsFloating = (pieces: readonly StreetPropItem[], props: CityProps, groundY: (x: number, z: number) => number): Finding[] =>
  toWorld(
    pieces.filter((p) => p.prop === "bike-rack"),
    { x: 0, y: 0, z: 0 },
  ).flatMap((rack) => {
    const along = { x: Math.sin(rack.yaw), z: Math.cos(rack.yaw) };
    const over = rackXforms(props, rack).flatMap((b) => lowestEnds(transformProp(b.model, b.xf).positions, b.xf.origin, along).map((v) => v.y - groundY(v.x, v.z)));
    const worst = Math.max(0, ...over);
    return worst > FLOAT ? [{ at: `${rack.x.toFixed(1)},${rack.z.toFixed(1)}`, what: `a parked bike's tyre ${worst.toFixed(2)} m over the ground` }] : [];
  });
