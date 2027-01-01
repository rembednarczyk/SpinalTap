import { type AbstractMesh, Ray, type Scene, Vector3 } from "../babylon";
import type { CameraOccluder } from "../camera/camera-rig";
import type { WallProbe } from "./body-lay";

/** How far round a place its blockers are kept for the frame (m): the longest ray of a fall and the furthest a body is moved. */
const ABOUT = 4;

/**
 * Walls for a lying body (G-458): the scene's blockers (the props' boxes, as for the TPP camera)
 * and the simulation's own ray through its solids, the map's buildings, the street furniture and
 * the terrain (`ray`, handed over by the app as the camera's occluder is). The nearer of the two;
 * null when neither is within `max`. A body asks for some hundred short rays round one place in a
 * frame (G-1152): the blockers about it are looked out of the scene's meshes once for all of them.
 */
export const wallProbe = (scene: Scene, isBlocker: (mesh: AbstractMesh) => boolean, ray: () => CameraOccluder | null): WallProbe => {
  let [about, frame, near] = [Vector3.Zero(), -1, [] as AbstractMesh[]];
  /** The blockers a ray from `at` of up to `max` may meet. */
  const round = (at: Vector3, max: number): AbstractMesh[] => {
    if (frame === scene.getFrameId() && Vector3.Distance(at, about) + max <= ABOUT) return near;
    const within = Math.max(ABOUT, max);
    const met = scene.meshes.filter((m) => {
      if (!isBlocker(m)) return false;
      m.computeWorldMatrix();
      const { centerWorld, radiusWorld } = m.getBoundingInfo().boundingSphere;
      return Vector3.Distance(centerWorld, at) <= radiusWorld + within;
    });
    // The ray down to the ground under a fall meets half a street: its own, or every short one after it went over all of them.
    if (max <= ABOUT) [about, frame, near] = [at, scene.getFrameId(), met];
    return met;
  };
  return (origin, dir, max) => {
    const at = new Vector3(origin.x, origin.y, origin.z);
    const pick = new Ray(at, new Vector3(dir.x, dir.y, dir.z), max);
    let nearest = ray()?.(origin, dir, max) ?? null;
    for (const m of round(at, max)) {
      const hit = pick.intersectsMesh(m);
      if (hit.hit && hit.distance <= max && (nearest === null || hit.distance < nearest)) nearest = hit.distance;
    }
    return nearest;
  };
};
