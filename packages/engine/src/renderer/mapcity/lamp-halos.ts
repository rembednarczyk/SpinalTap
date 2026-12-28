import type { StreetPropKind } from "@seki/core";
import { type Mesh, type Scene, Vector3 } from "../../babylon";
import type { RenderQuality } from "../../npr/quality";
import type { ToonMaterials } from "../../npr/toon-material";
import { type HaloPart, HaloParts, haloMesh } from "./halo-parts";
import { LampStreakFeed, type StreakLamp } from "./lamp-streak-feed";
import { lampSources } from "./neon-sources";
import { WetPaneFeed } from "./wet-pane-feed";
import type { PoolGround } from "./lamp-pool";
import { planHalos, poolLights } from "./prop-batch";
import { type PropBlock, sortedPieces } from "./prop-block";
import { PropHaloMaterial } from "./prop-halo";
import type { PropLight } from "./prop-lamps";
import { propModel } from "./prop-models";
import type { PropPoles } from "./prop-poles";
import { glowingLamps, planSceneHalo } from "./scene-lamp-halos";
import { poleLights } from "./utility-poles";

/** The kinds that light the street at night and get halos. */
const LIT = (kind: StreetPropKind): boolean => kind.startsWith("lamp-") || kind === "floodlight";

/**
 * The halos of every lamp of the city (ADR-0047) and of the scenes' lights (`glowingLamps`) in one additive mesh, outside the G-buffer,
 * shadow and glow: built from the blocks, shown at night, faded by day and into the fog.
 */
export class LampHalos {
  private readonly halo: PropHaloMaterial;
  private haloMesh: Mesh | null = null;
  private night = 1;
  private fog = -1;
  /** Their streaks on the wet street, drawn by the ground (ADR-0084). */
  private readonly streaks: LampStreakFeed;
  /** The lit panes a phone's wet street mirrors (ADR-0143 P1c); null where a pass does. */
  private readonly panes: WetPaneFeed | null;
  /** Each lamp's halos, its pool on the ground (G-2101), from one build to the next. */
  private readonly parts: HaloParts;
  /** The lights of the utility poles the lamps were made with: other ones when the props file comes. */
  private poleLit: readonly PropLight[] = [];
  private pole: PropPoles["pole"] = null;

  constructor(
    private readonly scene: Scene,
    private readonly materials: ToonMaterials,
    quality: RenderQuality,
    /** The drawn ground; without it every pool is level. */
    ground: PoolGround = () => null,
  ) {
    this.halo = new PropHaloMaterial(scene, materials.cityLook.neons);
    this.parts = new HaloParts(ground);
    this.streaks = new LampStreakFeed(materials.wet, quality);
    this.panes = materials.cityLook.wet && materials.mirrorsItself ? new WetPaneFeed(materials.wet) : null;
  }

  /** The halo mesh, or null while no lamp stands. */
  get mesh(): Mesh | null {
    return this.haloMesh;
  }

  /** The scene's fog density now: the halos fade into it when it changes. */
  setFog(fogDensity: number): void {
    if (fogDensity === this.fog) return;
    this.fog = fogDensity;
    this.halo.setLook(1 - this.night, this.fog);
  }

  /** Shows the halos at night only; the streaks of the lamps near the eye. */
  show(eye: { x: number; z: number }): void {
    this.haloMesh?.setEnabled(this.night > 0.02);
    const cam = this.scene.activeCamera;
    const f = cam ? cam.getDirection(Vector3.Forward()) : null;
    this.streaks.aim(eye, f ? { x: f.x, z: f.z } : null);
    this.panes?.aim(eye, f ? { x: f.x, z: f.z } : null);
  }

  /** Day 0 .. 1, clamped (ADR-0017): the halos go out by day. */
  setDaylight(day: number): void {
    this.night = 1 - day;
    this.halo.setLook(day, Math.max(this.fog, 0));
    this.streaks.setNight(this.night);
  }

  /**
   * Puts the mesh together again for the lamps of the blocks, in the order of their keys, then the scenes' lights in them.
   * Only the lamps that came are planned.
   */
  build(blocks: ReadonlyMap<string, PropBlock>, poles: PropPoles): void {
    this.haloMesh?.dispose(false, false);
    this.haloMesh = null;
    if (poles.pole !== this.pole) {
      this.pole = poles.pole;
      this.poleLit = this.pole ? poleLights(this.pole) : [];
      this.parts.forget();
    }
    const parts: HaloPart[] = [];
    const lamps: StreakLamp[] = [];
    for (const key of [...blocks.keys()].sort()) {
      for (const p of sortedPieces(blocks.get(key)!)) {
        if (!LIT(p.prop)) continue;
        const lights = poles.isPole(p) ? this.poleLit : propModel(p.prop, p.shape).lights;
        parts.push(this.parts.of(p, (sink, sheetOf) => planHalos(sink, p, lights, sheetOf)));
        for (const l of poolLights(p, lights)) lamps.push({ ...l, seed: lamps.length % 97 });
      }
    }
    for (const l of glowingLamps((key) => (blocks.get(key)?.pieces.size ?? 0) > 0)) parts.push(this.parts.of(l, (sink, sheetOf) => planSceneHalo(sink, l, sheetOf)));
    this.streaks.setLamps(lamps);
    this.materials.neon.field?.give("lamps", lampSources(lamps));
    this.haloMesh = haloMesh(this.scene, "props-halo", parts);
    if (!this.haloMesh) return;
    this.haloMesh.material = this.halo.material;
    this.haloMesh.setEnabled(false);
  }
}
