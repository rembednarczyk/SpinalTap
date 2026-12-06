import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { type CarAct, type CarPose, type Transform, driverSeat, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Scene, Vector3 } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { type CharacterDescriptor, CharacterViews } from "../src/renderer/character-views";
import { BODY_CLIPS } from "../src/renderer/clips/body-clips.generated";

/*
 * G-1129: out of the car by the left door the figure stood about 1.2 m to her own left of where the
 * simulation (and the camera over her shoulder) has her. The exit clip carries her hips out of the door
 * on the rig's body (`poseAtCar`), and on foot nothing set the body's x back: the TPP camera looked
 * past her shoulder from the side. Once off the car the hips stand over the figure's root again, as a
 * figure's that never sat in one (`neverSat`).
 * The car stands at the origin heading +Z, its driver's door on its left (-X).
 */

const SEAT = driverSeat(vehicleSpec("sedan"));
const ID = 1;

const views = (): { scene: Scene; views: CharacterViews } => {
  const scene = new Scene(new NullEngine());
  const v = new CharacterViews({
    scene,
    materials: new ToonMaterials(scene),
    shadow: { addCaster: () => undefined } as unknown as MoonShadow,
    camera: { camera: { position: new Vector3(0, 1.6, -4) }, handsBusy: false, setHeldWeapon: () => undefined, setPlaceholders: () => undefined } as unknown as CameraRig,
    cameraTarget: () => ID,
    lift: () => 0,
  });
  return { scene, views: v };
};

/** The figure's hips off its root, sideways and along its facing, in metres (the root heads +Z, so the world's x and z). */
const hipsOffRoot = (scene: Scene): { x: number; z: number } => {
  const root = scene.getTransformNodeByName(`e${ID}`) ?? scene.getMeshByName(`e${ID}`);
  const body = scene.getTransformNodeByName(`e${ID}-body`) ?? scene.getMeshByName(`e${ID}-body`);
  const r = root!.computeWorldMatrix(true).getTranslation();
  const b = body!.computeWorldMatrix(true).getTranslation();
  return { x: b.x - r.x, z: b.z - r.z };
};

/** Plays `act` at the car to its end, then stands her where the simulation puts her on foot and steps a few frames. */
const offAfter = (act: CarAct, length: number, out: { x: number; z: number }): { x: number; z: number } => {
  const { scene, views: v } = views();
  const pose = (t: number): CarPose => ({ act, t, yaw: 0, seat: SEAT, floor: 0 });
  const seated = (t: number): Transform => ({ position: { x: SEAT.x, y: 0, z: SEAT.z }, yaw: 0, pitch: 0, speed: 0, car: pose(t) });
  v.spawn(ID, { kind: "heroine" } as CharacterDescriptor, seated(0));
  for (let t = 0; t <= length; t += 1 / 30) {
    v.move(ID, seated(t));
    v.update(1 / 30);
  }
  const standing: Transform = { position: { x: out.x, y: 0, z: out.z }, yaw: 0, pitch: 0, speed: 0 };
  v.move(ID, standing);
  for (let i = 0; i < 3; i++) v.update(1 / 30);
  return hipsOffRoot(scene);
};

/** The same figure that never sat in a car, standing at the same spot. */
const neverSat = (): { x: number; z: number } => {
  const { scene, views: v } = views();
  v.spawn(ID, { kind: "heroine" } as CharacterDescriptor, { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 });
  for (let i = 0; i < 3; i++) v.update(1 / 30);
  return hipsOffRoot(scene);
};

describe("off the car the figure stands where the simulation has her (G-1129)", () => {
  it("out of the driver's door: the clip's hips go back over the root", () => {
    const off = offAfter("exit", BODY_CLIPS.carExit.cycle, { x: SEAT.x - 1.23, z: SEAT.z });
    const rest = neverSat();
    expect(Math.hypot(off.x - rest.x, off.z - rest.z)).toBeLessThan(0.05);
  });

  it("a driver pulled out: the same", () => {
    const off = offAfter("pulled", 3.6, { x: SEAT.x - 1.2, z: SEAT.z });
    const rest = neverSat();
    expect(Math.hypot(off.x - rest.x, off.z - rest.z)).toBeLessThan(0.05);
  });
});
