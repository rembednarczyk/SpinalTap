import { CarChaseView } from "./car-chase";
import { type AbstractMesh, FreeCamera, MeshBuilder, Ray, type Scene, TransformNode, Vector3 } from "../babylon";
import { type CameraMode, FOV_REFERENCE_ASPECT, type MeleeMove, type Transform, type Vec3, type WeaponLook, degToRad, directionFromAngles, verticalFov } from "@seki/core";
import { TPP_HEIGHT_OFFSET, TPP_SHOULDER_OFFSET, eyeHeightAt } from "@seki/sim";
import { applyOutline } from "../npr/outline";
import type { ToonMaterials } from "../npr/toon-material";
import { BodyFade, bodyFadeTarget, figureHeightAt } from "./body-fade";
import { ChokeArms } from "./choke-arms";
import { endsSwing } from "../renderer/clips/move-clips";
import { type ReloadMotion, beginReload, reloadDown, reloadReach, tickReload } from "../renderer/reload-motion";
import { dodgeEye } from "./view-kick";
import { ViewMelee } from "./view-melee";
import type { ViewArms, ViewArmsFrame } from "./view-arms";
import { type ViewmodelPose, fitPose, STOWED, stowedAt, turnedAt, viewmodelPose, viewmodelScale, viewmodelView } from "./viewmodel-poses";
import { buildViewmodelProps } from "./viewmodel-props";

/** Over-the-shoulder distance behind the pivot (ADR-0049: 2.7 m before). */
const TPP_DISTANCE = 2.2;
/** The chase camera behind a car (ADR-0097 §3): its distance and the eye's height over the car's floor (m). */
const CAR_DISTANCE = 6.5;
const CAR_EYE = 1.9;
const WALL_MARGIN = 0.25;

const BLEND_SPEED = 6;
/** Horizontal field of view from the hip by default (ADR-0049); the settings change it. */
export const DEFAULT_HORIZONTAL_FOV = degToRad(80);
/** Vertical field of view from the hip at 16:9 (the HUD calibrates the crosshair against the same numbers). */
export const BASE_FOV = verticalFov(DEFAULT_HORIZONTAL_FOV, FOV_REFERENCE_ASPECT);
/** Sprint widens the view by this share; eased in and out. */
const SPRINT_WIDEN = 0.1;
/** How much closer the TPP camera comes over the shoulder at full aim. */
const TPP_ADS_PULL = 0.45;
/** FPP melee guard: the weapon across the view, a little left of centre. */
const VIEWMODEL_GUARD = { x: 0.08, y: -0.12, z: 0.5 } as const;

/** Field of view for an aim of 0..1 with a weapon zooming by `zoom` at full aim. */
export const aimedFov = (aim: number, zoom: number, base: number = BASE_FOV): number => base * (1 + (zoom - 1) * Math.min(1, Math.max(0, aim)));

/**
 * Look speed multiplier for a field of view: zoomed in, the same hand movement turns the view
 * less, so the crosshair moves as far across the screen as from the hip.
 */
export const lookScaleFor = (fov: number, base: number = BASE_FOV): number => Math.tan(fov / 2) / Math.tan(base / 2);

/**
 * Distance along a ray to the first static geometry of the world (ADR-0045), or null within
 * `maxDist`: the camera's view of what the scene's meshes do not stand for (the map's buildings
 * and the terrain live in the simulation). The app supplies it; the camera only asks.
 */
export type CameraOccluder = (origin: Vec3, dir: Vec3, maxDist: number) => number | null;

const smooth = (t: number): number => t * t * (3 - 2 * t);

export { type ViewOffset, viewSwingOffset } from "./view-melee";

/**
 * One camera over one character rig, in two modes. FPP sits in the head and shows a weapon
 * viewmodel; TPP orbits behind the shoulder on the aim ray and is pulled in when a wall is
 * between the shoulder and the desired camera position.
 */
/** The FPP camera `wake.weight` of the way from the standing eye (`pos`, `yaw`, `pitch`) to the waking head's. */
const placeWakeEye = (camera: FreeCamera, wake: NonNullable<CameraRig["wakeEye"]>, pos: Vector3, yaw: number, pitch: number): void => {
  const w = wake.weight;
  camera.position.copyFrom(Vector3.Lerp(pos, wake.eye, w));
  const l = wake.look;
  const lookPitch = -Math.atan2(l.y, Math.hypot(l.x, l.z));
  const dy = Math.atan2(l.x, l.z) - yaw;
  camera.rotation.set(pitch + (lookPitch - pitch) * w, yaw + Math.atan2(Math.sin(dy), Math.cos(dy)) * w, 0);
};

