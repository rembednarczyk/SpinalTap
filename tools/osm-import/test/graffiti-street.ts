/** Walls of a made-up street for the graffiti's tests: each on a line of its own, open before it, with what is painted on it. */
import { type GraffitiLayout, graffitiLayout } from "../../../packages/core/src/world/decals.ts";
import type { DecalSpot } from "../src/graffiti-paint.ts";

export interface Put extends GraffitiLayout {
  readonly key: string;
  readonly u: number;
  readonly bottom: number;
  readonly top: number;
  readonly x: number;
  readonly z: number;
}

/** A free stretch from 0 to `length` along +x from (x, z), looking along +z, `high` m from the ground up; `out` takes what is painted. */
export const stretch = (out: Put[], key: string, x: number, z: number, length: number, high: number, patch: Partial<DecalSpot> = {}): DecalSpot => ({
  key: `${key}:0:street:0`, building: key, zone: "street", share: 0.6,
  u0: 0, u1: length, bottom: 0.4, cap: high, length, edges: [0, length], light: 0.2,
  at: (u) => ({ x: x + u, z }),
  front: { x: 0, z: 1 },
  ground: () => 0,
  lamp: () => 20,
  seen: (_u, _y, eyes) => (eyes ? eyes.far.length * eyes.turn.length : 49),
  hidden: () => 0,
  put: (p) => {
    out.push({ ...graffitiLayout(p.variant(p.bottom)), key, u: p.u, bottom: p.bottom, top: p.top, x: x + p.u, z });
    return true;
  },
  ...patch,
});
