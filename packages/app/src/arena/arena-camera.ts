import { FOV_ASPECT_RANGE, type Vec3, degToRad, horizontalFovOf } from "@seki/core";
import type { Situation } from "./situations";

export const ARENA_VIEWS = ["bok", "przod"] as const;
/** From her side, and from ahead of her. */
export type ArenaView = (typeof ARENA_VIEWS)[number];

/** Angle of the cameras from the bottom of the picture to its top: a long lens, so the figure near the edge keeps its shape. */
export const ARENA_FOV_DEG = 30;
/** The rig's angle across for it, in a window of `aspect`: a figure is as big in the picture whatever the window's shape. */
export const arenaFov = (aspect: number): number => horizontalFovOf(degToRad(ARENA_FOV_DEG), Math.min(FOV_ASPECT_RANGE[1], Math.max(FOV_ASPECT_RANGE[0], aspect)));

/** What the cameras look at over her feet: a little over the middle of her, room for a jump and for the ground. */
const AIM_Y = 0.95;
/** The eye over the ground it stands on. */
const EYE_CLEAR = 0.9;
/** The front camera sees her from the ankles up over the ground between: from the step ahead of her on, every so many metres. */
const ANKLE_Y = 0.1;
const STEP_DEEP = 0.5;
const STRIDE = 0.1;
/** A flight of steps is a slope to a ray, and is drawn up to a step's height over it. */
const STEP_HIGH = 0.25;

/**
 * Where a camera of the arena stands and what it looks at, for her at `at` facing `yaw`; `floorAt` gives the ground's
 * height at a point. The side camera is on her right, so she goes to the right of the picture. On a flight of steps up
 * the one ahead of her rises until no step hides her feet.
 */
export const arenaEye = (view: ArenaView, at: Vec3, yaw: number, camera: Situation["camera"], floorAt: (x: number, z: number) => number): { readonly eye: Vec3; readonly target: Vec3 } => {
  const { distance } = camera;
  const angle = view === "bok" ? yaw + Math.PI / 2 : yaw + camera.frontTurn;
  const target = { x: at.x + Math.sin(yaw) * camera.ahead, y: at.y + AIM_Y, z: at.z + Math.cos(yaw) * camera.ahead };
  const point = (s: number) => [target.x + Math.sin(angle) * s, target.z + Math.cos(angle) * s] as const;
  let slope = 0;
  for (let i = 0; STEP_DEEP + i * STRIDE < distance; i++) {
    const s = STEP_DEEP + i * STRIDE;
    const over = floorAt(...point(s)) - at.y - ANKLE_Y;
    if (over > 0) slope = Math.max(slope, (over + STEP_HIGH) / s);
  }
  const [x, z] = point(distance);
  return { eye: { x, y: Math.max(target.y, floorAt(x, z) + EYE_CLEAR, at.y + ANKLE_Y + slope * distance), z }, target };
};
