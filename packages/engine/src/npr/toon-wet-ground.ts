import type { ShaderMaterial } from "../babylon";
import { MAX_LAMP_STREAKS } from "./lamp-streaks";
import { PRESETS } from "./presets";
import { hex } from "./toon-material-factory";
import { WET_MIRROR_LITE } from "./wet-mirror";
import { type WetPane, applyWetPanes } from "./wet-panes";

/** Materials of the map city's wet ground (ADR-0084): they mirror the lamps near the eye. */
const mirrorsLamps = (key: string): boolean => (PRESETS as Record<string, { readonly water?: boolean }>)[key]?.water === true;

/**
 * The wet street's share of the toon uniforms (ADR-0084): how wet it is (ADR-0112), the district tint of the water,
 * pushed to every material, and the lamps it mirrors, pushed only to the wet ground's.
 * Kept apart from `ToonMaterials`, which hands it its material cache (ADR-0031).
 */
/** A street's wet from the weather's `wetness`: dry under 0.05, as wet as in the rain from 0.6 (drizzle's 0.3 half). */
export const wetLook = (wetness: number): number => {
  const t = Math.max(0, Math.min(1, (wetness - 0.05) / 0.55));
  return t * t * (3 - 2 * t);
};

export class ToonWetGround {
  private tint = "#ffffff";
  /** The rain's look (ADR-0084) until a weather is set: the city before ADR-0112. */
  private wet = 1;
  /** Off, the wet ground mirrors no lamps (the cost trial, `?koszt=`). */
  private mirroring = true;
  private streaks: { pos: number[]; col: number[] } = { pos: [], col: [] };

  /** The lit panes of the streets by who gave them, and the ones the ground mirrors now (ADR-0143 P1c). */
  private readonly given = new Map<string, readonly WetPane[]>();
  private shown: readonly { readonly pane: WetPane; readonly weight: number }[] = [];
  /** Goes up with every change of the panes given. */
  panesGiven = 0;

  constructor(private readonly materials: ReadonlyMap<string, ShaderMaterial>) {}

  /** How wet the streets look, 0 dry .. 1 as in the rain. */
  get wetness(): number {
    return this.wet;
  }

  /** District tint of the wet street. */
  setTint(color: string): void {
    if (color === this.tint) return;
    this.tint = color;
    for (const m of this.materials.values()) this.applyTint(m);
  }

  /** How wet the streets are (ADR-0112 `Weather.wetness`), pushed to every material on a change. */
  setWetness(wetness: number): void {
    const w = wetLook(wetness);
    if (Math.abs(w - this.wet) < 0.005) return;
    this.wet = w;
    for (const m of this.materials.values()) m.setFloat("wetness", w);
  }

  /** The lamps the wet street mirrors (`lamp-streaks.ts`): xyz and seed, colour with its brightness. */
  setLampStreaks(pos: readonly number[], col: readonly number[]): void {
    this.streaks = { pos: [...pos], col: [...col] };
    for (const [key, m] of this.materials) if (mirrorsLamps(key)) this.applyStreaks(m);
  }

  /** The lamps near the eye for the circles of their light: where each hangs, and how much of its circle shows (none by day). */
  lampCircles(): number[] {
    const { pos, col } = this.streaks;
    return Array.from({ length: MAX_LAMP_STREAKS * 4 }, (_, i) => (i % 4 < 3 ? (pos[i] ?? 0) : Math.min(1, 4 * (col[i - 3] ?? 0))));
  }

  /** The lit panes somebody (`owner`: a cell of the city, a sign) has now, in place of those it had; none: it is gone. */
  givePanes(owner: string, panes: readonly WetPane[]): void {
    if (panes.length > 0) this.given.set(owner, panes);
    else if (!this.given.delete(owner)) return;
    this.panesGiven++;
  }

  /** All the panes given. */
  panes(): WetPane[] {
    return [...this.given.values()].flat();
  }

  /** The panes the ground mirrors from now on. */
  showPanes(picked: readonly { readonly pane: WetPane; readonly weight: number }[]): void {
    this.shown = picked;
    for (const [key, m] of this.materials) if (mirrorsLamps(key)) applyWetPanes(m, picked);
  }

  /** The lamps' reflections on or off, whatever lamps are fed meanwhile: what they cost (`?koszt=`). */
  setMirroring(on: boolean): void {
    this.mirroring = on;
    for (const [key, m] of this.materials) if (mirrorsLamps(key)) this.applyStreaks(m);
  }

  /** Brings a new material under the material key `key` up to date. */
  apply(key: string, m: ShaderMaterial): void {
    this.applyTint(m);
    if (!mirrorsLamps(key)) return;
    this.applyStreaks(m);
    if (m.options.defines.includes(WET_MIRROR_LITE)) applyWetPanes(m, this.shown);
  }

  private applyTint(m: ShaderMaterial): void {
    m.setColor3("wetTint", hex(this.tint));
    m.setFloat("wetness", this.wet);
  }

  private applyStreaks(m: ShaderMaterial): void {
    const { pos, col } = this.streaks;
    // Uniform arrays must be fully sized.
    const fill = (a: number[]) => [...a, ...new Array<number>(MAX_LAMP_STREAKS * 4 - a.length).fill(0)];
    m.setArray4("streakLamp", fill(pos));
    m.setArray4("streakColor", fill(col));
    m.setFloat("streakCount", this.mirroring ? pos.length / 4 : 0);
  }
}
