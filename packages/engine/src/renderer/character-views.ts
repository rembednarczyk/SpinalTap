import { keepHands, poseDown } from "./clips/hands-over-ground";
import { poseBodyFromClips } from "./clips/body-pose";
import { type FootfallCount, footfallsOf } from "./footfalls";
import { poseLegsFromClips } from "./clips/leg-pose";
import type { AbstractMesh, BaseTexture, Scene, Vector3 } from "../babylon";
import type { AppearanceDescriptor, EntityId, Transform } from "@seki/core";
import type { CameraRig } from "../camera/camera-rig";
import { fadeFigure, fadeWithFigure } from "../npr/body-dither";
import type { MoonShadow } from "../npr/moon-shadow";
import { castAsFigure } from "../npr/shadow-square";
import type { ToonMaterials } from "../npr/toon-material";
import { aimLook, updateAimTurn } from "./aim-point";
import { CharacterDeaths } from "./character-deaths";
import { CharacterKit } from "./character-kit";
import { withinDrawDistance } from "./character-lod";
import { CharacterModels, roomFor, scannedMeshes } from "./character-models";
import { layInFist, reachForWeapon, reachesForWeapon } from "./draw-reach";
import { freshWorld } from "./loadout";
import { type CharacterRig, animateRig, plantFull, buildCivilian, buildCorpo, buildFixer, buildGanger, buildHeroine, buildRipperdoc, clearArms, clearCutArms, hangBag, keepOffBody, reachOthers } from "./characters";
import { markEnforcer } from "./enforcer-mark";
import { easeLift, groundLift } from "./ground-lift";
import type { LadderRungs } from "./ladder-hands";
import { modelBytesOf } from "./model-bytes";
import { type CharacterModelManifest, ModelLibrary, toonSourceOf } from "./model-library";
import { type CharacterDescriptor, type ModelChoice, modelChoiceOf } from "./model-cast";
import { type WallProbe, layBody, placeLaid } from "./body-lay";
import { dieInView, disposeRig, layWeapon, letFall, placeBody } from "./body-views";
import { DroppedWeapons } from "./dropped-weapons";
import { FallenWeapons, type FallenWeaponView, isFallenWeapon } from "./fallen-weapons";
import { animateGrab, inGrab, reachForNeck } from "./grab-clip";
import { leaveCar, poseAtCar } from "./clips/car-clips";
import { carriedShoulder } from "./knockout-carry";
import { animateKnockout, settleKnockout } from "./knockout-pose";
import type { HumanoidRetarget } from "./model-rig";
import { Ragdolls, type RagdollsDeps } from "./ragdoll/ragdolls";
import { type ScanClass, scanClassOfView } from "./scan-highlight";
import type { FxActors, ScanVisitor } from "./screen-fx";
import type { GunKind, WeaponManifest } from "./weapon-mount";
import { takeMoves } from "./clips/move-clips";
import { stepRolls } from "./clips/air-clips";
import { stepCover } from "./clips/cover-clips";
import { type CoverPreview, coverPreviewOf } from "./clips/cover-preview";

export { isFallenWeapon };

export type { CharacterDescriptor } from "./model-cast";

interface CharacterView {
  readonly rig: CharacterRig;
  transform: Transform;
  readonly model: ModelChoice | null;
  readonly name: string;
  readonly scan: ScanClass | null;
  /** Height of the sidewalk it stands on, eased (ADR-0041). */
  lift: number;
}

const builderOf = (view: CharacterDescriptor) =>
  view.kind === "heroine"
    ? buildHeroine
    : view.kind === "enemy"
      ? view.preset === "corpo"
        ? buildCorpo
        : buildGanger
      : view.preset === "fixer"
        ? buildFixer
        : view.preset === "ripperdoc"
          ? buildRipperdoc
          : buildCivilian;

const applyTransform = (rig: CharacterRig, t: Transform, lift: number): void => {
  rig.root.position.set(t.position.x, t.position.y + lift, t.position.z);
  rig.root.rotation.y = t.yaw;
};

