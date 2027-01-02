import { Matrix } from "../babylon";
import { FootfallCount } from "./footfalls";
import type { ActivityId, ActivityOptions, AppearanceDescriptor, CameraMode, DespawnReason, EffectDescriptor, EntityId, LightningStrike, PrepareStage, RenderPort, Transform, Vec3, ViewDescriptor, Weather } from "@seki/core";
import { rainShare } from "@seki/core";
import type { ChunkDef } from "@seki/sim";
import { WORLD_CHUNKS } from "@seki/sim";
import { type CameraOccluder, CameraRig } from "../camera/camera-rig";
import { fadeFigure } from "../npr/body-dither";
import type { Grading } from "../npr/grading";
import type { GraphicsEffects } from "../npr/graphics-effects";
import type { LineArt } from "../npr/line-art";
import { buildScenePasses } from "../npr/scene-passes";
import { SpeedLines } from "../npr/speed-lines";
import { NIGHT_RIG } from "../npr/lighting";
import { MoonShadow } from "../npr/moon-shadow";
import { type QualityTier, WET_PRESETS, qualityTier } from "../npr/quality";
import { type CityLook, ToonMaterials } from "../npr/toon-material";
import { Atmosphere } from "./atmosphere";
import { syncWake } from "./clips/wake-clip";
import type { CoverPreview } from "./clips/cover-preview";
import { isSeated } from "./activity-poses";
import { CharacterActivities } from "./character-activities";
import { CkStageView } from "./ck-stage/ck-stage-view";
import { type CharacterDescriptor, CharacterViews, isFallenWeapon } from "./character-views";
import { CityKitLoader } from "./city-kit-loader";
import { CrowdViews } from "./crowd-views";
import { DroneViews } from "./drones/drone-views";
import { siteDroneLanes } from "./mapcity/construction/site-drones";
import { LanePlanner } from "./drones/lane-planner";
import { CapsuleRoomView } from "./rooms/capsule-room-view";
import { RoomsInterior } from "./rooms/room-interior";
import { AlchemiaView } from "./alchemia/alchemia-view";
import { W3View, W3_KEEP } from "./tessen-w3/w3-view";
import { builtRoofOver } from "./built-roofs";
import { WorldDressing } from "./dressing";
import { FarCity } from "./far-city";
import { heldTable } from "./held-table";
import { MapCitySlot } from "./map-city-slot";
import type { SiteTexts } from "./mapcity/construction/site-signs";
import { isMapView } from "./mapcity/map-city";
import { frameFocus } from "./frame-focus";
import { MetroRide, type MetroRideView, rideCastOf } from "./metro-ride";
import { type VehicleViews, streetVehicles } from "./vehicle-views";
import { rungsNear } from "./ladder-hands";
import { PropViews } from "./prop-views";
import { RendererStats } from "./renderer-stats";
import { ScreenFx } from "./screen-fx";
import { Signage } from "./signage";
import { RendererLoading } from "./renderer-loading";
import { warmUpMaterials } from "./start-prep";
import { PlatformViews } from "./metro/platform-view";
import { WetAsphalt } from "./wet-asphalt";
import { wallProbe } from "./wall-probe";
import type { Stage } from "./stage";

export type { GameplayFxEvent } from "./screen-fx";
export type { MetroRideView } from "./metro-ride";

