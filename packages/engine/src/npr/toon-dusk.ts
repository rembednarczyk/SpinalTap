import type { ShaderMaterial } from "../babylon";
import { DISTRICT_PALETTES } from "./district-palette";
import { DUSK_LOOK } from "./dusk-look";
import { hex } from "./toon-material-factory";

/** The clock of the failing lamps starts over here: both their sines are whole there, near enough (s). */
const CLOCK = 2 * Math.PI * 100;

/**
 * The dusk's uniform (ADR-0143 P1b, `dusk-look.ts`) of every toon material: one object they all hold, so a new hour, a
 * step indoors and the flicker's clock are a write to it, and no material is visited. Without the look nothing reads it.
 * Kept apart from `ToonMaterials` (ADR-0031), as the wet ground's share is.
 */
export class ToonDusk {
  private readonly value = { x: 0, y: 0, z: 0, w: 0 };
  private reduced = false;
  /** The neon of the district on screen (`DistrictPalette.neon`). */
  neon: readonly [string, string] = DISTRICT_PALETTES["shinsekai-7"].neon;

  constructor(readonly on: boolean) {}

  /** How much of the night's dusk the city shows now, 0..1. */
  get night(): number {
    return this.value.x;
  }

  /** How much of the day's, 0..1. */
  get day(): number {
    return this.value.y;
  }

  apply(m: ShaderMaterial): void {
    if (this.on) m.setVector4("duskNow", this.value);
  }

  /** The district's neon on a material that draws with `DUSK_NEON_GLSL` (the tubes, the towers' lights). */
  applyNeon(m: ShaderMaterial): void {
    if (!this.on) return;
    m.setColor3("neonA", hex(this.neon[0]));
    m.setColor3("neonB", hex(this.neon[1]));
    m.setFloat("neonShare", DUSK_LOOK.neon.share);
    m.setFloat("neonGain", 1 + (DUSK_LOOK.neon.gain - 1) * this.night);
  }

  /** The hour (night 0 .. day 1) and how far the eye is under a roof (0..1): the rooms have none of it. */
  setLook(daylight: number, indoors: number): void {
    if (!this.on) return;
    const [t, out] = [Math.max(0, Math.min(1, daylight)), 1 - Math.max(0, Math.min(1, indoors))];
    this.value.x = (1 - t) * out;
    this.value.y = t * out;
  }

  /** Accessibility (ADR-0028): every lamp burns still. */
  setReduceFlashes(on: boolean): void {
    this.reduced = on;
  }

  /** The failing lamps' clock; `calm` 0..1 is how still they burn (1 by a place of remembrance). */
  update(dt: number, calm: number): void {
    this.value.z = this.reduced ? 0 : 1 - calm;
    this.value.w = (this.value.w + dt) % CLOCK;
  }
}