export interface CharacterViewsDeps {
  /** Where the followed figure's footfalls go, for the footsteps' sound (user notes of 18.11). */
  readonly footfalls?: FootfallCount;
  /** How far the picture lifts feet standing at (x, y, z) (sidewalks, ADR-0041/0045); default the old street's. */
  readonly lift?: (x: number, y: number, z: number) => number;
  readonly scene: Scene;
  readonly materials: ToonMaterials;
  readonly shadow: MoonShadow;
  readonly camera: CameraRig;
  /** The entity the camera follows, if any. */
  readonly cameraTarget: () => EntityId | null;
  /** Lays more over the walk animation of a character each frame (its activity, ADR-0040), before the model follows. */
  readonly pose?: (id: EntityId, rig: CharacterRig, speed: number, dt: number, retarget: HumanoidRetarget | null, clock: number) => void;
  /** The rungs of the ladder a climber with the feet at (x, y, z) hangs on, for the hands (G-310). */
  readonly rungs?: (x: number, y: number, z: number) => LadderRungs | null;
  /** Walls round a lying body (G-458): it is turned on the ground until it is clear of them. */
  readonly wall?: WallProbe;
  /** Plainer belts and holsters (`QualityTier.liteGear`). */
  readonly lite?: boolean;
  /** Character model files in memory at once (`QualityTier.modelFiles`, ADR-0076 stage 4b). */
  readonly modelFiles?: number;
  /** Metres within which a loose sheet moves as cloth (`QualityTier.sheetReach`, ADR-0132 E3f). */
  readonly sheetReach?: number;
  /** Metres within which the clothes give way under an arm (`QualityTier.dentReach`). */
  readonly dentReach?: number;
  /**
   * The struck's ragdolls (ADR-0118 stage 2): how many run at once (`QualityTier.ragdolls`, ADR-0075
   * §4; default a computer's) and the drawn ground they lie on; the walls are `wall`'s.
   */
  readonly ragdolls?: Omit<RagdollsDeps, "wall">;
  /** The followed figure goes in and out of this kind of cover on a loop (ADR-0129 stage 1, `cover-preview.ts`). */
  readonly coverPreview?: CoverPreview;
  /** False: nobody shows every bone of the clips that have them (`CharacterRig.full`, G-2252), to compare with (`?ruch=dawny`). */
  readonly fullMotion?: boolean;
}

/** What the loading screen waits for and what loads after it (ADR-0057, ADR-0076 stage 4a). */
export interface ModelLoading {
  /** Starts loading the models of the characters in the scene, the heroine's and every weapon: one promise per file. */
  start(): Promise<unknown>[];
  /** Asks whether a skinned garment (ADR-0086) of the characters in the scene now is still on its first way (G-2132). */
  clothes(): () => boolean;
  /** Loads the background roles' models the start did not, one file at a time, while `live` says so. */
  rest(live?: () => boolean): Promise<void>;
  /** Model files in memory now, weapons' too; a file nobody wears goes after a while (ADR-0076 stage 4b). */
  loaded(): string[];
  /** The loaded files' own meshes (characters' and weapons'), whose effects their instances share. */
  meshes(): AbstractMesh[];
  /** The loaded files' textures (characters' and weapons'), which their instances share. */
  textures(): BaseTexture[];
}

/** The followed character has a body on her shoulder. */
const carrying = (views: ReadonlyMap<EntityId, CharacterView>, followed: EntityId): boolean => {
  for (const [id, v] of views) if (carriedShoulder(id, v.transform, followed, views) !== null) return true;
  return false;
};

/**
 * Views of the characters: procedural rigs, their transforms, draw distance and animation. A
 * facade (ADR-0031) over `CharacterModels` (imported models dressed over the rigs, pooled for
 * reuse), `CharacterKit` (weapons and garment add-ons), `CharacterDeaths` (the death fall
 * after the simulation removed one), the knockout parts (`knockout-pose`, `knockout-carry`,
 * `body-lay`) and the takedown grab's (`grab-clip`, ADR-0075).
 */
