import { type AbstractMesh, Color4, Vector3 } from "../babylon";
import type { EffectDescriptor, EntityId, HackTargetKind, Transform, Vec3 } from "@seki/core";
import { type DistrictId, STEAM_VENTS } from "@seki/sim";
import type { CameraRig } from "../camera/camera-rig";
import { Effects } from "../effects/effects";
import { FlashLimiter } from "../effects/flash-limiter";
import { GameplayFxState } from "../effects/gameplay-fx";
import { GameplayPost } from "../effects/gameplay-post";
import { ExplosionFx } from "../effects/explosion-fx";
import { MuzzleFx } from "../effects/muzzle-fx";
import { createRain } from "../effects/rain";
import { RainWeather } from "./rain-weather";
import { SkyHaze } from "./sky-haze";
import { TrailMeshes } from "../effects/trail-meshes";
import { TrailState } from "../effects/trails";
import { DISTRICT_PALETTES, PaletteBlend, districtAt, rigWithPalette } from "../npr/district-palette";
import { Grading } from "../npr/grading";
import { applyMsaa } from "../npr/msaa";
import { qualityTier } from "../npr/quality";
import { indoorRig, mixRig, rigForDaylight } from "../npr/lighting";
import { rigWithHaze } from "../npr/weather-haze";
import type { SpeedLines } from "../npr/speed-lines";
import type { ToonMaterials } from "../npr/toon-material";
import { type Atmosphere, createSplashes } from "./atmosphere";
import { type SteamVent, SteamVents } from "./steam-vents";
import { FLUE_TOP } from "./mapcity/facade2077/story";
import { IndoorFade } from "./indoor-fade";
import { aimShot } from "./aim-point";
import { noteHit } from "./clips/death-clips";
import { startRecoil } from "./clips/recoil";
import { type CharacterRig, raiseWeapon, setWeaponDrawn, startReload, startStagger, startSwing } from "./characters";
import type { FarCity } from "./far-city";
import { Lasers } from "./lasers";
import { type ScanClass, ScanHighlight, scanClassOfTarget } from "./scan-highlight";
import type { Signage } from "./signage";
import type { Stage } from "./stage";
import { MuzzleSource } from "./muzzle-source";
import { type GunKind, MUZZLE, SEEN_FLASH } from "./weapon-mount";

/**
 * Gameplay moments the renderer shows over the whole frame (ADR-0030). The app translates domain
 * events into these; proposed as EffectDescriptor kinds in core. Each fades on its own: what holds till told otherwise
 * goes through `RenderPort.playEffect` (the heat), where a load hands it back (G-1520).
 */
export type GameplayFxEvent =
  /** The player took damage. */
  | { readonly kind: "player-hurt"; readonly amount: number }
  /** A quickhack upload started or landed. */
  | { readonly kind: "quickhack"; readonly phase: "started" | "applied" }
  /** Someone dashed from `at` (Dashed, ADR-0036): streaks behind them; blur and speed lines for the player. */
  | { readonly kind: "dash"; readonly entityId: EntityId; readonly at: Vec3; readonly air: boolean }
  /** A blade sent a bullet back (ProjectileReflected): a spark at `at` and a light trail to `to`. */
  | { readonly kind: "reflect"; readonly defenderId: EntityId; readonly at: Vec3; readonly to: Vec3 };

/** Visits one entity the scanner may outline: its own scan class and, lazily, its meshes. */
export type ScanVisitor = (id: EntityId, own: ScanClass | null, meshes: () => readonly AbstractMesh[]) => void;

/** The characters effects act on: rigs to animate, faces to talk, transforms for lasers. */
export interface FxActors {
  rigOf(id: EntityId): CharacterRig | null;
  transformOf(id: EntityId): Transform | null;
  talk(id: EntityId, seconds: number): void;
  /** The gun in the hand of `id` and, while it shows, its muzzle and barrel direction now (`Loadouts.muzzle`). */
  muzzleOf(id: EntityId, at: Vector3, dir: Vector3): { readonly kind: GunKind; readonly shown: boolean } | null;
}

