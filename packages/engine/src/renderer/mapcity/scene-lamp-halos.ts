import { SCENE_LAMP_GROUPS, type SceneLamp, type SceneLampGroup, groundY } from "@seki/sim";
import type { MeshSink } from "../mesh-sink";
import { planHalo, poolSize } from "./prop-batch";

/** A scene's light's glow from afar: its sprite's size and whether it pools on the ground, and how wide (m, half a side). */
export interface SceneGlow {
  readonly size: number;
  readonly pool: number | null;
}

/**
 * The glow of the scenes' lights whose fitting shows its bulb (by the key's beginning): the festoons of the markets'
 * stalls, the Hebi groups' bare bulbs, the green lamps over the metro's ways down, the strips under the pavilions'
 * glass roofs and the bulb on Po Farze's steps. Their pools stay small in a market, where the stalls stand close.
 */
const GLOWS: readonly (readonly [prefix: string, glow: SceneGlow])[] = [
  ["targ-pz-festoon-", { size: 0.9, pool: 2.4 }],
  ["targ-bazar-festoon-", { size: 0.9, pool: 2.4 }],
  ["targ-ruska-festoon-", { size: 0.9, pool: 2.4 }],
  ["targ-hebi-", { size: 1.0, pool: poolSize(3) }],
  ["targ-pz-metro", { size: 0.7, pool: 2.5 }],
  ["targ-dworzec-metro", { size: 0.7, pool: 2.5 }],
  ["metro-hall-", { size: 1.6, pool: poolSize(2.7) }],
  ["po-farze-steps", { size: 1.0, pool: poolSize(2.5) }],
];

/**
 * The scenes' lights with no glow of their own: Plac Katedralny's floodlights (the light's point lies on the wall it
 * washes, the fitting on the ground) and Po Farze's telescope screen (a panel, not a bulb).
 */
export const NO_GLOW: readonly string[] = ["kat-wash-", "po-farze-screen"];

/** A scene's light's glow, or null for one without (`NO_GLOW`) or one not yet decided. */
export const sceneLampGlow = (key: string): SceneGlow | null => GLOWS.find(([prefix]) => key.startsWith(prefix))?.[1] ?? null;

/**
 * The scenes' lights shown from afar as the street lamps are (ADR-0047): a sprite at the bulb and a pool on the ground
 * under it, in the halos' one additive mesh, at night only. Near the eye the toon shader lights round them too
 * (`SceneLamps`); far off, where it has no slot for them, the market still glows (the user's 4.12: no light that seems
 * to switch on only as the player comes near). Only the lights where `here` says their furniture stands.
 */
export const planSceneHalos = (sink: MeshSink, here: (x: number, z: number) => boolean, groups: readonly SceneLampGroup[] = SCENE_LAMP_GROUPS): SceneLamp[] => {
  const planned: SceneLamp[] = [];
  for (const l of groups.flatMap((g) => g.lamps)) {
    const glow = sceneLampGlow(l.key);
    if (!glow || !here(l.at.x, l.at.z)) continue;
    planHalo(sink, l.at, l.color, glow.size, glow.pool === null ? null : { y: groundY(l.at.x, l.at.z) + 0.24, size: glow.pool });
    planned.push(l);
  }
  return planned;
};