/** How fast the injured walk eases in and out, per second. */
const HURT_EASE = 2;
const easeHurt = (now: number, to: number, dt: number): number => (Math.abs(to - now) < 1e-3 ? to : now + Math.max(-HURT_EASE * dt, Math.min(HURT_EASE * dt, to - now)));

export class CharacterViews implements FxActors {
  private readonly views = new Map<EntityId, CharacterView>();
  /** Weapons, loadouts and the weapon in hand per character. */
  private readonly kit: CharacterKit;
  /** Imported models dressed over the rigs, and their pool. */
  readonly models: CharacterModels;
  /** The struck on a car's throw, alive and dead (ADR-0118 stage 2). */
  private readonly ragdolls: Ragdolls;
  /** Characters playing their death fall after the simulation removed them; the dead on a throw lie on their ragdolls. */
  private readonly deaths = new CharacterDeaths(
    (rig) => {
      this.ragdolls.drop(rig);
      disposeRig(rig, this.kit, this.models, this.dropped);
    },
    (rig, dt) => this.ragdolls.hold(rig, dt),
    (rig) => this.ragdolls.modeOf(rig) !== "live",
    (from, way, most) => this.deps.wall?.(from, way, most) ?? null,
    (x, y, z) => (this.deps.lift ?? groundLift)(x, y, z),
  );
  /** The character the followed one holds in a takedown grab, kept while her clip eases out. */
  private held: EntityId | null = null;
  /** Seconds of the cover preview's loop (`CharacterViewsDeps.coverPreview`). */
  private coverTime = 0;

  /** Model files, loaded once for characters and weapons alike. */
  private readonly library: ModelLibrary;
  /** The weapons the dead let fall, on the ground while their bodies' views are there. */
  private readonly dropped: DroppedWeapons;
  /** The weapons the simulation keeps on the ground, from the hands of the dead (ADR-0119 E3). */
  private readonly fallen: FallenWeapons;

  constructor(private readonly deps: CharacterViewsDeps) {
    const library = new ModelLibrary(deps.scene, deps.materials, modelBytesOf(deps.scene.getEngine()));
    this.library = library;
    this.ragdolls = new Ragdolls({ ...deps.ragdolls, ...(deps.wall ? { wall: deps.wall } : {}) });
    this.dropped = new DroppedWeapons({ ...(deps.ragdolls?.ground ? { ground: deps.ragdolls.ground } : {}), ...(deps.wall ? { wall: deps.wall } : {}) });
    this.kit = new CharacterKit({ ...deps, library });
    this.fallen = new FallenWeapons({
      release: (holder) => {
        const rig = this.views.get(holder)?.rig;
        const loose = rig && (this.dropped.take(rig) ?? this.kit.loadouts.letGo(rig, true));
        if (rig && loose) this.deaths.corpses.disarmed(rig);
        return loose ?? null;
      },
      build: (look, name) => this.kit.looseWeapon(look, name),
      ...(deps.ragdolls?.ground ? { ground: deps.ragdolls.ground } : {}),
    });
    const addCaster = (m: AbstractMesh): void => {
      fadeWithFigure([m]);
      // The mouth, brows, lashes and eyes fade with the face but cast nothing past its skin (ADR-0079 E3b, stage 2).
      if (toonSourceOf(m)?.source.castsShadow !== false) deps.shadow.addCaster(m);
    };
    this.models = new CharacterModels({ library, loadouts: this.kit.loadouts, addCaster, scene: deps.scene, materials: deps.materials, ...(deps.modelFiles !== undefined ? { modelFiles: deps.modelFiles } : {}), sheetReach: deps.sheetReach ?? 0, dentReach: deps.dentReach ?? 0, fullMotion: deps.fullMotion !== false });
  }

  has(id: EntityId): boolean {
    return this.views.has(id) || this.fallen.has(id);
  }

  get size(): number {
    return this.views.size;
  }

  /**
   * Characters dressed in an imported model, and models still loading for characters in the
   * scene (tests wait for none before measuring). One getter for both keeps the class within
   * ADR-0031's 20 members.
   */
  get modelCounts(): { readonly dressed: number; readonly loading: number } {
    return { dressed: this.models.dressedCount, loading: this.models.loadingCount };
  }