export interface ScreenFxDeps {
  readonly stage: Stage;
  readonly materials: ToonMaterials;
  readonly camera: CameraRig;
  readonly atmosphere: Atmosphere;
  readonly farCity: FarCity;
  readonly signage: Signage;
  readonly speedLines: SpeedLines;
  readonly actors: FxActors;
  /** The entity the camera follows, if any. */
  readonly cameraTarget: () => EntityId | null;
  /** Every entity the scanner may outline. */
  readonly scanTargets: (visit: ScanVisitor) => void;
  /** Multiplies the fog density of every look (1 in the game; the map preview sees further, ADR-0044). */
  readonly fogScale?: number;
  /** Whether a roof is above a point: rain does not fall in a gate's passage or indoors. */
  readonly roofOver?: (x: number, y: number, z: number) => boolean;
}

const v3 = (p: { x: number; y: number; z: number }) => new Vector3(p.x, p.y, p.z);
/**
 * The vents' looks in the order of `STEAM_VENTS`: the manhole on the deptak, cold; the car wash's, pinkish under its
 * neon; the kitchen's extract behind Neon Koi, frying's vapour, warm grey; the wreck's radiator on Plac Litewski, a wisp;
 * the zapiekanki booth's hot plate by Brama Krakowska, warm under its bulb and small. A vent past them steams in
 * `STEAM_LOOK`, warm grey and thin.
 */
const STEAM_LOOKS: readonly { readonly tint: Color4; readonly rate: number }[] = [
  { tint: new Color4(0.6, 0.74, 0.85, 0.3), rate: 22 },
  { tint: new Color4(0.8, 0.58, 0.64, 0.26), rate: 14 },
  // The kitchen's extract behind Neon Koi: frying's vapour, warm grey and thin (as `STEAM_LOOK`).
  { tint: new Color4(0.78, 0.72, 0.66, 0.22), rate: 10 },
  // The wreck's split radiator on Plac Litewski (ADR-0102): thin, cold, a wisp in the rain.
  { tint: new Color4(0.7, 0.78, 0.8, 0.14), rate: 5 },
  // The zapiekanki booth's hot plate by Brama Krakowska (ADR-0102): warm under its bulb and small.
  { tint: new Color4(0.86, 0.76, 0.6, 0.2), rate: 8 },
];
const STEAM_LOOK = { tint: new Color4(0.78, 0.72, 0.66, 0.22), rate: 10 } as const;

/** The street's vents, and over the ramen's kitchen the flue of its front of 2077 where the fronts are on (ADR-0143). */
export const streetVents = (facades: boolean): readonly SteamVent[] => [...STEAM_VENTS.map((at, i) => ({ at, ...(STEAM_LOOKS[i] ?? STEAM_LOOK) })), ...(facades ? [{ at: FLUE_TOP, ...STEAM_LOOK }] : [])];

/** The camera's local axes, for the smoke's billboards. */
const AXES = { right: Vector3.Right(), up: Vector3.Up(), forward: Vector3.Forward() } as const;

/** How hard a blast at `at` shakes a camera at `eye`: 0 from three of its radii away, at most 1 (ADR-0082 stage 3c). */
const blastShake = (eye: Vec3, at: Vec3, radius: number): number => Math.min(1, 1.2 * Math.max(0, 1 - Math.hypot(eye.x - at.x, eye.y - at.y, eye.z - at.z) / (radius * 3)));

/**
 * The flash light of a frame: a blast's while it lasts, else a muzzle's (`life` left of its 0.07 s);
 * off once when both are over (`wasLit`: a blast lit the last frame). Returns whether a blast lights this one.
 */
