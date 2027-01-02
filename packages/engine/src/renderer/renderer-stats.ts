import type { ActivityId, EntityId } from "@seki/core";
import type { DistrictId } from "@seki/sim";
import type { CharacterActivities } from "./character-activities";
import type { Dressed } from "./character-models";
import type { CharacterViews } from "./character-views";
import type { CityKitLoader } from "./city-kit-loader";
import type { CrowdViews } from "./crowd-views";
import type { DroneViews } from "./drones/drone-views";
import type { MoonShadow } from "../npr/moon-shadow";
import type { MapCitySlot } from "./map-city-slot";
import type { MapCityStats } from "./mapcity/map-city";
import type { MetroRide } from "./metro-ride";
import type { PropViews } from "./prop-views";
import type { ScreenFx } from "./screen-fx";
import type { VehicleViews } from "./vehicle-views";
import type { WetAsphalt } from "./wet-asphalt";

export interface RendererStatsDeps {
  readonly characters: CharacterViews;
  readonly activities: CharacterActivities;
  readonly props: PropViews;
  readonly crowd: CrowdViews;
  readonly vehicles: VehicleViews;
  readonly drones: DroneViews;
  readonly cityKit: CityKitLoader;
  readonly map: MapCitySlot;
  readonly metro: MetroRide;
  readonly fx: ScreenFx;
  readonly wet: WetAsphalt | null;
  readonly shadow: MoonShadow;
}

/**
 * What the renderer holds and draws, read by the debug API and the tests (ADR-0046): a part
 * behind the `BabylonRenderer` facade that only reads the other parts.
 */
export class RendererStats {
  constructor(private readonly deps: RendererStatsDeps) {}

  /** Views of every kind on screen. */
  get entityCount(): number {
    const { characters, props, crowd, vehicles, map } = this.deps;
    return characters.size + props.size + crowd.size + vehicles.size + (map.current?.size ?? 0);
  }

  /** Characters dressed in an imported model. */
  get dressedCount(): number {
    return this.deps.characters.modelCounts.dressed;
  }

  /** Character models still loading. */
  get modelsLoading(): number {
    return this.deps.characters.modelCounts.loading;
  }

  /** Garments still loading for models that stand dressed already (ADR-0144: the arena's pictures wait for them). */
  get garmentsLoading(): number {
    return this.deps.characters.models.garmentsLoading;
  }

  /** The imported model a character wears, for the character sheets (`character-inspect.ts`, ADR-0132); null without one. */
  wornBy(id: EntityId): Dressed | null {
    const rig = this.deps.characters.rigOf(id);
    return (rig && this.deps.characters.models.of(rig)) ?? null;
  }

  /** Activity a character plays now. */
  activityOf(id: EntityId): ActivityId | null {
    return this.deps.activities.activityOf(id);
  }

  /** Residents in the world and how many of them were drawn last frame. */
  get crowdStats(): { readonly residents: number; readonly drawn: number } {
    return { residents: this.deps.crowd.size, drawn: this.deps.crowd.drawn };
  }

  /** The street's vehicles: driving, drawn near and far, parked, and their meshes. */
  get vehicleStats(): VehicleViews["stats"] {
    return this.deps.vehicles.stats;
  }

  /** The drones over the street canyons (ADR-0058 stage 7): lanes, drones, drawn near and far, and their mesh. */
  get droneStats(): DroneViews["stats"] {
    return this.deps.drones.stats;
  }

  /** Kit meshes built for skinned blocks. */
  get cityMeshes(): number {
    return this.deps.cityKit.meshCount;
  }

  /** What the map city holds and draws; null before the first map view. */
  get mapStats(): MapCityStats | null {
    return this.deps.map.current?.stats ?? null;
  }

  /**
   * Every cell near the camera is drawn in detail, the wet probe has caught up (G-114) and the moon
   * shadow keeps its statics, drawn (#553: a frame before that draws them with the rest, 13 calls
   * more on Krakowskie); tests wait for it before a sample. A frame that rendered the probe is not yet one: the scenery
   * comes two pieces a frame (`ScenerySync`), each lands built, and the probe renders after every one till the last.
   */
  get citySettled(): boolean {
    const { map, wet, metro, shadow } = this.deps;
    return (map.current?.waiting ?? 0) === 0 && (metro.active || !(wet?.pending || wet?.rendered)) && shadow.settled;
  }

  /** Renders of the wet-asphalt probe so far, null without one. */
  get wetProbeRenders(): number | null {
    return this.deps.wet?.renderCount ?? null;
  }

  /** District whose colours are on screen. */
  get paletteDistrict(): DistrictId | null {
    return this.deps.fx.paletteDistrict;
  }

  /** True while the metro car is on screen. */
  get metroRiding(): boolean {
    return this.deps.metro.active;
  }
}