export interface RendererOptions {
  /** The followed figure goes in and out of cover on a loop (ADR-0129 stage 1: `?cover=low|high`, nothing in the game sets it yet). */
  readonly coverPreview?: CoverPreview;
  /** False: the heroine moves as before every bone of her clips showed (`?ruch=dawny`, for a while; G-2252). */
  readonly fullMotion?: boolean;
  /** False: no clothes give way under an arm, to measure what that costs (`?ubranie=sztywne`, for a while; G-2110). */
  readonly clothGives?: boolean;
  /**
   * URL of the city kit (ADR-0022). Skinned blocks are drawn from it once it loads; until
   * then, and without it, they are plain boxes.
   */
  readonly cityKit?: string | null;
  /**
   * URL of the facade props (ADR-0058), or the URLs of several props files merged (the street
   * furniture, ADR-0063), loaded after the kit and baked into its cells and the map city's;
   * without them the procedural decor stays.
   */
  readonly cityProps?: string | readonly string[] | null;
  /** The folder (`city/vehicles/`, 4.12) of the looks' close-ups `<look>-hi.glb`, loaded when a car of the look comes near. */
  readonly vehicleCloseUps?: string | null;
  /**
   * The game's chunk table for the dressing, the far city and the street signage (default
   * `WORLD_CHUNKS`); the map preview passes none, so only the city from map data is drawn.
   */
  readonly world?: readonly ChunkDef[];
  /** Multiplies the fog density (1 in the game; the map preview sees further, ADR-0044). */
  readonly fogScale?: number;
  /**
   * Draws the far city of the old map (stand-ins, tower rings, megabuildings on the horizon).
   * Off in Lublin (ADR-0045): the map's own city is drawn to the horizon.
   */
  readonly farCity?: boolean;
  /**
   * URL of the folder of the detail textures (ADR-0092), ending in `/`: the grain of the city's
   * plaster, brick, asphalt and roofs. Without it the surfaces keep their palette and patterns alone.
   */
  readonly detailTextures?: string | null;
  /** How far the crowd is drawn (m), else by the quality; 0 while the crowd trial draws its own (T0, `?tlum=proba`). */
  readonly crowdDistance?: number;
  /** The trial look of the city (ADR-0143, `?look=`); without it today's. */
  readonly look?: CityLook;
  /** False: the characters in the shading from before the sheet's (ADR-0142, `?shading=dawne`); the default is the materials'. */
  readonly sheetShading?: boolean;
}

/** The effects over the whole frame the game sets (ADR-0030): hits, quickhacks, heat, the scanner; the fog for the map preview. */
export type ScreenEffects = Pick<ScreenFx, "gameplayFx" | "setScanning" | "setScanFocus" | "setFogScale">;

/** How far the crowd is drawn per quality (m): phones see the nearest residents only. */
const CROWD_DRAW_DISTANCE = { high: 90, medium: 70, low: 40 } as const;

const isCharacter = (view: ViewDescriptor): view is CharacterDescriptor => view.kind === "heroine" || view.kind === "npc" || view.kind === "enemy";

/**
 * RenderPort over Babylon.js (ADR-0031): a facade that owns the camera and the frame, and hands
 * characters to `CharacterViews`, props to `PropViews`, effects and the look to `ScreenFx`, the
 * city kit to `CityKitLoader`, the map city to `MapCitySlot`, the wet asphalt to `WetAsphalt`,
 * the start of a game to `RendererLoading` and the debug counters to `RendererStats`.
 */
/** The looks' close-up files in the folder `at` (4.12): `<look>-hi.glb` by name. */
const closeUpsIn = (at: string | null | undefined) => (at ? { url: (name: string) => new URL(`${name}.glb`, at).href } : null);

/**
 * What the quality allows the characters: model files in memory (ADR-0076 stage 4b) and the struck's
 * ragdolls running at once (ADR-0118 stage 2), which lie on the terrain as drawn, its paving included;
 * and the cover preview when asked for (ADR-0129 stage 1).
 */
const charactersOf = (tier: QualityTier, map: MapCitySlot, { coverPreview, clothGives = true, fullMotion }: Pick<RendererOptions, "coverPreview" | "clothGives" | "fullMotion">) => ({
  ...(coverPreview ? { coverPreview } : {}),
  ...(fullMotion === false ? { fullMotion } : {}),
  lite: tier.liteGear, modelFiles: tier.modelFiles, sheetReach: tier.sheetReach, dentReach: clothGives ? tier.dentReach : 0,
  ragdolls: {
    budget: tier.ragdolls,
    ground: (x: number, z: number): number | null => {
      const h = map.heightAt(x, z);
      return h === null ? null : h + map.liftAt(x, h, z);
    },
  },
});