export class CameraRig {
  readonly camera: FreeCamera;
  /**
   * The viewmodel's space under the camera, scaled across the view so that the weapon and the
   * hands are drawn with their own field of view (`viewmodelView`), whatever the camera's.
   */
  readonly viewSpace: TransformNode;
  private readonly viewmodel: TransformNode;
  private mode: CameraMode = "FPP";
  /** 0 = FPP, 1 = TPP; animated for a smooth switch. */
  private blend = 0;
  private currentDistance = 0;
  private recoil = 0;
  private shakeAmount = 0;
  private bobPhase = 0;
  /** Sprint widening of the FOV as a share, eased; the aim zoom follows the simulation exactly. */
  private sprintFov = 0;
  /**
   * Hip field of view from the settings, horizontal and in radians (ADR-0049). The camera turns
   * it into a vertical angle for the screen's proportions; aiming and sprint work from that.
   */
  horizontalFov = DEFAULT_HORIZONTAL_FOV;
  /** Walking bob, hit shake and the sprint widening; off for players prone to motion sickness. */
  cameraMotion = true;
  /** The FPP melee viewmodel's guard and swing. */
  /** The FPP melee viewmodel's state; the effects reach it for a parry of the fists (ADR-0125 etap 3b, `ViewMelee.parry`). */
  readonly meleeView = new ViewMelee();
  /** Behind the car she drives, after PodRcr's chase view (ADR-0097). */
  private readonly carChase: CarChaseView;
  private ads = 0;
  private readonly gunHolder: TransformNode;
  private readonly meleeHolder: TransformNode;
  private meleeLook: WeaponLook | null = null;
  private meleeMesh: AbstractMesh | null = null;
  /** The stand-in shape of the melee weapon shows until its model is mounted. */
  private meleePlaceholder = true;
  /** Hip and aimed positions of the gun in hand (G-282). */
  private pose: ViewmodelPose = viewmodelPose(null);
  private readonly materials: ToonMaterials;
  private readonly placeholderGun: AbstractMesh;
  /** The procedural forearm, until Seki's own arms (`arms`) are there. */
  private readonly propArm: readonly AbstractMesh[];
  /** Seki's model arms in first person (`FppHands`), posed after the viewmodel; null keeps the procedural forearm. */
  arms: ViewArms | null = null;
  private look: WeaponLook | null = null;
  /** The fixed camera (`setReferenceView`), null while it follows the character; the renderer builds the city round it (G-1121). */
  reference: { readonly position: Vector3; readonly target: Vector3 } | null = null;
  private occluder: CameraOccluder | null = null;
  /**
   * Both of the player's hands are taken (a body on the shoulder, G-459): the weapon drops out of
   * the FPP view as on a ladder. A takedown grab does it from the transform's `grab`.
   */
  handsBusy = false;
  /** The forearms on a grabbed target's neck in first person (ADR-0075). */
  private readonly chokeArms: ChokeArms;
  onBodyVisibility: (visible: boolean) => void = () => {};
  /** Halftone fade of the player's figure when it is in the way of the TPP view (G-275). */
  readonly bodyFade = new BodyFade();
  /**
   * The TPP camera looks over the left shoulder (G-275). It changes at once, with the side in the
   * input frame the simulation shoots from: an eased swing left the crosshair off the shot line.
   */
  leftShoulder = false;