  ids(): EntityId[] {
    return [...this.views.keys(), ...this.fallen.ids()];
  }

  rigOf(id: EntityId): CharacterRig | null {
    return this.views.get(id)?.rig ?? null;
  }

  transformOf(id: EntityId): Transform | null {
    return this.views.get(id)?.transform ?? null;
  }

  /** The gun in the hand of `id` and where its muzzle is (`Loadouts.muzzle`). */
  muzzleOf(id: EntityId, at: Vector3, dir: Vector3): { readonly kind: GunKind; readonly shown: boolean } | null {
    const rig = this.views.get(id)?.rig;
    return rig ? this.kit.loadouts.muzzle(rig, at, dir) : null;
  }

  /** The FPP viewmodel shows the weapon in the hand of `id`, whom the camera now follows. */
  holdInView(id: EntityId): void {
    this.kit.holdInView(id);
  }

  talk(id: EntityId, seconds: number): void {
    const v = this.views.get(id);
    if (v) this.models.of(v.rig)?.model.face?.talk(seconds);
  }

  /** A character, or a weapon fallen from a dead hand (ADR-0119 E3): the hand's weapon carried on to where it lies. */
  spawn(id: EntityId, view: CharacterDescriptor | FallenWeaponView, t: Transform): void {
    if (isFallenWeapon(view)) return this.fallen.spawn(id, view, t);
    const name = `e${id}`;
    const rig =
      view.kind === "npc" && view.preset === "civilian"
        ? buildCivilian(this.deps.scene, this.deps.materials, name, view.umbrella !== false)
        : builderOf(view)(this.deps.scene, this.deps.materials, name);
    // Out of the shadow's square it is not drawn there, but thrown by a car (a ragdoll) always.
    castAsFigure(rig.root, () => this.ragdolls.modeOf(rig) !== null);
    for (const m of rig.meshes) this.deps.shadow.addCaster(m);
    if (view.kind === "enemy" && view.enforcer) markEnforcer(this.deps.scene, this.deps.materials, rig, name);
    const model = modelChoiceOf(view);
    const lift = (this.deps.lift ?? groundLift)(t.position.x, t.position.y, t.position.z);
    this.views.set(id, { rig, transform: t, model, name, scan: scanClassOfView(view), lift });
    applyTransform(rig, t, lift);
    const shoulder = carriedShoulder(id, t, this.deps.cameraTarget(), this.views);
    // Made dead (a load, a chunk back): it lies as it lay when its view went, else as the death leaves one (G-1169).
    if (t.dead && !shoulder) this.deaths.lay(rig, t);
    else {
      settleKnockout(rig, !!t.unconscious, shoulder);
      const lay = layBody(rig, 0, t, shoulder !== null, this.deps.wall, true);
      if (lay) placeLaid(rig, t, lift, lay);
    }
    this.models.dress(rig, model, name);
  }

  /** False for an unknown id. */
  move(id: EntityId, t: Transform): boolean {
    const v = this.views.get(id);
    if (!v) return this.fallen.has(id);
    const was = v.transform;
    v.transform = t;
    // A body the deaths hold lies where its fall or its ragdoll put it.
    if (this.deaths.holds(v.rig)) {
      this.deaths.follow(v.rig, t);
      return true;
    }
    this.ragdolls.catchPose(v.rig, was, t);
    applyTransform(v.rig, t, v.lift);
    if (t.dead && !was.dead) {
      // Knocked out first: no weapon falls (G-918, ADR-0119 E3), its bag took it or it keeps it; none lies only drawn.
      if (!was.unconscious) letFall(v.rig, t, this.kit, this.dropped);
      dieInView(v.rig, was, this.deaths, this.ragdolls);
      this.deaths.follow(v.rig, t);
    }
    return true;
  }