export class BabylonRenderer implements RenderPort {
  readonly materials: ToonMaterials;
  readonly rig: CameraRig;
  readonly grading: Grading;
  readonly shadow: MoonShadow;
  readonly lineArt: LineArt | null;
  readonly atmosphere: Atmosphere;
  readonly speedLines: SpeedLines;
  /** Procedural dressing of every streamed-in chunk (ADR-0027). */
  readonly dressing: WorldDressing;
  /** Stand-ins, tower rings and megabuildings beyond the streets (ADR-0027). */
  readonly farCity: FarCity;
  /** Signs, holo-ads and their street reflections, one draw call (ADR-0030). */
  readonly signage: Signage;
  /** The chunks of the table in the far ring the map city holds, once they changed (ADR-0115 C2): the signage's and the stand-ins'. */
  private readonly farRing: () => readonly string[] | null;
  /**
   * The simulation's ray through every solid (street furniture too), set by the app: the walls a
   * lying body is laid clear of (G-458). The camera's occluder looks past the furniture.
   */
  wallRay: CameraOccluder | null = null;
  private readonly characters: CharacterViews;
  /** The followed figure's footfalls, taken once a frame for the footsteps' sound (user notes of 18.11). */
  readonly footfalls = new FootfallCount();
  /** What the characters do where they stand (ADR-0040). */
  private readonly activities: CharacterActivities;
  /** The game tells the carp over Neon Koi in it the hour (`moveWorld`). */
  readonly props: PropViews;
  /** The residents of the city, drawn in bulk (ADR-0041). */
  private readonly crowd: CrowdViews;
  /** The street's traffic and parked cars on the city kit (ADR-0050). */
  readonly vehicles: VehicleViews;
  /** The drones over the street canyons, one shared mesh (ADR-0058 stage 7). */
  private readonly drones: DroneViews;
  /** The capsule room on Jezuicka, one mesh near it (ADR-0063 stage 3). */
  private readonly capsule: CapsuleRoomView;
  /** Alchemia on Plac Ofiar Getta, its outside and, near it, its inside (ADR-0074 stage 1). */
  private readonly alchemia: AlchemiaView;
  /** The old town's rooms' and Tessen's office's interior mode, lit by their practicals (§13); the lamps reach the materials made in the constructor. */
  private readonly smallRooms = new RoomsInterior({ addLight: (k, l) => this.materials.addLight(k, l), removeLight: (k) => this.materials.removeLight(k) });
  /** Tessen's W-3 hall from the inside: its baked rooms, the moving line, its lamps and the interior mode (ADR-0082 stage 2b). */
  private readonly w3: W3View;
  /**
   * The square before Centrum Kultury (ADR-0111 stage 3a): its loungers, the projector and its film, the stage's light; the app
   * feeds what is on. Who sat down before the loungers came out (made as the eye comes near, out while the film is on)
   * drops its stool then.
   */
  readonly ckStage = new CkStageView(() => this.stage.scene, () => this.materials, () =>
    this.activities.seatOnScene((id) => {
      const p = this.characters.transformOf(id)?.position;
      return p !== undefined && this.ckStage.seatAt(p.x, p.z);
    }),
  );
  private readonly fx: ScreenFx;
  private readonly cityKit: CityKitLoader;
  /** The metro car between districts (ADR-0036). */
  private readonly metro: MetroRide;
  /** The metro's platforms under the streets (ADR-0071 stage 4), on only near. */
  private platforms: PlatformViews | null = null;
  /** Static reflection probe of the wet asphalt on medium and high quality (ADR-0036). */
  private readonly wet: WetAsphalt | null;
  /** Buildings, terrain and ground from map data (ADR-0044), created with the first of them. */
  readonly map: MapCitySlot;
  private cameraTarget: EntityId | null = null;
  private resetting = false;
  /** The model manifests and the loading screen's work that waits for them (ADR-0057). */
  readonly loading: RendererLoading;
  /** What the renderer holds and draws (debug and tests). */
  readonly stats: RendererStats;
  /** Gameplay effects over the whole frame (ADR-0030) and the fog scale. */
  readonly effects: ScreenEffects;
  /**
   * The building sites' board texts in the player's language (ADR-0087 stage 2), by catalog key:
   * the engine has no catalogs (ADR-0056), the app's sites' controller hands them over (`set`) at
   * the start and on every change of the language. Not on `RenderPort`: only the app uses it.
   */
  readonly siteTexts: SiteTexts;