const lightFlash = (materials: ToonMaterials, blast: { readonly at: Vec3; readonly intensity: number } | null, muzzle: { x: number; y: number; z: number; life: number } | null, wasLit: boolean): boolean => {
  if (blast) materials.setFlash(blast.at.x, blast.at.y, blast.at.z, blast.intensity);
  else if (muzzle) materials.setFlash(muzzle.x, muzzle.y, muzzle.z, Math.max(0, Math.min(1, muzzle.life / 0.07)));
  else if (wasLit) materials.setFlash(0, 0, 0, 0);
  return blast !== null;
};

type ActorEffect =Extract<EffectDescriptor, { kind: "weapon" | "talk" | "reload" | "melee" | "stagger" | "block" | "flinch" }>;

/**
 * Everything over the frame (ADR-0030): one-shot effects and lasers, rain, splashes and steam,
 * the grade and the gameplay post-process, the district palette with the time of day, the
 * flash limit and reduced flashes, and the scanner's outlines.
 */
export class ScreenFx {
  readonly grading: Grading;
  /** Every effect that brightens the frame asks here first: three flashes a second at most. */
  private readonly limiter = new FlashLimiter();
  /** The gameplay post-process's state; the renderer sets its `wake` (the first waking's blur) each frame. */
  readonly fx = new GameplayFxState(this.limiter);
  private readonly fxPost: GameplayPost;
  private readonly effects: Effects;
  /** Flames at the muzzles and their smoke. */
  private readonly muzzle: MuzzleFx;
  /** Blasts (ADR-0082 stage 3c): fire, smoke and, on High, debris; off at rest. */
  private readonly blasts: ExplosionFx;
  /** A blast's flash is on the materials (switched off once when it is over). */
  private blastLit = false;
  /** Where a shot leaves the gun: the viewmodel's muzzle in FPP, the hand's otherwise. */
  private readonly muzzleSource: MuzzleSource;
  /** Scratch for the muzzle's place and the camera's axes, so a shot or a frame makes no vectors. */
  private readonly muzzleAt = new Vector3();
  private readonly muzzleDir = new Vector3();
  private readonly view = { right: new Vector3(), up: new Vector3(), forward: new Vector3() };
  private readonly lasers: Lasers;
  /** Dash streaks and reflected bullets (ADR-0036); the reflection's spark shares the flash budget. */
  private readonly trails = new TrailState(this.limiter);
  private readonly trailMeshes: TrailMeshes;
  private readonly rain: ReturnType<typeof createRain> | null;
  private readonly splashes: ReturnType<typeof createSplashes> | null;
  /** The rain's and the splashes' rate by the weather and the roof (ADR-0112); a part the renderer sets the weather on. */
  readonly rainWeather: RainWeather;
  /** The weather's fog and smog in the light rig (ADR-0112 §4). */
  readonly skyHaze = new SkyHaze(() => this.applyLook());
  private readonly steam: SteamVents | null;
  /** District colour script on screen, blending when the camera crosses a seam. */
  private readonly palette = new PaletteBlend(DISTRICT_PALETTES["shinsekai-7"]);
  private district: DistrictId | null = null;
  /** Jump to the next district's palette instead of blending (start, new game, load). */
  private snapPalette = true;
  private daylight = 0;
  private reduceFlashes = false;
  private flash: { x: number; y: number; z: number; life: number } | null = null;
  private scanning = false;
  private scanFocus: { id: EntityId; kind: HackTargetKind | undefined } | null = null;
  private readonly scanHighlight = new ScanHighlight();

