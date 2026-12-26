import type { Vec3 } from "@seki/core";
import type { ToonNeon } from "../../npr/toon-neon";
import type { MapEntries } from "./map-entries";
import type { Box2 } from "./polygon";

/** Milliseconds a frame for the neons' light in the air (`npr/neon-field.ts`). */
const NEON_SLICE = 3;

/** The map city's share of the neons' light in the air (ADR-0143 P1d-2): its houses in the light's way, and a slice of the light a frame. */
export class CityNeon {
  constructor(
    private readonly neon: ToonNeon,
    private readonly entries: MapEntries,
    private readonly now: () => number = () => performance.now(),
  ) {
    neon.solids = (...box) => entries.solidsIn(...box);
  }

  /** A building came or went. */
  touch(b: Box2): void {
    this.neon.field?.touch(b.minX, b.minZ, b.maxX, b.maxZ);
  }

  /** The light round the eye over the street under it; `whole`: all of it at once, for a game stepped by hand. */
  update(dt: number, eye: Vec3, whole: boolean): void {
    this.neon.update(dt, eye, this.entries.heightAt(eye.x, eye.z) ?? 0, whole ? Infinity : NEON_SLICE, this.now);
  }

  /** Blocks of the light still to be written: the player does not wait for them. */
  get waiting(): number {
    return this.neon.field?.pending ?? 0;
  }
}