  /**
   * `fall` plays the death fall first; otherwise the character goes at once (reset, streaming, the
   * player). A knocked-out body is down already and goes at once too (into a hiding place, ADR-0065).
   * A corpse the simulation kept (ADR-0119 E0) and now cleared away (E2) sinks into the ground, but
   * one on her shoulder (into a hiding place) goes at once.
   */
  despawn(id: EntityId, fall: boolean): void {
    const v = this.views.get(id);
    if (!v) return this.fallen.despawn(id);
    this.views.delete(id);
    this.kit.forget(id);
    // A pooled model must not come back faded on someone else.
    fadeFigure(v.rig.root, 0);
    const lies = !!v.transform.dead && carriedShoulder(id, v.transform, this.deps.cameraTarget(), this.views) === null;
    if (lies && !fall) {
      this.deaths.settle(v.rig);
      this.deaths.corpses.keep(v.rig, v.transform, this.dropped.of(v.rig));
    }
    this.deaths.release(v.rig);
    // Carried off into a hiding place, it does not take the weapon that lies where it fell (G-1301).
    if (v.transform.dead && !lies) this.dropped.leave(v.rig);
    if (fall && lies) {
      this.ragdolls.drop(v.rig);
      this.deaths.sink(v.rig);
      return;
    }
    // Dead on a car's throw: it lies on its ragdoll where the track ends (ADR-0118), no fall.
    if (fall && this.ragdolls.keep(v.rig, v.transform)) {
      letFall(v.rig, v.transform, this.kit, this.dropped);
      this.deaths.lie(v.rig);
    } else if (fall && !v.transform.unconscious && !v.transform.dead) {
      letFall(v.rig, v.transform, this.kit, this.dropped);
      this.ragdolls.drop(v.rig);
      this.deaths.fall(v.rig);
    } else {
      this.ragdolls.drop(v.rig);
      disposeRig(v.rig, this.kit, this.models, this.dropped);
    }
  }

  /** Removes every character at once, the falling ones too. */
  clear(): void {
    for (const id of this.ids()) this.despawn(id, false);
    this.deaths.clear();
    this.dropped.clear();
  }