  /** Builds the scene pieces in a fixed order: post-processes and meshes render in creation order. */
  constructor(
    private readonly stage: Stage,
    options: RendererOptions = {},
  ) {
    const { scene } = stage;
    const tier = qualityTier(stage.options.quality);
    this.materials = new ToonMaterials(scene, NIGHT_RIG, options.detailTextures ?? null, options.look, tier.lineArt, options.sheetShading);
    const high = tier.shadowMap > 1024;
    // Before any material: the wet presets compile with the probe in them.
    const fixed = () => [this.atmosphere.skyMesh, this.signage.mesh, ...this.farCity.meshes];
    this.wet = tier.wetProbe ? new WetAsphalt({ stage, size: tier.wetProbe, fixed }) : null;
    if (this.wet) this.materials.setEnvironment(this.wet.texture, WET_PRESETS);
    this.shadow = new MoonShadow(scene, NIGHT_RIG, 28, tier.shadowMap, this.materials.sheet);
    this.materials.setShadow({
      texture: this.shadow.texture,
      moving: this.shadow.movingTexture,
      matrix: this.shadow.update({ x: 0, y: 0, z: 0 }) ?? Matrix.Identity(),
      texelSize: this.shadow.texelSize,
      bias: high ? 0.0012 : 0.002,
      strength: 0.9,
    });
    this.map = new MapCitySlot({ scene, materials: this.materials, shadow: this.shadow, quality: stage.options.quality ?? "high", props: () => this.cityKit.props });
    this.siteTexts = this.map.siteTexts;
    this.rig = new CameraRig(scene, this.materials, (m) => this.props.isBlocker(m) || this.w3.isBlocker(m));
    this.rig.onBodyVisibility = (visible) => this.cameraTarget !== null && this.characters.setBodyVisible(this.cameraTarget, visible);
    // The player's figure as a halftone while it is in the way of the TPP view (G-275).
    this.rig.bodyFade.onChange = (amount) => {
      const figure = this.cameraTarget === null ? null : this.characters.rigOf(this.cameraTarget);
      if (figure) fadeFigure(figure.root, amount);
    };
    this.activities = new CharacterActivities(scene, this.materials, () => this.rig.camera.position);
    this.characters = new CharacterViews({
      footfalls: this.footfalls,
      scene,
      materials: this.materials,
      shadow: this.shadow,
      camera: this.rig,
      cameraTarget: () => this.cameraTarget,
      pose: (id, rig, speed, dt, retarget, clock) => this.activities.apply(id, rig, speed, dt, retarget, clock),
      lift: this.map.liftAt,
      rungs: (x, y, z) => rungsNear(this.props.ladderViews(), x, y, z),
      wall: wallProbe(scene, (m) => this.props.isBlocker(m), () => this.wallRay),
      ...charactersOf(tier, this.map, options),
    });
    const eye = this.rig.camera.position;
    this.crowd = new CrowdViews({ scene, materials: this.materials, eye: () => eye, drawDistance: options.crowdDistance ?? CROWD_DRAW_DISTANCE[stage.options.quality ?? "high"], lift: this.map.liftAt });
    // Before the grading pipeline, so the ink gets graded too.
    this.lineArt = buildScenePasses(scene, this.rig.camera, { materials: this.materials, quality: stage.options.quality, pixels: stage.options.pixels, glow: stage.glow, scan: () => this.fx.fx.uniforms.scan });
    this.speedLines = new SpeedLines(scene, this.rig.camera);
    this.atmosphere = new Atmosphere(scene, NIGHT_RIG, this.materials.cityLook.dusk, this.materials.cityLook.neons);
    const world = options.world ?? WORLD_CHUNKS;
    this.farCity = new FarCity(scene, NIGHT_RIG, options.farCity === false ? [] : world);
    if (options.farCity === false) for (const m of this.farCity.meshes) m.setEnabled(false);
    this.signage = new Signage(scene, world);
    this.farRing = heldTable(world, this.map.held, "far");
    // Without a kit the dressing goes in with the first chunk; with one, once it is known whether it loaded.
    this.dressing = new WorldDressing(scene, this.materials, options.cityKit ? "pending" : "bare", { built: (m) => this.shadow.addStaticCaster(m) }, world);
    this.cityKit = new CityKitLoader({
      stage,
      materials: this.materials,
      shadow: this.shadow,
      dressing: this.dressing,
      blocks: () => this.props.blockViews(),
      lite: stage.options.quality === "low",
      onProps: (props) => this.map.current?.setProps(props),
    });
    this.props = new PropViews({
      stage,
      materials: this.materials,
      shadow: this.shadow,
      atmosphere: this.atmosphere,
      dressing: this.dressing,
      cityKit: this.cityKit,
      groundAt: (x, z) => this.map.current?.heightAt(x, z) ?? null,
    });
    // Her car, chased by the camera, keeps its close-up (`streetVehicles`: the camera's target at the wheel).
    // Their headlights (ADR-0134): the dark of a roof over a car, one point light of the slots, the fog they fade into.
    this.vehicles = streetVehicles({ scene, kit: () => this.cityKit.kit, glow: stage.glow, eye: () => eye, quality: stage.options.quality ?? "high", closeUps: closeUpsIn(options.vehicleCloseUps), roofOver: (x, y, z) => this.roofOver(x, y, z), light: (key, l) => (l ? this.materials.addLight(key, l) : this.materials.removeLight(key)), fog: () => this.materials.currentRig.fogDensity, rig: () => this.materials.currentRig }, this);
    this.drones = new DroneViews({
      scene,
      kit: () => this.cityKit.kit, props: () => this.cityKit.props,
      // Lublin's lanes and the low patrols' (ADR-0058 stage 7b) over the chunks the map city holds (ADR-0115 C1).
      lanes: new LanePlanner({ held: this.map.held, facades: this.materials.cityLook.facades }),
      // And the building sites' delivery drones, gate to dig (ADR-0087 stage 2).
      siteLanes: siteDroneLanes,
      eye: () => eye,
      quality: stage.options.quality ?? "high",
      // The nearest patrol's searchlight among the materials' point lights.
      light: (key, l) => (l ? this.materials.addLight(key, l) : this.materials.removeLight(key)),
    });
    this.capsule = new CapsuleRoomView({
      scene,
      materials: this.materials,
      kit: () => this.cityKit.kit,
      props: () => this.cityKit.props,
      city: () => this.map.current !== null,
      eye: () => eye,
    });
    this.alchemia = new AlchemiaView({ scene, materials: this.materials, kit: () => this.cityKit.kit, city: () => this.map.current !== null, eye: () => eye, cars: () => this.vehicles.cars(), props: () => this.cityKit.props, quality: stage.options.quality ?? "high" });
    this.w3 = new W3View({ scene, materials: this.materials, kit: () => this.cityKit.kit, city: () => this.map.current !== null, eye: () => eye, still: stage.options.quality === "low", particles: stage.options.quality !== "low" });
    warmUpMaterials(scene, this.materials, this.signage);
    this.fx = new ScreenFx({
      stage,
      materials: this.materials,
      camera: this.rig,
      atmosphere: this.atmosphere,
      farCity: this.farCity,
      signage: this.signage,
      speedLines: this.speedLines,
      fogScale: options.fogScale ?? 1,
      roofOver: (x, y, z) => this.roofOver(x, y, z),
      actors: this.characters,
      cameraTarget: () => this.cameraTarget,
      scanTargets: (visit) => {
        this.characters.scanTargets(visit);
        this.props.scanTargets(visit);
      },
    });
    this.grading = this.fx.grading;
    this.effects = this.fx;
    this.metro = new MetroRide({ scene, materials: this.materials, shadow: this.shadow, camera: this.rig, cast: rideCastOf(this.characters, this.activities) });
    if (options.cityKit) this.cityKit.load(options.cityKit, options.cityProps ?? null);
    const { materials, shadow } = this;
    const gbuffer = this.lineArt?.geometryBuffer ?? null;
    this.loading = new RendererLoading({ stage, materials, shadow, characters: this.characters, gbuffer, cityKit: () => Promise.all([this.cityKit.enter(), this.materials.detail.ready]), props: () => this.cityKit.enter(), cityWaiting: () => this.map.current?.waitingInReach ?? 0 });
    const { characters, activities, props, crowd, vehicles, drones, cityKit, map, metro, fx, wet } = this;
    this.stats = new RendererStats({ characters, activities, props, crowd, vehicles, drones, cityKit, map, metro, fx, wet, shadow: this.shadow });
  }