  /** Builds the grade and the post-process (in that order: the scanner drains the graded colour), then the particles. */
  constructor(private readonly deps: ScreenFxDeps) {
    const { stage, camera } = deps;
    const { scene } = stage;
    const tier = qualityTier(stage.options.quality);
    this.grading = new Grading(scene, camera.camera, { reference: stage.options.reference, sharpen: tier.sharpen, bloom: tier.bloom }, this.limiter);
    // After the grading pipeline, so the scanner drains the graded colour.
    this.fxPost = new GameplayPost(scene, camera.camera);
    // The renderer built the line art before this, so the whole chain is on the camera now:
    // multisample the texture the scene renders into (graphics backlog 13.11).
    applyMsaa(camera.camera._postProcesses, tier.msaa, stage.engine.getCaps().maxMSAASamples);
    this.applyLook();
    this.effects = new Effects(scene, stage.glow);
    this.muzzle = new MuzzleFx(scene);
    this.blasts = new ExplosionFx(scene, (stage.options.quality ?? "high") === "high");
    this.muzzleSource = new MuzzleSource(camera, deps.actors, (id) => this.isCameraTarget(id));
    this.lasers = new Lasers(scene, stage.glow);
    this.trailMeshes = new TrailMeshes(scene, stage.glow);
    this.rain = stage.options.reference ? null : createRain(scene, deps.roofOver);
    this.splashes = stage.options.reference || !tier.splashes ? null : createSplashes(scene, deps.roofOver);
    this.rainWeather = new RainWeather([this.rain?.system, this.splashes?.system].flatMap((s) => (s ? [s] : [])));
    // The street's vents (ADR-0045), steaming near the camera only (`SteamVents`).
    this.steam = stage.options.reference ? null : new SteamVents(scene, streetVents(deps.materials.cityLook.facades));
  }

  private isCameraTarget(id: EntityId): boolean {
    return id === this.deps.cameraTarget();
  }

  play(effect: EffectDescriptor): void {
    const { materials } = this.deps;
    switch (effect.kind) {
      case "muzzle-flash":
        this.shot(effect.shooterId, effect.from, effect.to);
        return;
      case "hit-spark":
        this.effects.hitSpark(v3(effect.at), effect.critical);
        return;
      case "explosion": {
        // Fire, smoke and debris (ADR-0082 stage 3c), the place lit within the flash budget, the camera shaken near it.
        this.blasts.add(effect.at, effect.radius, !this.reduceFlashes && this.limiter.tryFlash());
        const shake = blastShake(this.deps.camera.camera.position, effect.at, effect.radius);
        if (shake > 0) this.deps.camera.shake(shake);
        return;
      }
      case "memory-glitch":
        this.grading.glitch();
        return;
      case "overdrive":
        this.grading.setOverdrive(effect.active);
        this.deps.speedLines.active = effect.active;
        if (this.rain) this.rain.system.updateSpeed = effect.active ? 1 / 200 : 1 / 60;
        return;
      case "heal":
        this.grading.pulse();
        return;
      case "heat":
        this.fx.setHeat(effect.level, effect.searching);
        return;
      case "laser":
        if (effect.duration <= 0) this.lasers.stop(effect.shooterId);
        else this.lasers.start(effect.shooterId, effect.targetId, effect.duration);
        return;
      case "time-of-day":
        // The app sends this only when the light level moves a step, so re-applying is cheap.
        this.daylight = effect.daylight;
        this.muzzle.setDaylight(effect.daylight);
        this.blasts.setDaylight(effect.daylight);
        this.applyLook();
        materials.get("dressing").setFloat("selfLit", 1 - 0.5 * Math.max(0, Math.min(1, effect.daylight)));
        return;
      // W-3's line (ADR-0082): the renderer hands these to its view, not to the screen; the fara's hologram (ADR-0108) to the map city.
      case "alarm-light":
      case "line-screens":
      case "line-wrecks":
      case "fara-holo":
        return;
      default:
        this.playActor(effect);
    }
  }