  /**
   * Animation, the death falls, the dressed models and the loadouts on them. `frozen` stops the
   * idle clocks (breathing, blinks) and keeps the eases: the reference still is drawn after however
   * long the page took to load, and its pose must not depend on that (G-030).
   */
  update(dt: number, frozen = false): void {
    const clock = frozen ? 0 : dt;
    const eye = this.deps.camera.camera.position;
    const followed = this.deps.cameraTarget();
    const holder = followed === null ? undefined : this.views.get(followed);
    // Hands full (G-459): the weapon goes away in a grab and with a body on the shoulder.
    const busy = holder !== undefined && followed !== null && (holder.transform.grab !== undefined || carrying(this.views, followed));
    if (holder) holder.rig.handsBusy = busy;
    this.deps.camera.handsBusy = busy;
    this.coverTime += clock;
    reachOthers(this.views, followed, eye, this.deps.scene.activeCamera, clock);
    for (const [id, v] of this.views) {
      // Far characters are switched off and skip their animation (ADR-0040).
      let t = v.transform;
      // The cover preview (ADR-0129 stage 1): the followed figure in its loop, turned and moved there.
      if (id === followed && this.deps.coverPreview) applyTransform(v.rig, (t = coverPreviewOf(t, this.coverTime, this.deps.coverPreview)), v.lift);
      const shoulder = carriedShoulder(id, t, followed, this.views);
      // A dead body picked up (ADR-0119 E0): off its held pose, onto the shoulder from lying.
      if (shoulder !== null && this.deaths.release(v.rig)) {
        settleKnockout(v.rig, true, null);
        keepHands(v.rig);
        applyTransform(v.rig, t, v.lift);
      }
      const kept = this.deaths.holds(v.rig);
      if (id !== followed) {
        const near = withinDrawDistance(v.rig.root.position, eye);
        // A carried body is hidden with its carrier in first person.
        const shown = near && (shoulder === null || followed === null || this.views.get(followed)?.rig.root.isEnabled(false) !== false);
        if (v.rig.root.isEnabled(false) !== shown) v.rig.root.setEnabled(shown);
        if (!near && !kept) settleKnockout(v.rig, !!t.unconscious, null);
        if (!shown) continue;
      }
      this.deps.materials.neon.figures?.follow(v.rig.root, v.rig.root.position, dt);
      // Dead and held (ADR-0119 E0): the deaths pose it below.
      if (kept) roomFor(this.models, v.rig, null, dt);
      if (kept) continue;
      // On a sidewalk the figure stands on its top (ADR-0041); the kerb is a short step.
      const lift = easeLift(v.lift, (this.deps.lift ?? groundLift)(t.position.x, t.position.y, t.position.z), dt);
      if (lift !== v.lift) {
        v.lift = lift;
        v.rig.root.position.y = t.position.y + lift;
      }
      const climb = t.climb !== undefined ? { climb: t.climb, rungs: this.deps.rungs?.(t.position.x, t.position.y, t.position.z) ?? null } : {};
      const motion = { ...(t.air !== undefined ? { air: t.air } : {}), ...climb, clock };
      // The gun points where the crosshair is (the player's look) or where the last shot went.
      if (id === followed) aimLook(v.rig, t.position, t.yaw, t.pitch, t.crouch ?? 0);
      updateAimTurn(v.rig);
      // Hurt (ADR-0090 point 14): it eases into the limp over half a second, out of it as slowly.
      v.rig.hurt = easeHurt(v.rig.hurt ?? 0, t.hurt ?? 0, dt);
      // A dodge roll (ADR-0126): the clip has the body, the rig stands under it until the crouch takes over.
      const under = stepRolls(v.rig, t.air, t.moves?.roll ?? null, t.crouch ?? 0);
      // The sidestep dodge, and a blow cut short by a grab, a ladder or a car (ADR-0125 4b2a).
      takeMoves(v.rig, t);
      // The way out over a ladder's top or the drop from it (ADR-0127): its clip over the ladder pose.
      v.rig.ladderOut = t.ladderOut ?? null;
      // In cover (ADR-0129): its clips over the rig, crouched under them behind a low one.
      v.rig.cover = t.cover ?? null;
      const down = !!t.unconscious || t.grab !== undefined || t.struck !== undefined;
      const crouch = stepCover(v.rig, under, clock, down);
      animateRig(v.rig, t.speed, dt, crouch, { aim: t.aim ?? 0, guard: t.guard ?? 0 }, motion);
      // The legs from the locomotion clips, by the way it moves against its facing (ADR-0090).
      poseLegsFromClips(v.rig, t.position, t.speed, dt, crouch);
      // Standing, the idle clip; on a hit, the hit reaction (ADR-0090 stage 2).
      poseBodyFromClips(v.rig, t.speed, dt, crouch);
      // Her feet coming down in the picture: the footsteps' sound goes with them (user notes of 18.11).
      if (id === followed) this.deps.footfalls?.add(footfallsOf(v.rig, t.speed));
      this.deps.pose?.(id, v.rig, t.speed, dt, this.models.of(v.rig)?.retarget ?? null, clock);
      clearArms(v.rig, t.speed, dt);
      keepOffBody(v.rig, dt);
      clearCutArms(v.rig, dt);
      hangBag(v.rig);
      animateKnockout(v.rig, dt, !!t.unconscious, shoulder);
      animateGrab(v.rig, dt, t, id === followed ? "holder" : "held");
      // Knocked down by a blow (ADR-0125 etap 3b): the fall and the getting up over all of it; the hands out of the ground.
      poseDown(v.rig);
      if (v.rig.full) plantFull(v.rig, dt);
      // At a car (ADR-0097): seated at the wheel, or getting in or out, from the user's clips.
      if (t.car) poseAtCar(v.rig, t.car);
      else leaveCar(v.rig);
      this.kit.loadouts.sitAtWheel(v.rig, t.car?.act === "drive" || t.car?.act === "horn");
      // Struck by a car (ADR-0118 stage 2): the ragdoll led by the throw's track, over the clip.
      this.ragdolls.follow(v.rig, t, dt);
      roomFor(this.models, v.rig, t, dt);
      if (id !== followed && t.grab) this.held = id;
      if (id !== followed) placeBody(v, dt, shoulder !== null, holder?.rig ?? null, this.deps.wall);
    }
    // The hands on the held one's neck, once both are posed; until her clip has eased out.
    const held = this.held === null ? undefined : this.views.get(this.held);
    if (holder && held && inGrab(holder.rig)) reachForNeck(holder.rig, held.rig);
    else this.held = null;
    this.deaths.update(dt);
    this.dropped.update(dt, eye);
    this.fallen.update(dt, eye);
    this.models.update(dt, clock);
    for (const v of this.views.values()) {
      if (!v.rig.root.isEnabled(false)) continue;
      this.kit.loadouts.update(v.rig);
      if (reachesForWeapon(v.rig, dt)) this.reach(v.rig);
    }
    for (const rig of this.deaths.rigs) this.kit.loadouts.update(rig);
    for (const rig of this.deaths.rigs) roomFor(this.models, rig, null, dt);
  }