  /** The start of a game behind the loading screen (ADR-0057); the moon shadow goes on `at` first. */
  prepare(at: Vec3, onProgress: (done: number, stage: PrepareStage) => void): Promise<void> {
    return this.loading.prepare(at, onProgress);
  }

  cancelPrepare(): void {
    this.loading.cancel();
  }

  /** Terrain height of the map city at (x, z), null outside its terrain (preview camera, tests). */
  mapHeightAt(x: number, z: number): number | null {
    return this.map.heightAt(x, z);
  }

  spawn(id: EntityId, view: ViewDescriptor, t: Transform): void {
    if (isMapView(view) && this.map.revive(id, view, t.position)) return;
    if (this.characters.has(id) || this.props.has(id) || this.crowd.has(id) || this.vehicles.has(id) || this.map.current?.has(id)) this.despawn(id);
    if (isMapView(view)) {
      this.map.spawn(id, view, t.position);
      if (view.kind === "terrain") this.props.settleGround();
    } else if (isCharacter(view) || isFallenWeapon(view)) this.characters.spawn(id, view, t);
    else if (view.kind === "crowd") this.crowd.spawn(id, view, t);
    else if (view.kind === "vehicle") this.vehicles.spawn(id, view, t);
    // Tessen's scout drones (ADR-0116 stage 7b) among the drones, in their model.
    else if (view.kind === "drone") this.drones.scout(id, t, true);
    else this.props.spawn(id, view, t);
  }