  /**
   * A shot: the tracer, the flame and the smoke from the gun's muzzle (the viewmodel's in FPP,
   * the hand's in TPP and for everyone else; the simulation's `from` without a gun in hand), the
   * flame along the barrel and sized for the gun; the kick, and the street lit within the flash budget.
   */
  private shot(shooterId: EntityId, from: Vec3, to: Vec3): void {
    const shooter = this.deps.actors.rigOf(shooterId);
    if (shooter) {
      raiseWeapon(shooter);
      aimShot(shooter, from, to);
      startRecoil(shooter);
    }
    const at = this.muzzleAt.set(from.x, from.y, from.z);
    const dir = this.muzzleDir.set(to.x - from.x, to.y - from.y, to.z - from.z).normalize();
    const kind = this.muzzleSource.place(shooterId, at, dir);
    this.effects.tracer(at.clone(), v3(to));
    this.muzzle.fire(shooterId, at, dir, this.muzzleSource.inView ? MUZZLE[kind].flash : SEEN_FLASH[kind]);
    if (this.isCameraTarget(shooterId)) this.deps.camera.kick();
    // The muzzle lights the whole street: one of the three flashes a second, or none.
    if (!this.reduceFlashes && this.limiter.tryFlash()) this.flash = { x: at.x, y: at.y, z: at.z, life: 0.07 };
  }

  /** Effects on one character: its rig animates, and the camera follows when it is the player. */
  private playActor(effect: ActorEffect): void {
    const camera = this.deps.camera;
    const rig = this.deps.actors.rigOf(effect.entityId);
    const own = this.isCameraTarget(effect.entityId);
    switch (effect.kind) {
      case "weapon":
        if (rig) setWeaponDrawn(rig, effect.drawn, effect.instant);
        if (own) camera.setWeaponDrawn(effect.drawn, effect.instant);
        return;
      case "talk":
        if (rig) this.deps.actors.talk(effect.entityId, effect.seconds);
        return;
      case "reload":
        if (rig) startReload(rig, effect.duration, effect.perRound);
        if (own) camera.startReload(effect.duration, effect.perRound);
        return;
      case "melee":
        if (rig) startSwing(rig, effect.strike, effect.windup, effect.recovery, { ...(effect.move ? { move: effect.move } : {}), own });
        if (own) camera.startSwing(effect.strike, effect.windup, effect.recovery, effect.move);
        return;
      case "stagger":
        if (rig) startStagger(rig, effect.duration);
        if (own) camera.meleeView.stop();
        if (own) camera.shake(0.8);
        return;
      case "block":
        this.effects.hitSpark(v3(effect.at), effect.parried);
        // Bare fists knock a parried blow aside (ADR-0125 etap 3) instead of flinching.
        if (rig && effect.parried && rig.fists) rig.parriedAt = rig.time;
        else if (rig) rig.flinch = Math.max(rig.flinch, 0.4);
        if (own && effect.parried) camera.meleeView.parry();
        if (own) camera.shake(effect.parried ? 0.15 : 0.35);
        return;
      case "flinch":
        if (rig) rig.flinch = 1;
        if (rig && effect.at) noteHit(rig, effect.at, !!effect.head);
        if (own) camera.shake(0.6);
        return;
    }
  }

  /**
   * Light rig of the time of day in the colours of the district on screen (ADR-0030): toon fog,
   * ambient and rim, the grade, the sky, the far city and the signs.
   */
  private applyLook(): void {
    const { materials, atmosphere, farCity, signage } = this.deps;
    const p = this.palette.value;
    const look = rigWithHaze(rigWithPalette(rigForDaylight(this.daylight), p, this.daylight), this.skyHaze.value, this.daylight);
    const scale = this.fogScale ?? this.deps.fogScale ?? 1;
    const rig = scale === 1 ? look : { ...look, fogDensity: look.fogDensity * scale };
    // Inside a closed hall its own light replaces the sky's on the materials (ADR-0082 §4; Alchemia's, 22.11); the sky and the signs keep the night's.
    materials.setRig(mixRig(rig, indoorRig(this.indoorFade.kind, this.daylight), this.indoorFade.value));
    materials.setRimTint(p.rim, p.rimWeight * (1 - 0.5 * Math.max(0, Math.min(1, this.daylight))));
    materials.wet.setTint(p.wet);
    atmosphere.setDaylight(rig, this.daylight);
    farCity.setDaylight(rig, this.daylight);
    signage.setDaylight(rig, this.daylight);
    this.grading.setPalette(p);
  }

