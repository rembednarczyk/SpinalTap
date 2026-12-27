import type { ViewDescriptor } from "@seki/core";
import type { CityKit } from "./city-kit";
import type { KitModel } from "./city-kit-data";
import { type VehicleTemplates, paintOf, vehicleTemplates } from "./vehicle-models";
import { pickVariant } from "./vehicle-variants";

export type VehicleDescriptor = Extract<ViewDescriptor, { kind: "vehicle" }>;

/** A vehicle's geometry and its look: the variant's key (its close-up's pool) and its paint. */
export interface Pair extends VehicleTemplates {
  readonly look: string;
  readonly paint: number;
}

interface Made {
  readonly pair: Pair | null;
  readonly model: VehicleDescriptor["model"];
  /** The props' models it is made of (`modelsOf`). */
  readonly from: readonly (KitModel | undefined)[];
}

/** The versions of a look in the props files, by the ends of their names: all that `vehicleTemplates` reads there. */
const VERSIONS = ["", "-lite", "-far", "-hi"] as const;

const modelsOf = (kit: CityKit, look: string): (KitModel | undefined)[] => (look === "" ? [] : VERSIONS.map((v) => kit.loadedProps?.data.models.get(`${look}${v}`)));

const variantOf = (kit: CityKit, model: VehicleDescriptor["model"], tint: number) =>
  pickVariant(model, tint, (k) => kit.data.models.has(k) || (kit.loadedProps?.data.models.has(k) ?? false));

/**
 * The street's vehicles' geometry by body, look and paint, one for its driving and its parked cars, made when first asked
 * for. Props files that come later leave alone what is made of none of their models (G-2139): the files are all on one
 * palette (`mergeCityProps`), so a look is the same as long as its models are.
 */
export class FleetTemplates {
  private readonly made = new Map<string, Made>();
  private kit: CityKit | null = null;
  private props: CityKit["loadedProps"] = null;

  /** `lite`: the Low quality's versions. */
  constructor(private readonly lite: boolean) {}

  /** The same object as long as the vehicle looks the same; null for a car the kit lacks. */
  of(kit: CityKit, view: VehicleDescriptor): Pair | null {
    if (kit !== this.kit) this.made.clear();
    else if (kit.loadedProps !== this.props) this.sift(kit);
    this.kit = kit;
    this.props = kit.loadedProps;
    const variant = variantOf(kit, view.model, view.tint);
    const paint = variant?.paint ?? paintOf(view.model, view.tint);
    const look = variant?.key ?? "";
    const key = `${view.model}:${look}:${paint}`;
    let made = this.made.get(key);
    if (!made) {
      const t = vehicleTemplates(kit.data, view.model, paint, { props: kit.loadedProps, variant, lite: this.lite });
      made = { pair: t ? { ...t, look, paint } : null, model: view.model, from: modelsOf(kit, look) };
      this.made.set(key, made);
    }
    return made.pair;
  }

  /** Drops what was made of other models than the props have now, and the kit's cars whose body has a look by now. */
  private sift(kit: CityKit): void {
    for (const [key, { model, from }] of this.made) {
      const look = key.split(":")[1] ?? "";
      const now = modelsOf(kit, look);
      if (look === "" ? variantOf(kit, model, 0) !== null : now.some((m, i) => m !== from[i])) this.made.delete(key);
    }
  }
}