  updateTransform(id: EntityId, t: Transform): void {
    if (!this.props.move(id, t) && !this.characters.move(id, t) && !this.vehicles.move(id, t) && !this.drones.scout(id, t)) this.crowd.move(id, t);
  }

  despawn(id: EntityId, reason: DespawnReason = "removed"): void {
    // Enemies fall over before disappearing; a reset (load, new game) or a chunk streaming
    // out clears them at once.
    // Held things leave first: they may sit in the hand of a model that goes back to its pool.
    this.activities.forget(id);
    if (this.map.despawn(id) || this.drones.scout(id, null)) return;
    if (this.characters.has(id)) this.characters.despawn(id, !this.resetting && reason === "removed" && id !== this.cameraTarget);
    else if (this.crowd.has(id)) this.crowd.despawn(id);
    else if (this.vehicles.has(id)) this.vehicles.despawn(id);
    else this.props.despawn(id);
  }

  setCameraMode(mode: CameraMode): void {
    this.rig.setMode(mode);
  }

  attachCamera(id: EntityId): void {
    this.cameraTarget = id;
    this.characters.holdInView(id);
  }

  playEffect(effect: EffectDescriptor): void {
    // W-3's job on its line (ADR-0082 stage 3): the beacons in the alarm's colour, the screens, the wrecks.
    if (effect.kind === "alarm-light" || effect.kind === "line-screens" || effect.kind === "line-wrecks") {
      this.w3.setMission(effect);
      return;
    }
    if (effect.kind === "fara-holo") return this.map.faraHolo.set(effect.lit, effect.kagami, effect.vigil);
    this.fx.play(effect);
    if (effect.kind === "time-of-day") {
      this.map.setDaylight(effect.daylight);
      this.cityKit.setDaylight(effect.daylight);
      this.vehicles.setDaylight(effect.daylight);
      this.ckStage.setDaylight(effect.daylight);
      this.props.koi.setDaylight(effect.daylight);
      this.wet?.invalidate();
    }
  }

  /** Accessibility (ADR-0028): no aberration, glitch or flicker anywhere; slow fades only. */
  setReduceFlashes(on: boolean): void {
    this.fx.setReduceFlashes(on);
    this.metro.setCalm(on);
    this.map.setReduceFlashes(on);
  }

  /**
   * The player's graphics options (graphics options 14.11), at once, each when given: the switches
   * for the High effects (each one off takes its passes out of the post-process chain; a quality
   * without the effect ignores it) and the render resolution, 0.5..1 of the full one. One method
   * for both keeps the facade within ADR-0031's member limit.
   */
  setGraphicsOptions(options: { readonly effects?: GraphicsEffects; readonly resolution?: number }): void {
    if (options.effects) {
      this.lineArt?.setContactShade(options.effects.contactShade);
      this.fx.setBloom(options.effects.bloom);
    }
    if (options.resolution !== undefined) this.stage.setRenderResolution(options.resolution);
  }