  constructor(
    private readonly scene: Scene,
    materials: ToonMaterials,
    private readonly isBlocker: (mesh: AbstractMesh) => boolean,
  ) {
    this.camera = new FreeCamera("main-camera", new Vector3(0, 1.6, 0), scene);
    this.carChase = new CarChaseView(scene, isBlocker, () => this.occluder);
    this.camera.minZ = 0.04;
    this.camera.maxZ = 320;
    this.camera.fov = BASE_FOV;
    this.materials = materials;
    this.camera.inputs.clear();
    // Babylon otherwise re-derives the up vector only when `rotation.z` changes and keeps it
    // between such frames: a roll from the hit shake or the metro car then leaves the old
    // yaw's and pitch's up behind, and every later turn rolls the view about it (G-279).
    this.camera.updateUpVectorFromRotation = true;
    scene.activeCamera = this.camera;

    this.viewSpace = new TransformNode("vm-space", scene);
    this.viewSpace.parent = this.camera;
    this.viewmodel = new TransformNode("viewmodel", scene);
    this.viewmodel.parent = this.viewSpace;
    // The gun (box or model) and the melee weapon hang under their own holders, one shown at a time.
    this.gunHolder = new TransformNode("vm-gun-holder", scene);
    this.gunHolder.parent = this.viewmodel;
    this.meleeHolder = new TransformNode("vm-melee-holder", scene);
    this.meleeHolder.parent = this.viewmodel;
    this.meleeHolder.setEnabled(false);
    const props = buildViewmodelProps(scene, materials, this.viewmodel, this.gunHolder);
    this.propArm = props.arm;
    this.placeholderGun = props.gun;
    this.viewmodel.position.set(this.pose.hip.x, this.pose.hip.y, this.pose.hip.z);
    this.chokeArms = new ChokeArms(scene, materials, this.camera);
  }

  /** Node a weapon model is mounted under in the FPP viewmodel. */
  get weaponMount(): TransformNode {
    return this.gunHolder;
  }

  /** Node a baton or blade model is mounted under in the FPP viewmodel: it swings and guards. */
  get meleeMount(): TransformNode {
    return this.meleeHolder;
  }

  /** Current look speed multiplier from the aim zoom (ADR-0019); 1 from the hip. */
  get lookScale(): number {
    return lookScaleFor(this.camera.fov, this.hipFov);
  }

  /** How far the FPP viewmodel was aimed in its last frame: 0 from the hip .. 1 aimed down sights. */
  get viewAim(): number {
    return this.ads;
  }

  /** Vertical field of view from the hip on the current screen (radians). */
  get hipFov(): number {
    return verticalFov(this.horizontalFov, this.scene.getEngine().getAspectRatio(this.camera));
  }

  /**
   * The weapon in the player's hand: a melee look shows the baton or blade in the viewmodel
   * instead of the gun; anything else shows the gun. `empty`: the hand holds nothing (Seki
   * before Kaito's pistol), so the viewmodel stays out of view as if holstered.
   */
  setHeldWeapon(look: WeaponLook | null, empty = false): void {
    this.emptyHand = empty;
    const melee = look === "baton" || look === "blade";
    // Bare fists (ADR-0125) guard and punch as melee, with nothing in the hand.
    const fists = look === "fists";
    this.meleeView.held = melee || fists;
    this.meleeView.fists = fists;
    this.look = look;
    this.pose = viewmodelPose(look);
    this.gunHolder.setEnabled(!melee && !fists);
    this.meleeHolder.setEnabled(melee);
    if (!melee || look === this.meleeLook) return;
    this.meleeLook = look;
    this.meleeMesh?.dispose();
    // The weapon rises from the fist, tip up and forward.
    const length = look === "blade" ? 0.58 : 0.42;
    const mesh = MeshBuilder.CreateBox(`vm-${look}`, { width: look === "blade" ? 0.012 : 0.026, height: length, depth: look === "blade" ? 0.04 : 0.026 }, this.scene);
    mesh.material = this.materials.get("gun");
    mesh.parent = this.meleeHolder;
    mesh.position.set(0, length / 2 - 0.02, 0.02);
    mesh.rotation.x = 0.55;
    mesh.isPickable = false;
    applyOutline(mesh, 0.004);
    mesh.setEnabled(this.meleePlaceholder);
    this.meleeMesh = mesh;
  }

  /** Plays the FPP melee swing, timed like the simulation's (ADR-0019). */
  startSwing(strike: number, windup: number, recovery: number, move?: MeleeMove): void {
    this.meleeView.start(strike, windup, recovery, move);
  }

  /**
   * Stand-ins shown while the weapon in hand has no model mounted: the box pistol (G-282) and
   * the baton or blade shape.
   */
  setPlaceholders(shown: { readonly gun: boolean; readonly melee: boolean }): void {
    this.placeholderGun.setEnabled(shown.gun);
    this.meleePlaceholder = shown.melee;
    this.meleeMesh?.setEnabled(shown.melee);
  }

  /** What else stops the TPP camera besides the scene's blockers (null: the blockers alone). */
  setOccluder(occluder: CameraOccluder | null): void {
    this.occluder = occluder;
  }

  setMode(mode: CameraMode): void {
    this.mode = mode;
  }