  /** The district under the camera picks the palette; a seam crossing blends over a few seconds. */
  private updatePalette(dt: number): void {
    const cam = this.deps.camera.camera.position;
    const here = districtAt(cam.x, cam.z) ?? this.district;
    if (here !== null && (here !== this.district || this.snapPalette)) {
      this.palette.retarget(DISTRICT_PALETTES[here], this.snapPalette);
      if (this.snapPalette) this.applyLook();
      this.district = here;
      this.snapPalette = false;
    }
    if (this.palette.update(dt)) this.applyLook();
  }

  private fogScale: number | null = null;

  /** Multiplies the fog density from now on (the map preview's overview shots, ADR-0044). */
  setFogScale(scale: number): void {
    this.fogScale = scale;
    this.applyLook();
  }

  /** District whose colours are on screen (debug and tests). */
  get paletteDistrict(): DistrictId | null {
    return this.district;
  }

  /** Accessibility (ADR-0028): no aberration, glitch or flicker anywhere; slow fades only. */
  setReduceFlashes(on: boolean): void {
    this.reduceFlashes = on;
    this.muzzle.setReduced(on);
    this.blasts.setReduced(on);
    this.fx.setReduceFlashes(on);
    this.grading.setReduceFlashes(on);
    this.deps.signage.setReduceFlashes(on);
    this.deps.farCity.setReduceFlashes(on);
    this.deps.atmosphere.reduceFlicker = on;
  }

  /**
   * The player's bloom setting (graphics toggles 14.11): the rebuilt grade goes to the end of the
   * chain, so the scanner and the hurt overlay are put behind it again.
   */
  setBloom(on: boolean): void {
    if (this.grading.setBloom(on)) this.fxPost.moveToEnd();
  }

  /** A gameplay moment over the whole frame (ADR-0030): a hit, a quickhack, a dash. */
  gameplayFx(e: GameplayFxEvent): void {
    switch (e.kind) {
      case "player-hurt":
        this.fx.hurtBy(e.amount);
        return;
      case "quickhack":
        this.fx.hack(e.phase);
        return;
      case "dash":
        this.trails.dash(e.entityId, e.at);
        if (!this.isCameraTarget(e.entityId)) return;
        this.fx.dash(e.air);
        this.deps.speedLines.pulse(this.reduceFlashes ? 0.5 : 1);
        return;
      case "reflect":
        this.reflect(e.defenderId, e.at, e.to);
        return;
    }
  }

  /** Spark on the blade, a trail to where the bullet went, and the street lit only within the flash budget. */
  private reflect(defenderId: EntityId, at: Vec3, to: Vec3): void {
    this.effects.hitSpark(v3(at), true);
    if (this.trails.reflect(at, to, this.reduceFlashes)) this.flash = { x: at.x, y: at.y, z: at.z, life: 0.05 };
    if (this.isCameraTarget(defenderId)) this.deps.camera.shake(0.2);
  }

  /** The scanner is held: scanlines and drained colour, targets outlined by kind. */
  setScanning(on: boolean): void {
    if (on === this.scanning) return;
    this.scanning = on;
    this.fx.setScanning(on);
    if (!on) this.scanHighlight.release();
  }

  /** What the scanner focuses (ScanFocusChanged): filled and outlined; cameras and devices in yellow. */
  setScanFocus(id: EntityId | null, kind?: HackTargetKind): void {
    this.scanFocus = id === null ? null : { id, kind };
  }