  /** The sky over the city (ADR-0112): the rain in front of the camera falls as hard as it does there. */
  setWeather(weather: Weather, strike?: LightningStrike): void {
    if (strike) {
      this.atmosphere.strike(strike.strength);
      return;
    }
    this.fx.rainWeather.setLevel(rainShare(weather.rain));
    this.fx.skyHaze.set(weather);
    this.materials.wet.setWetness(weather.wetness);
    this.materials.wind.setRain(rainShare(weather.rain));
    this.atmosphere.setCloud(weather.cloud);
  }

  /**
   * A metro ride (ADR-0036; proposed as an optional `RenderPort` method): the inside of a car with
   * the city sliding past and a few riders, from `MetroDeparted` until null on `MetroArrived`.
   * The world keeps streaming behind it.
   */
  setMetroRide(ride: MetroRideView | null): void {
    this.metro.set(ride);
    this.fx.setIndoor(ride !== null);
  }

  /** The platforms' views, made with the map city: their letters go on its sign material. */
  private platformViews(): PlatformViews {
    const eye = this.rig.camera.position;
    return new PlatformViews({ scene: this.stage.scene, materials: this.materials, shadow: this.shadow, signs: () => this.map.current?.signMaterial ?? null, eye: () => eye });
  }

  /** The rain stops under the map's roofs and those built over it (`builtRoofOver`). */
  private roofOver(x: number, y: number, z: number): boolean {
    const city = this.map.current;
    return city !== null && (city.roofOver(x, y, z) || builtRoofOver(x, y, z));
  }