  getMode(): CameraMode {
    return this.mode;
  }

  /** Fixed camera for the title backdrop and reference snapshots; null returns to the character. */
  setReferenceView(position: Vec3 | null, target?: Vec3): void {
    this.reference =
      position && target ? { position: new Vector3(position.x, position.y, position.z), target: new Vector3(target.x, target.y, target.z) } : null;
  }

  /** World position of the viewmodel muzzle, used as the tracer start in FPP. */
  muzzlePosition(): Vector3 | null {
    if (this.blend > 0.5 || this.reference) return null;
    this.viewmodel.computeWorldMatrix(true);
    const m = this.pose.muzzle;
    return Vector3.TransformCoordinates(new Vector3(m.x, m.y, m.z), this.viewmodel.getWorldMatrix());
  }

  kick(): void {
    this.recoil = 1;
    // A shot cuts a reload short (a shotgun with a round in fires mid-reload).
    this.reload.reload = 0;
  }

  private weaponDrawn = true;
  /** Nothing in the hand (`setHeldWeapon`): the viewmodel stays out of view. */
  private emptyHand = false;
  /** 0 holstered (viewmodel out of view) .. 1 drawn; eased towards `weaponDrawn`. */
  private draw = 1;
  /** The next update puts `draw` at its target at once (`setWeaponDrawn` with `instant`, G-1324). */
  private snapDraw = false;

  private readonly reload: ReloadMotion = { reload: 0, reloadTotal: 0, reloadRound: false, reloadHold: 0 };

  /** Plays the FPP reload: the weapon dips and rolls in for `seconds`. */
  startReload(seconds: number, perRound = false): void {
    beginReload(this.reload, seconds, perRound);
  }

  /** Holster or draw the FPP weapon; the viewmodel drops out of view or comes back up, at once if `instant` (G-1324). */
  setWeaponDrawn(drawn: boolean, instant = false): void {
    this.weaponDrawn = drawn;
    // Settled by the next update, to what it would ease to: an empty hand or a ladder shows nothing even then.
    if (instant) this.snapDraw = true;
  }

  /** Short camera shake, e.g. when the player is hit. */
  shake(amount: number): void {
    this.shakeAmount = Math.min(1, this.shakeAmount + amount);
  }

  /**
   * Seki's arms follow the viewmodel; while they are drawn the procedural forearms hide. They hang
   * in the viewmodel's space; the choke arms, placed in the camera's, are read into it.
   */
  private poseArms(frame: ViewArmsFrame | null): void {
    const k = this.viewSpace.scaling.x;
    const into = (f: { readonly elbow: Vector3; readonly dir: Vector3 }) => ({
      elbow: new Vector3(f.elbow.x / k, f.elbow.y / k, f.elbow.z),
      dir: new Vector3(f.dir.x / k, f.dir.y / k, f.dir.z).normalize(),
    });
    const choke = frame?.choke && k !== 1 ? { right: into(frame.choke.right), left: into(frame.choke.left) } : (frame?.choke ?? null);
    const model = this.arms?.pose(frame ? { ...frame, choke } : null) ?? false;
    for (const m of this.propArm) if (m.isEnabled(false) === model) m.setEnabled(!model);
    this.chokeArms.showProps(!model);
  }

  /**
   * The FPP eye held on the player's head while she wakes (decision of 17.12): where it is and where it
   * looks (world), `weight` of the way from the standing eye; null the rest of the time.
   */
  wakeEye: { readonly eye: Vector3; readonly look: Vector3; readonly weight: number } | null = null;

