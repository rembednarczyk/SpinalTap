import type { Vec3 } from "@seki/core";
import type { Situation } from "./situations";

export const ARENA_VIEWS = ["bok", "przod"] as const;
/** From her side, and from ahead of her. */
export type ArenaView = (typeof ARENA_VIEWS)[number];

/** Horizontal angle of the cameras at 16:9: a long lens, so the figure near the edge keeps its shape. */
export const ARENA_FOV_DEG = 45;
/** What the cameras look at over her feet: a little over the middle of her, room for a jump and for the ground. */
const AIM_Y = 0.95;
/** The eye over the ground it stands on, for the front camera up a flight of steps. */
const EYE_CLEAR = 0.9;

/**
 * Where a camera of the arena stands and what it looks at, for her at `at` facing `yaw`; `floorAt` gives the ground's
 * height under the eye. The side camera is on her right, so she goes to the right of the picture.
 */
export const arenaEye = (view: ArenaView, at: Vec3, yaw: number, camera: Situation["camera"], floorAt: (x: number, z: number) => number): { readonly eye: Vec3; readonly target: Vec3 } => {
  const angle = view === "bok" ? yaw + Math.PI / 2 : yaw + camera.frontTurn;
  const target = { x: at.x + Math.sin(yaw) * camera.ahead, y: at.y + AIM_Y, z: at.z + Math.cos(yaw) * camera.ahead };
  const [x, z] = [target.x + Math.sin(angle) * camera.distance, target.z + Math.cos(angle) * camera.distance];
  return { eye: { x, y: Math.max(target.y, floorAt(x, z) + EYE_CLEAR), z }, target };
};
