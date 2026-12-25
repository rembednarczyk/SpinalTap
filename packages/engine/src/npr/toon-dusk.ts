import type { Vec3 } from "@seki/core";
import type { ShaderMaterial } from "../babylon";
import { DISTRICT_PALETTES, type DistrictPalette } from "./district-palette";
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
  private hour = 0;
  private indoors = 0;
  /** How far the light of the rooms has come back since the eye stepped under a roof, 0..1. */
  private roofed = 0;
  /** The colours of the district on screen: its neon and its rim light. */
  district: Pick<DistrictPalette, "neon" | "rim"> = DISTRICT_PALETTES["shinsekai-7"];

  /** How still the failing lamps burn for an eye at (x, z), 0..1 (`renderer/dusk-calm.ts`); quite still until the renderer says. */
  calmAt: (x: number, z: number) => number = () => 1;

  /** How far the eye is under a roof the look leaves alone, 0..1 (`renderer/dusk-roof.ts`). */
  roofOver: (dt: number, eye: Vec3) => number = () => 0;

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
    m.setColor3("neonA", hex(this.district.neon[0]));
    m.setColor3("neonB", hex(this.district.neon[1]));
    m.setFloat("neonShare", DUSK_LOOK.neon.share);
    m.setFloat("neonGain", 1 + (DUSK_LOOK.neon.gain - 1) * this.night);
  }

  /** The light on the characters' outlines in the line-art pass (`painted-ink.ts`): the district's rim, by night. */
  get inkRim(): readonly [number, number, number, number] {
    const c = hex(this.district.rim).scale(DUSK_LOOK.rim.ink);
    return [c.r, c.g, c.b, this.night];
  }

  /** The hour (night 0 .. day 1) and how far the eye is under a roof (0..1): the rooms have none of it. */
  setLook(daylight: number, indoors: number): void {
    if (!this.on) return;
    this.hour = Math.max(0, Math.min(1, daylight));
    this.indoors = Math.max(0, Math.min(1, indoors));
    this.write();
  }

  private write(): void {
    const out = 1 - Math.max(this.indoors, this.roofed);
    this.value.x = (1 - this.hour) * out;
    this.value.y = this.hour * out;
  }

  /** Accessibility (ADR-0028): every lamp burns still. */
  setReduceFlashes(on: boolean): void {
    this.reduced = on;
  }

  /** The failing lamps' clock and the roof over the eye; true when the light changed with it. */
  update(dt: number, eye: Vec3): boolean {
    if (!this.on) return false;
    this.value.z = this.reduced ? 0 : 1 - this.calmAt(eye.x, eye.z);
    this.value.w = (this.value.w + dt) % CLOCK;
    const roofed = this.roofOver(dt, eye);
    if (this.roofed === roofed) return false;
    this.roofed = roofed;
    this.write();
    return true;
  }
}