  /** Outlines every character in the scanner's colours, the focused target filled too. */
  private updateScanHighlight(): void {
    if (!this.scanning) return;
    const strength = Math.min(1, this.fx.uniforms.scan * 1.4);
    const keep = new Set<AbstractMesh>();
    this.deps.scanTargets((id, own, meshesOf) => {
      const focused = this.scanFocus?.id === id;
      const cls = focused ? scanClassOfTarget(this.scanFocus?.kind, own) : own;
      if (!cls) return;
      const meshes = meshesOf();
      this.scanHighlight.mark(meshes, cls, focused, strength);
      for (const m of meshes) keep.add(m);
    });
    this.scanHighlight.release(keep);
  }

  /** The interior's own light in place of the sky's (W-3's hall, ADR-0082 §4); the renderer sets it. */
  readonly indoorFade = new IndoorFade();

  /** Under a roof (the metro car, ADR-0036): no rain or splashes in front of the camera, no street haze (G-1045). */
  setIndoor(on: boolean): void {
    this.rainWeather.setIndoor(on);
    this.skyHaze.setIndoor(on);
  }

  /** Starts a frame: the flash budget moves on before anything asks it. */
  beginFrame(dt: number): void {
    this.limiter.advance(dt);
  }

  /** After the camera has moved: VFX, muzzle light, atmosphere, palette, post-process, grade, rain. */
  update(dt: number): void {
    const { stage, camera, materials } = this.deps;
    const reference = stage.options.reference;
    this.effects.update(dt);
    this.updateMuzzles(dt);
    this.lasers.update(dt, (id) => this.deps.actors.transformOf(id));
    this.trails.update(dt, (id) => this.deps.actors.transformOf(id)?.position ?? null);
    this.trailMeshes.update(this.trails.trails);
    if (this.flash) this.flash.life -= dt;
    this.blastLit = lightFlash(materials, this.blasts.state.flash(), this.flash, this.blastLit);
    if (this.flash && this.flash.life <= 0) this.flash = null;
    this.deps.atmosphere.update(dt, reference);
    this.deps.farCity.update(dt, camera.camera.position, reference);
    this.deps.signage.update(dt, reference);
    this.updatePalette(dt);
    if (this.indoorFade.update(this.deps.stage.options.reference ? 1 : dt)) this.applyLook();
    this.fx.update(dt);
    this.fxPost.update(this.fx.uniforms, this.fx.active);
    this.updateScanHighlight();
    this.grading.update(dt);
    this.deps.speedLines.update(dt);
    this.rain?.follow(camera.camera.position);
    const target = this.deps.cameraTarget();
    const feet = (target === null ? null : this.deps.actors.transformOf(target)?.position.y) ?? camera.camera.position.y - 1.6;
    this.splashes?.follow(camera.camera.position, feet);
    this.steam?.follow(camera.camera.position);
  }

  /** Flames follow their muzzles; the smoke faces the camera. */
  private updateMuzzles(dt: number): void {
    const cam = this.deps.camera.camera;
    const { right, up, forward } = this.view;
    cam.getDirectionToRef(AXES.right, right);
    cam.getDirectionToRef(AXES.up, up);
    cam.getDirectionToRef(AXES.forward, forward);
    this.muzzle.update(dt, (id, at, dir) => void this.muzzleSource.place(id, at, dir), this.view);
    this.blasts.update(dt, this.view);
  }

  /**
   * A new game or a load lands anywhere: the next district's colours at once, and no effect of the game before, none
   * fading out either (G-1898). What the loaded game still runs, the app plays again (the overdrive, the heat, `HudSync.reset`)
   * or tells every frame (the scanner).
   */
  clear(): void {
    this.lasers.clear();
    this.trails.clear();
    this.blasts.clear();
    this.effects.clear();
    this.muzzle.state.clear();
    this.flash = null;
    this.blastLit = false;
    this.deps.materials.setFlash(0, 0, 0, 0);
    this.snapPalette = true;
    this.setScanning(false);
    this.scanFocus = null;
    this.fx.clear();
    // The rain's pace too; the grade and the lines then drop their fades.
    this.play({ kind: "overdrive", active: false });
    this.grading.clear();
    this.deps.speedLines.clear();
  }
}
