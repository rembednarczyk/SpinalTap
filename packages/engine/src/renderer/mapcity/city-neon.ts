import type { Vec3 } from "@seki/core";
import type { ToonNeon } from "../../npr/toon-neon";
import type { MapEntries } from "./map-entries";

/** Milliseconds a frame for the neons' light in the air (`npr/neon-field.ts`). */
const NEON_SLICE = 3;

/** A frame's share of the neons' light round the eye, over the street under it (ADR-0143 P1d-2); `whole`: all of it at once, for a game stepped by hand. */
export const lightCity = (neon: ToonNeon, entries: MapEntries, dt: number, eye: Vec3, whole: boolean, now: () => number = () => performance.now()): void =>
  neon.update(dt, eye, entries.heightAt(eye.x, eye.z) ?? 0, whole ? Infinity : NEON_SLICE, now);
