import type { EntityId, Transform } from "@seki/core";
import { propHash } from "./city-props";

/**
 * What the renderer adds to Tessen's patrol car on repulsors (ADR-0116 stage 2), none of it the simulation's (its
 * determinism and golden hashes stay): the car bobbing on its repulsors' cushion, ±`HOVER_BOB` m at `BOB_PERIOD`,
 * each car in its own phase (from its id, so a row of them does not bob in step), and its light bar's halves
 * flashing in turn, red then cyan, each `BEACON_PERIOD / 2` (a beacon's alternating flash, as a police light bar's
 * "wig-wag"). The bar's lamps are vertex ranges of their own (`TemplateBeacon`, the bake's `beacon`): the dark half
 * is folded to a point (`placeTemplate`), so it draws nothing and costs no draw call; its far version has no ranges, its bar shines
 * whole. Pure arithmetic, no Babylon.
 */
export const HOVER_BOB = 0.03;
export const BOB_PERIOD = 1.6;
export const BEACON_PERIOD = 0.9;

/** The bar's two lamps of a template: [first vertex, vertex count] each. */
export interface TemplateBeacon {
  readonly red: readonly [number, number];
  readonly cyan: readonly [number, number];
}

export type BeaconLamp = keyof TemplateBeacon;

/** A car's bob at `time` s (m): its phase from its id. */
export const bobOf = (id: EntityId, time: number): number => {
  const phase = ((propHash(id >>> 0, 23) % 1024) / 1024) * 2 * Math.PI;
  return HOVER_BOB * Math.sin((2 * Math.PI * time) / BOB_PERIOD + phase);
};

/** The bar's lamp that is dark at `time` s: the cyan while the red flashes, then the other way. */
export const darkLamp = (time: number): BeaconLamp => {
  const t = ((time % BEACON_PERIOD) + BEACON_PERIOD) % BEACON_PERIOD;
  return t < BEACON_PERIOD / 2 ? "cyan" : "red";
};

/** A transform `dy` m up. */
export const raised = (tr: Transform, dy: number): Transform => ({ ...tr, position: { ...tr.position, y: tr.position.y + dy } });

/** A hover's transform and dark lamp at `time` s for the fleet's car `id` (its bob and its bar), or none for a car on wheels. */
export const hoverFx = (id: EntityId, tr: Transform, hover: boolean, time: number): { readonly tr: Transform; readonly dark: BeaconLamp | null } =>
  hover ? { tr: raised(tr, bobOf(id, time)), dark: darkLamp(time) } : { tr, dark: null };
