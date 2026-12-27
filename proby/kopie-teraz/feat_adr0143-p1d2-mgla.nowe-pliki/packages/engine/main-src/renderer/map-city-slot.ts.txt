import type { EntityId, Vec3 } from "@seki/core";
import type { Scene, Vector3 } from "../babylon";
import type { MoonShadow } from "../npr/moon-shadow";
import type { RenderQuality } from "../npr/quality";
import type { ToonMaterials } from "../npr/toon-material";
import type { CityProps } from "./city-props";
import { groundLift } from "./ground-lift";
import { MapCity, type MapView } from "./mapcity/map-city";
import { HeldScenery } from "./scenery-held";
import { sightBlocked } from "./mapcity/sight";
import { SiteTexts } from "./mapcity/construction/site-signs";
import { FaraHoloState } from "./mapcity/fara-holo-signs";

export interface MapCitySlotDeps {
  readonly scene: Scene;
  readonly materials: ToonMaterials;
  readonly shadow: MoonShadow;
  readonly quality: RenderQuality;
  /** The facade props of the city kit once they loaded, null before (ADR-0058). */
  readonly props: () => CityProps | null;
}

/**
 * The map city's place behind the `BabylonRenderer` facade (ADR-0044): made on first use, so
 * scenes without map data stay exactly as they were, and handed the light and the calm mode
 * it missed. Answers the queries other parts ask of the map's surfaces.
 */
export class MapCitySlot {
  private city: MapCity | null = null;
  private daylight = 0;
  private reduceFlashes = false;
  /** The building sites' board texts the app hands over (ADR-0087 stage 2), kept for a city made later. */
  readonly siteTexts = new SiteTexts();
  /** The fara's hologram on or off (ADR-0108), kept for a city made later. */
  readonly faraHolo = new FaraHoloState();
  /** The chunks of the game's scenery whose views the map city holds (ADR-0115 C1): what the drones' lanes are planned from. */
  readonly held = new HeldScenery();
  /** What each view of the map city came with, for a clear's views coming back (`park`). */
  private readonly views = new Map<EntityId, { readonly view: MapView; readonly at: Vec3 }>();
  /** The views a clear let go of, built still till the next frame (`park`). */
  private parked = new Map<EntityId, { readonly view: MapView; readonly at: Vec3 }>();
  /** A clear kept the city as built: the camera that next follows the game has it forget the rest (`cameraFree`). */
  private stale = false;

  constructor(private readonly deps: MapCitySlotDeps) {}

  /** The map city, null before the first map view. */
  get current(): MapCity | null {
    return this.city;
  }

  /** The map city, made now if it was not yet. */
  get(): MapCity {
    if (!this.city) {
      const { scene, materials, shadow, quality } = this.deps;
      this.city = new MapCity({ scene, materials, shadow, quality, siteTexts: this.siteTexts, faraHolo: this.faraHolo });
      this.city.setDaylight(this.daylight);
      this.city.setReduceFlashes(this.reduceFlashes);
      const props = this.deps.props();
      if (props) this.city.setProps(props);
    }
    return this.city;
  }

  /** A map view comes in (made with the city if it is the first), its chunk held. */
  spawn(id: EntityId, view: MapView, at: Vec3): void {
    this.get().spawn(id, view, at);
    this.held.spawn(id);
    this.views.set(id, { view, at });
  }

  /**
   * A clear (new game, load) lets go of the map's views, but they stay built till the next frame (G-1121): the game
   * after it brings most of them back at once, the same views of the same scenery, and each of those keeps its cells
   * instead of building them anew (the ground of the start's cells, some 7 s of the loading screen's first frame
   * under SwiftShader, after the title had built them). Those that do not come back go with the frame (`dropParked`).
   * Their chunks are let go of at once, as on a clear before: only the views that come back are held again. The street
   * furniture's detail goes at once too, as the clear let it go before: kept, it held every block the title and the game
   * before ever came near, and the frames of the game after it grew slower (some 4 to 7 million vertices more, #1853).
   */
  park(): void {
    this.stale = this.city !== null;
    this.city?.furniture.current?.forgetNear();
    for (const id of this.ids()) {
      const was = this.views.get(id);
      if (was) this.parked.set(id, was);
      if (was && this.city?.has(id)) this.held.despawn(id);
      else this.despawn(id);
    }
  }

  /** The view that a clear let go of comes back as it was: it stays as built; false for any other (`park`). */
  revive(id: EntityId, view: MapView, at: Vec3): boolean {
    const was = this.parked.get(id);
    if (!was) return false;
    this.parked.delete(id);
    if (was.view === view && was.at.x === at.x && was.at.y === at.y && was.at.z === at.z) {
      this.held.spawn(id);
      return true;
    }
    this.despawn(id);
    return false;
  }

  /**
   * The camera follows the game, no fixed one (the title's) over it (G-1599): after a clear (`park`) the city forgets
   * the detail the earlier camera had it build and this one does not want (`MapCity.forgetDetail`), as a city built from
   * scratch round it would not have it: the title's near meshes of the cells and blocks behind it, its detail tiles.
   */
  cameraFree(): void {
    if (!this.stale || !this.city) return;
    this.stale = false;
    this.city.forgetDetail = true;
  }

  /** The views a clear let go of that did not come back go now (`park`). */
  dropParked(): void {
    if (this.parked.size === 0) return;
    const gone = [...this.parked.keys()];
    this.parked.clear();
    for (const id of gone) this.despawn(id);
  }

  /** The views of the map city and those held it drew nothing for: what a clear lets go of. */
  ids(): EntityId[] {
    return [...new Set([...(this.city?.ids() ?? []), ...this.held.ids()])];
  }

  /**
   * A view goes out of the map city; false when it is not the city's. One the city drew nothing for (an outline of
   * fewer than three points, a marking of fewer than two) is held all the same and goes too (ADR-0115 B3c8d): else its
   * chunk stays held past the rings and the drones' planner reads it after its tile left.
   */
  despawn(id: EntityId): boolean {
    this.views.delete(id);
    this.parked.delete(id);
    const held = this.held.despawn(id);
    if (!this.city?.has(id)) return held;
    this.city.despawn(id);
    return true;
  }

  /** Feet lift on the map's surfaces (ADR-0045), or on the old street's sidewalks without map data. */
  readonly liftAt = (x: number, y: number, z: number): number => (this.city ? this.city.surfaceLift(x, y, z) : groundLift(x, y, z));

  /** Line of sight through the map city: its buildings and its terrain hide what is behind. */
  readonly sight = (from: Vector3, to: Vector3): boolean => {
    const city = this.city;
    return city !== null && sightBlocked((x, y, z) => city.roofOver(x, y, z) || y < (city.heightAt(x, z) ?? -Infinity) - 0.3, from, to);
  };

  /** Terrain height of the map city at (x, z), null outside its terrain (preview camera, tests). */
  heightAt(x: number, z: number): number | null {
    return this.city?.heightAt(x, z) ?? null;
  }

  /** Night 0 .. day 1 (ADR-0017), kept for a city made later. */
  setDaylight(daylight: number): void {
    this.daylight = daylight;
    this.city?.setDaylight(daylight);
  }

  /** Accessibility (ADR-0028), kept for a city made later. */
  setReduceFlashes(on: boolean): void {
    this.reduceFlashes = on;
    this.city?.setReduceFlashes(on);
  }
}