  /**
   * Per-frame presentation update: animation, camera, VFX, rain. Call before scene.render(). `figures` is the
   * characters', the crowd's and the cars' clock, the frame's by default; a test's snapshot gives them the
   * simulation's (ADR-0128 stage 2), so a frozen game holds their walks while the city and the light settle. `world` is
   * the clock of all else the game moves (the drones, the metro, the camera, the fight's effects): 0 in a pause (G-1941).
   */
  frame(dt: number, figures = dt, world = dt): void {
    this.fx.beginFrame(dt);
    this.map.dropParked();
    this.cityKit.flush();
    this.props.flush();
    // The signs and the stand-ins of the chunks in the far ring, as the scenery's views come and go (ADR-0115 C2).
    const ring = this.farRing();
    if (ring) {
      this.signage.show(ring);
      this.farCity.setRing(ring);
      this.wet?.invalidate();
    }
    if (this.dressing.flush()) {
      this.farCity.setResident(this.dressing.residentChunks());
      this.wet?.invalidate();
    }
    const city = this.map.current;
    // The cells come in a slice of the frame nearest the player first (ADR-0115 commit 5); behind the
    // loading screen those round the start at once (B1), behind the title those round its fixed camera (a fixed one
    // outside a metro ride, to its far plane: the Lublin preview's draws to 1500 m, G-1121); in a game stepped by hand
    // and in the reference frame all at once.
    const backdrop = this.metro.view ? null : (this.rig.reference?.position ?? null);
    const build = this.loading.cityBuild(this.stage.options.reference, frameFocus(this.cameraTargetTransform, this.metro.view, this.rig.camera.position).place, dt * 1000, backdrop, this.rig.camera.maxZ);
    if (city?.flush(build.slice, build.from, build.reach)) this.wet?.invalidate();
    this.metro.update(world);
    this.characters.update(figures, this.stage.options.reference, this.loading.pace === "play" ? build.slice / 2 : Infinity);
    this.crowd.update(figures, this.stage.options.reference);
    if (this.loading.pace !== "hold") this.vehicles.update(figures, this.stage.options.reference, this.loading.stepped);
    // The drones fly on the frames' clock; in a game stepped by hand (tests that `freeze` and `step`) they hold their time as
    // in the reference still, so the steps decide what is in view, not the seconds a frame takes under SwiftShader (ADR-0046).
    this.drones.update(world, this.stage.options.reference || this.loading.stepped, build.slice);
    this.capsule.update();
    this.alchemia.update(build.slice);
    this.alchemia.parking.update(world, this.stage.options.reference);
    this.alchemia.p2.update();
    // W-3's line and welds on the figures' clock: a frozen game holds them as it holds the walks (G-1499).
    this.w3.update(figures, this.stage.options.reference);
    if (!this.stage.options.reference) this.materials.pond.update(figures);
    // No wind in a still picture nor in a game stepped by hand: which way a leaf bends would hang on the frames drawn before.
    this.materials.wind.update(this.stage.options.reference || this.loading.stepped ? null : figures);
    // In the hall's rooms its own light replaces the sky's; the city outside its walls goes off in its update (ADR-0082 §3.8).
    this.smallRooms.update(this.rig.camera.position);
    const indoor = this.w3.interior ? "w3" : this.smallRooms.interior ? "room" : "alchemia";
    const closed = this.w3.interior || this.alchemia.rooms.interior || this.smallRooms.interior;
    this.fx.indoorFade.set(closed, indoor);
    this.ckStage.frame(this.rig.camera.position, figures, this.map.current !== null && !closed);
    if (this.map.current) (this.platforms ??= this.platformViews()).update();
    const target = this.cameraTargetTransform;
    const id = this.cameraTarget;
    syncWake(id === null ? null : this.activities.wakeOf(id), id === null ? null : this.characters.rigOf(id), this.rig, this.fx.fx);
    this.rig.update(target, world);
    this.metro.afterCamera();
    // Shadow and light slots follow what the camera looks at (the player, the metro car or the fixed
    // reference view): the shadow shrinks to what it shows, the slots go to the lights most important there.
    const { light: focus, place } = frameFocus(target, this.metro.view, this.rig.camera.position);
    if (!this.rig.reference) this.map.cameraFree();
    if (city) city.pace = this.loading.pace;
    city?.update(dt, this.rig.camera.position, this.stage.options.reference, this.w3.interior ? W3_KEEP : null, focus, place);
    if (city) this.props.updateGlow(this.rig.camera.position, this.map.sight);
    this.props.updateInteriors(this.rig.camera.position);
    const moved = this.shadow.update(focus, this.rig.camera);
    // The light slots cross-fade on the renderer's clock; the reference frame settles them (G-030).
    this.materials.setLightFocus(focus.x, focus.z, this.w3.lightScope ?? this.alchemia.rooms.lightScope ?? this.smallRooms.lightScope, this.stage.options.reference ? null : dt);
    if (moved) this.materials.setShadowMatrix(moved);
    this.fx.update(dt, world);
    // The probe never re-renders in the metro.
    if (!this.metro.active) this.wet?.update(dt, this.cityKit.meshCount, this.fx.paletteDistrict, this.rig.camera.position);
    this.loading.tick();
  }

  clear(): void {
    this.setMetroRide(null);
    this.fx.clear();
    this.resetting = true;
    for (const id of this.props.ids()) this.despawn(id);
    // The map's views stay built till the next frame: the game after the clear brings most back as they were (G-1121).
    this.map.park();
    this.activities.clear();
    this.characters.clear();
    this.crowd.clear();
    this.vehicles.clear();
    this.drones.clear();
    this.resetting = false;
  }

  /** What the character does where it stands (ADR-0040); null returns it to walking and idling. On a seat of the scene it brings no stool. */
  setActivity(id: EntityId, activity: ActivityId | null, options?: ActivityOptions): void {
    if (!this.characters.has(id)) return this.crowd.setActivity(id, activity);
    // A seat the engine draws itself: the loungers before Centrum Kultury (ADR-0111 stage 3a), no stool on them.
    const at = !options && activity !== null && isSeated(activity) ? this.characters.transformOf(id)?.position : undefined;
    this.activities.set(id, activity, at && this.ckStage.seatAt(at.x, at.z) ? { seat: "scene" } : options);
  }

  /** What a character wears and carries (ADR-0015): weapons in hand, holster and on the back, garment add-ons. */
  setAppearance(id: EntityId, appearance: AppearanceDescriptor): void {
    this.characters.setAppearance(id, appearance);
  }

  /** Interpolated transform of the entity the camera follows (the player), if any. */
  get cameraTargetTransform(): Transform | null {
    return this.cameraTarget === null ? null : this.characters.transformOf(this.cameraTarget);
  }
}
