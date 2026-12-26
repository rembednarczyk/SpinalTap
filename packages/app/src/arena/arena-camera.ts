import { FOV_ASPECT_RANGE, type Vec3, degToRad, horizontalFovOf } from "@seki/core";
import { arenaPoint } from "./place";
import type { Situation } from "./situations";

export const ARENA_VIEWS = ["bok", "przod"] as const;
/** From the side, and from the front. */
export type ArenaView = (typeof ARENA_VIEWS)[number];

/** Where a view's camera stands: by default round her, turning as she does. */
export interface Shot {
  /** Metres from what it looks at. */
  readonly distance: number;
  /** How far ahead of her that is. */
  readonly ahead: number;
  /** The camera's angle off her facing, radians; positive to her right. */
  readonly turn: number;
  /** A spot of the arena it looks at in her place. */
  readonly at?: { readonly x: number; readonly z: number };
  /** A facing in place of hers: she turns about, the camera does not. */
  readonly yaw?: number;
}

/** Angle of the cameras from the bottom of the picture to its top: a long lens, so the figure near the edge keeps its shape. */
export const ARENA_FOV_DEG = 30;
/**
 * The rig's angle across for it, in a window of `aspect`: a figure is as big in the picture whatever the window's shape,
 * and smaller only in one too narrow for the situation, whose picture is `wide` times as wide as high.
 */
export const arenaFov = (aspect: number, wide: number): number => {
  const vertical = 2 * Math.atan(Math.tan(degToRad(ARENA_FOV_DEG) / 2) * Math.max(1, wide / aspect));
  return horizontalFovOf(vertical, Math.min(FOV_ASPECT_RANGE[1], Math.max(FOV_ASPECT_RANGE[0], aspect)));
};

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
 * Where a camera of the arena stands and what it looks at, for her at `her` facing `facing`; `floorAt` gives the ground's
 * height at a point. On a flight of steps up the one ahead of her rises until no step hides her feet; one on a spot
 * of the arena stands level, and a wall in front of it stays there.
 */
export const arenaEye = (shot: Shot, her: Vec3, facing: number, floorAt: (x: number, z: number) => number): { readonly eye: Vec3; readonly target: Vec3 } => {
  const { distance } = shot;
  const at = shot.at ? arenaPoint(shot.at.x, 0, shot.at.z) : her;
  const yaw = shot.yaw ?? facing;
  const angle = yaw + shot.turn;
  const target = { x: at.x + Math.sin(yaw) * shot.ahead, y: at.y + AIM_Y, z: at.z + Math.cos(yaw) * shot.ahead };
  const point = (s: number) => [target.x + Math.sin(angle) * s, target.z + Math.cos(angle) * s] as const;
  let slope = 0;
  for (let i = 0; !shot.at && STEP_DEEP + i * STRIDE < distance; i++) {
    const s = STEP_DEEP + i * STRIDE;
    const over = floorAt(...point(s)) - at.y - ANKLE_Y;
    if (over > 0) slope = Math.max(slope, (over + STEP_HIGH) / s);
  }
  const [x, z] = point(distance);
  return { eye: { x, y: Math.max(target.y, floorAt(x, z) + EYE_CLEAR, at.y + ANKLE_Y + slope * distance), z }, target };
};

/** The camera of a situation's `view` now. */
export const situationEye = (s: Situation, view: ArenaView, her: { readonly position: Vec3; readonly yaw: number }, floorAt: (x: number, z: number) => number) =>
  arenaEye(s.camera[view], her.position, her.yaw, floorAt);
