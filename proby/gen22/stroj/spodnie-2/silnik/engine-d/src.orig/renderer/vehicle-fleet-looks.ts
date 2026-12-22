import type { VehicleModel } from "@seki/core";
import type { ShaderMaterial } from "../babylon";
import type { CityKit } from "./city-kit";
import type { CloseUpFiles } from "./vehicle-closeup-files";
import { CLOSE_UP_IDLE } from "./vehicle-closeup-pools";
import { type VehicleTemplate, type VehicleTemplates, closeUpTemplate } from "./vehicle-models";
import { VEHICLE_VARIANTS } from "./vehicle-variants";

/** How much nearer another look must come than the one worn before its close-ups take the places (m). */
export const LOOK_MARGIN = 2;

/**
 * The look whose close-ups a fleet wears: of `ready` (each look at hand, at its nearest vehicle's distance)
 * the nearest's, but the one worn now (`shown`) while the nearest's is not nearer by `margin` or more:
 * hysteresis (as a thermostat's), so cars of two looks at about the same distance do not swap the whole
 * pool every frame (the verifier of PR #1347). Only between looks both at hand the frame `before`: a nearer
 * look whose file has just come in takes the places at once, so what a place wears does not hang on the
 * order the files came in (as at a start with them all in). Null with none at hand.
 */
export const chooseLook = (
  ready: ReadonlyMap<string, number>,
  shown: string | null,
  margin: number,
  before: ReadonlySet<string>,
): string | null => {
  let best: string | null = null;
  let bestAt = Infinity;
  for (const [look, d] of ready) {
    if (d < bestAt) [best, bestAt] = [look, d];
  }
  const kept = shown === null ? undefined : ready.get(shown);
  return kept !== undefined && best !== null && before.has(best) && kept < bestAt + margin ? shown : best;
};

/** A fleet's vehicle as its looks see it: its body and its look's templates (`Fleet`'s pair). */
export interface LookedVehicle {
  readonly view: { readonly model: VehicleModel };
  readonly pair: (VehicleTemplates & { readonly look: string; readonly paint: number }) | null;
}

/**
 * A fleet's close-ups out of the looks' own files (ADR-0058, 4.12), split from `Fleet` (ADR-0031):
 * the file each look asked for and when, the close-up templates built from it by body, look and
 * paint, and the skin material they wear. A file is let go `CLOSE_UP_IDLE` s after its look's last ask
 * once no close-up of it is worn (Lazy Load with a user count, `vehicle-closeup-files.ts`).
 */
export class FleetLooks {
  /** Close-ups out of their own files, by body, look and paint, built once the file is in. */
  private readonly highs = new Map<string, VehicleTemplate | null>();
  /** The close-up file each look asked for, and when it was last asked (s of this fleet's clock). */
  private readonly fileOf = new Map<string, { readonly name: string; asked: number }>();
  private clock = 0;

  constructor(
    private readonly files: CloseUpFiles | null,
    /** Who holds the files (the fleet): the files count their users. */
    private readonly owner: object,
  ) {}

  /** Whether a vehicle has a close-up, at hand or in a file of its own. */
  hasCloseUp(m: LookedVehicle): boolean {
    return Boolean(m.pair?.high || (m.pair?.closeUp && this.files));
  }

  /** A vehicle's close-up: its look's at hand, or out of the look's own file once that is in (the first ask loads it); null with none yet. */
  highOf(kit: CityKit, m: LookedVehicle): VehicleTemplate | null {
    const pair = m.pair;
    if (!pair) return null;
    if (pair.high) return pair.high;
    if (!pair.closeUp || !this.files) return null;
    const file = this.files.get(pair.closeUp, this.owner);
    this.fileOf.set(pair.look, { name: pair.closeUp, asked: this.clock });
    if (!file) return null;
    const key = `${m.view.model}:${pair.look}:${pair.paint}`;
    // Its look's livery's paint (Tessen's navy, ADR-0116) over the seed's.
    const livery = VEHICLE_VARIANTS[m.view.model].find((v) => v.key === pair.look)?.livery;
    if (!this.highs.has(key)) this.highs.set(key, closeUpTemplate(kit.data, file, pair.closeUp, m.view.model, pair.paint, livery));
    return this.highs.get(key) ?? null;
  }

  /** The material of a look's close-ups: its skin (from the props or the look's own file), else the kit's palette. */
  materialOf(kit: CityKit, look: string, high: VehicleTemplate): ShaderMaterial {
    const name = this.fileOf.get(look)?.name;
    const file = name ? this.files?.get(name, this.owner) : null;
    return (high.skin ? kit.skinMaterial(high.skin, file ?? null) : null) ?? kit.material;
  }

  /** `dt` s on: the files of looks asked for no longer and worn by none of `worn` are let go. */
  tick(dt: number, worn: readonly string[]): void {
    this.clock += dt;
    for (const [look, f] of [...this.fileOf]) if (this.clock - f.asked >= CLOSE_UP_IDLE && !worn.includes(look)) this.letGo(look);
  }

  /** Every look's file let go (the props changed: the close-ups are new templates). */
  clear(): void {
    for (const look of [...this.fileOf.keys()]) this.letGo(look);
  }

  /** A look no longer worn near: its own file goes too, as far as this fleet goes, and the close-ups built from it. */
  private letGo(look: string): void {
    const f = this.fileOf.get(look);
    if (!f) return;
    this.fileOf.delete(look);
    for (const k of [...this.highs.keys()]) if (k.split(":")[1] === look) this.highs.delete(k);
    this.files?.release(f.name, this.owner);
  }
}