  update(target: Transform | null, dt: number): void {
    if (this.reference) {
      this.camera.position.copyFrom(this.reference.position);
      this.camera.setTarget(this.reference.target);
      // The reference frame and the title backdrop see what the player sees from the hip.
      this.camera.fov = this.hipFov;
      this.viewmodel.setEnabled(false);
      this.ads = 0;
      this.chokeArms.update(false, undefined, dt);
      this.poseArms(null);
      this.onBodyVisibility(true);
      this.bodyFade.update(0, 1);
      return;
    }
    if (!target) return;
    // At the wheel (ADR-0097 §3) the camera chases the car from behind, whatever the mode on foot.
    const seat = target.seat === "driver";
    const goal = this.mode === "TPP" || seat ? 1 : 0;
    this.blend += Math.sign(goal - this.blend) * Math.min(Math.abs(goal - this.blend), dt * BLEND_SPEED);
    this.recoil = Math.max(0, this.recoil - dt * 9);

    const { position: p, yaw, pitch } = target;
    const dir = directionFromAngles(yaw, pitch);
    // Aiming down sights (ADR-0019): the zoom follows the simulation's eased aim exactly, so the
    // HUD crosshair (which uses the same numbers) stays calibrated.
    const aim = Math.min(1, Math.max(0, target.aim ?? 0));
    // In a takedown grab the forearms come up on the target's neck and the eye goes with her figure.
    this.chokeArms.update(this.blend < 0.35, target.grab, dt);
    const { crouch, side: grabSide } = this.chokeArms.eye(target.crouch ?? 0);
    // Same curve as the simulation's aim origin, so the crosshair stays exact while crouching.
    const beside = grabSide * (1 - this.blend);
    const eye = new Vector3(p.x + Math.cos(yaw) * beside, p.y + (seat ? CAR_EYE : eyeHeightAt(crouch)), p.z - Math.sin(yaw) * beside);
    const side = seat ? 0 : this.leftShoulder ? -TPP_SHOULDER_OFFSET : TPP_SHOULDER_OFFSET;
    const shoulder = eye.add(new Vector3(Math.cos(yaw) * side, TPP_HEIGHT_OFFSET, -Math.sin(yaw) * side).scale(this.blend));
    const back = new Vector3(-dir.x, -dir.y, -dir.z);
    const adsFov = aimedFov(aim, target.aimZoom ?? 1, this.hipFov);
    let distance = (seat ? CAR_DISTANCE : TPP_DISTANCE) * this.blend * (1 - TPP_ADS_PULL * smooth(aim));
    if (distance > 0.01) {
      const hit = this.scene.pickWithRay(new Ray(shoulder, back, distance + WALL_MARGIN), this.isBlocker);
      if (hit?.hit) distance = Math.max(0.2, Math.min(distance, hit.distance - WALL_MARGIN));
      // Buildings and the terrain of the map (ADR-0045): the simulation's own ray.
      const t = this.occluder?.({ x: shoulder.x, y: shoulder.y, z: shoulder.z }, { x: back.x, y: back.y, z: back.z }, distance + WALL_MARGIN) ?? null;
      if (t !== null) distance = Math.max(0.2, Math.min(distance, t - WALL_MARGIN));
    }
    // Pull in immediately, ease back out.
    this.currentDistance = distance < this.currentDistance ? distance : this.currentDistance + (distance - this.currentDistance) * Math.min(1, dt * 8);

    // Walking bob (FPP only), sprint FOV widening, hit shake.
    const moving = Math.min(1, target.speed / 4.2);
    this.bobPhase += dt * (6 + target.speed * 1.6) * (moving > 0.05 ? 1 : 0);
    // Aimed in, the walk barely moves the view.
    const motion = this.cameraMotion ? 1 : 0;
    const bob = (1 - this.blend) * moving * (1 - 0.8 * aim) * motion;
    const sprinting = target.speed > 5.2 ? motion : 0;
    this.sprintFov += (SPRINT_WIDEN * sprinting - this.sprintFov) * Math.min(1, dt * 6);
    this.camera.fov = adsFov * (1 + this.sprintFov);
    // The weapon keeps its own field of view: the zoom and the sprint change the world's alone.
    // Aiming down sights brings the gun to the centre with the sights on the eye line.
    const ads = this.meleeView.held ? 0 : smooth(aim);
    this.ads = ads;
    const view = viewmodelView(this.scene.getEngine().getAspectRatio(this.camera), DEFAULT_HORIZONTAL_FOV);
    const across = viewmodelScale(Math.tan(this.camera.fov / 2), view.hip + (view.aimed - view.hip) * ads);
    this.viewSpace.scaling.set(across, across, 1);
    this.shakeAmount = Math.max(0, this.shakeAmount - dt * 3);
    const sh = this.shakeAmount * this.shakeAmount * motion;
    const t = this.bobPhase;

    const pos = shoulder.add(back.scale(this.currentDistance));
    // A sidestep dodge ducks the eye and tips it to its side (ADR-0125 4b2a), a kick at a sprint takes it up, in first person only.
    const own = motion * (1 - this.blend);
    const duck = dodgeEye(target.moves?.dodge, own);
    pos.y += Math.abs(Math.sin(t)) * 0.035 * bob - duck.drop + this.meleeView.up * own;
    this.camera.position.copyFrom(pos);
    this.camera.rotation.set(
      pitch - this.recoil * 0.025 + Math.sin(t * 2) * 0.004 * bob + Math.sin(t * 37) * 0.03 * sh,
      yaw + Math.cos(t) * 0.005 * bob + Math.sin(t * 29 + 1.3) * 0.03 * sh,
      Math.sin(t * 23) * 0.02 * sh + duck.roll,
    );

    if (this.wakeEye && this.blend < 0.35) placeWakeEye(this.camera, this.wakeEye, pos, yaw, pitch);
    if (seat && target.car) this.carChase.place(this.camera, target.car, p, yaw, dt);
    else this.carChase.reset();

    const fpp = this.blend < 0.35;
    // On a ladder (and pulling up onto a ledge) both hands hold on: the weapon drops out of view
    // (ADR-0021); so it does with a body on the shoulder or in a takedown grab (G-459).
    const held = this.weaponDrawn && !this.emptyHand && target.climb === undefined && !this.handsBusy && target.grab === undefined ? 1 : 0;
    this.draw = this.snapDraw ? held : this.draw + Math.sign(held - this.draw) * Math.min(Math.abs(held - this.draw), dt / 0.35);
    this.snapDraw = false;
    tickReload(this.reload, dt);
    // Down and rolled in; loading rounds, it stays there and nudges in with each shell.
    const reloading = reloadDown(this.reload) * (this.reload.reloadRound ? 0.85 + 0.15 * reloadReach(this.reload) : 1);
    const out = this.pose.stowed ?? STOWED;
    const stowed = stowedAt(out, this.draw);
    const turned = turnedAt(out, this.draw);
    const away = stowed + reloading * 0.35;
    this.viewmodel.setEnabled(fpp && this.draw > 0.02);
    if (endsSwing(target)) this.meleeView.stop();
    const { guard, offset: sw } = this.meleeView.step(target.guard ?? 0, dt, target.air !== undefined);
    const zoomed = viewmodelScale(Math.tan(aimedFov(1, target.aimZoom ?? 1, this.hipFov) / 2), view.aimed);
    const { hip, ads: aimed } = fitPose(this.pose, view.hip, view.aimed, zoomed);
    const g = this.pose.guard ?? VIEWMODEL_GUARD;
    const base = { x: hip.x + (aimed.x - hip.x) * ads + (g.x - hip.x) * guard, y: hip.y + (aimed.y - hip.y) * ads + (g.y - hip.y) * guard, z: hip.z + (aimed.z - hip.z) * ads + (g.z - hip.z) * guard };
    // Weapon sways with the walk, sinks and tips down when put away, on the side it hangs (ADR-0132 E14j).
    this.viewmodel.position.x = base.x + Math.sin(t) * 0.012 * bob + stowed * out.right + sw.x;
    this.viewmodel.position.y = base.y - Math.abs(Math.cos(t)) * 0.01 * bob - away * out.down + sw.y;
    this.viewmodel.position.z = base.z - this.recoil * 0.035 * (1 - 0.5 * ads) + sw.z;
    // Aimed in, the kick goes straight back: tipping up, the muzzle would rise over the crosshair.
    this.viewmodel.rotation.x = -this.recoil * 0.25 * (1 - ads) + (turned + reloading * 0.35) * out.tip + sw.rx;
    this.viewmodel.rotation.y = sw.ry - (this.pose.yaw ?? 0) * (1 - ads);
    // The guard turns the weapon flat across the view.
    this.viewmodel.rotation.z = Math.sin(t) * 0.02 * bob + reloading * 0.7 + guard * 1.25 + turned * out.roll + sw.rz;
    this.poseArms({ viewmodel: this.viewmodel.isEnabled(false) ? this.viewmodel : null, look: this.look, aim: ads, choke: this.chokeArms.forearms(), fists: this.meleeView.fistsAt(this.viewmodel.position), kick: this.meleeView.kick() });
    // At the wheel her figure sits in the car, with the clip of driving (ADR-0097, clips of 21.11).
    // The chase camera stands metres off: the shoulder camera's place (pulled in by the car round her
    // seat) would fade her to dots while she gets in or out (user notes of 21.11).
    this.onBodyVisibility(seat || !fpp);
    this.bodyFade.update(fpp || seat ? 0 : bodyFadeTarget(pos, dir, p, figureHeightAt(crouch)), dt);
  }
}