  /** The hand on its way to the weapon and with it (ADR-0132 E14j), and the model after it. */
  private reach(rig: CharacterRig): void {
    const model = this.models.of(rig)?.retarget;
    const weapon = model && this.kit.loadouts.drawnOf(rig);
    const arms = weapon && model.armsNow(freshWorld);
    if (!arms) return;
    reachForWeapon(rig, weapon, arms, freshWorld);
    model.update(0);
    layInFist(rig, weapon, freshWorld);
  }

  /** Hides the player's body in first person. */
  setBodyVisible(id: EntityId, visible: boolean): void {
    const v = this.views.get(id);
    if (!v) return;
    if (v.rig.root.isEnabled() !== visible) v.rig.root.setEnabled(visible);
  }

  /** Every character with its scan class; the meshes of the dressed model, as drawn, when there is one. */
  scanTargets(visit: ScanVisitor): void {
    for (const [id, v] of this.views) visit(id, v.scan, () => scannedMeshes(v.rig, this.models.of(v.rig), this.kit.loadouts.dress.hats(v.rig)));
  }

  /**
   * Weapon models (glTF) that replace the placeholder box pistols in hands, holsters, the FPP
   * viewmodel and the hands of imported characters. Characters on screen are re-armed.
   */
  setWeaponModels(manifest: WeaponManifest): void {
    this.kit.setWeaponModels(manifest);
    for (const lying of [this.dropped, this.fallen]) lying.redress((holder, look) => this.kit.redress(holder, look));
  }

  /** What a character wears and carries (ADR-0015): weapons in hand, holster and on the back, garment add-ons. */
  setAppearance(id: EntityId, appearance: AppearanceDescriptor): void {
    const v = this.views.get(id);
    if (!v || !v.rig.aiming) return;
    this.kit.arm(id, v.rig, v.name, appearance);
    // Made dead (a load, a chunk back): no weapon in the dead hand, it lies beside the body.
    if (v.transform.dead) layWeapon(v.rig, this.deaths.corpses.of(v.rig), this.kit, this.dropped);
  }

  /** Imported character models (models/manifest.json); characters on screen are dressed too. */
  setCharacterModels(manifest: CharacterModelManifest): void {
    this.models.setManifest(manifest);
    this.kit.setViewArms(manifest.heroine);
    for (const v of this.views.values()) if (!this.models.of(v.rig)) this.models.dress(v.rig, v.model, v.name);
  }

  /** The models the loading screen waits for, and those that load once the game is on screen. */
  get modelLoading(): ModelLoading {
    return {
      start: () => [...this.models.preload([...this.views.values()].map((v) => v.model)), ...this.kit.preload()],
      clothes: () => {
        const rigs = [...this.views.values()].map((v) => v.rig);
        return () => rigs.some((rig) => this.models.garmentComing(rig));
      },
      rest: (live) => this.models.prefetch(live),
      loaded: () => this.models.loadedFiles(),
      meshes: () => this.library.templateMeshes(),
      textures: () => this.library.loadedTextures(),
    };
  }
}
