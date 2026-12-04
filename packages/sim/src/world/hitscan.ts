import type { CameraMode, EntityId, HitZone, Vec3 } from "@seki/core";
import type { World } from "miniplex";
import { type Aabb, rayAabb } from "./collision";
import { rayDecks } from "./deck";
import { type GroundField, groundOf } from "./ground";
import { solidIndexOf } from "./solid-index";
import { raySolidEntity, raySolidEntityHits } from "./solids";
import type { Entity } from "./components";
import { bodyHeightOf, crouchOf, rayHitboxes } from "./hitboxes";

export interface HitscanResult {
  readonly distance: number;
  readonly point: Vec3;
  readonly entity: Entity | null;
  /** Body part hit; null when the ray hit geometry or nothing. */
  readonly zone: HitZone | null;
}

/** Hitboxes reach a little outside the collision footprint (arms, knees while crouched). */
const BROAD_MARGIN = 0.12;

/** Box around every hitbox of a character, for a cheap early out. Lower while crouched. */
export const bodyAabb = (e: Entity): Aabb | null => {
  if (!e.body) return null;
  const r = e.body.radius + BROAD_MARGIN;
  return {
    min: { x: e.position.x - r, y: e.position.y, z: e.position.z - r },
    max: { x: e.position.x + r, y: e.position.y + bodyHeightOf(e), z: e.position.z + r },
  };
};

/**
 * Distance along a ray to the ground: the terrain, or a bridge's deck over it (G-071). The deck
 * is the floor for the feet (ADR-0053) and a slab for shots and sight, over it and under it.
 */
const groundRay = (ground: GroundField, origin: Vec3, dir: Vec3, maxDist: number): number | null => {
  const t = ground.rayHit(origin, dir, maxDist);
  if (!ground.hasTerrain || ground.bridges.length === 0) return t;
  return rayDecks(ground.bridges, origin, dir, t ?? maxDist, ground) ?? t;
};

/**
 * What a ray stands for, and so which solids let it through (collision channels, as Unreal's
 * Block/Ignore by channel: Pawn, Visibility, Camera, projectiles). Every solid stops a `body`'s
 * way; a `shot` passes a still figure (`bodyOnly`, G-1035); the `sight` of an eye passes a still
 * figure and a fence or a hedge (`sightThrough`, ADR-0077); the TPP `camera` passes a still figure
 * and the street furniture (`seeThrough`, ADR-0050). The terrain stops them all.
 */
export type RayChannel = "body" | "shot" | "sight" | "camera";

/** Does a ray of `channel` pass the solid `e`? */
const passes = (e: Entity, channel: RayChannel): boolean => {
  if (channel === "body") return false;
  if (e.bodyOnly) return true;
  return channel === "sight" ? !!e.sightThrough : channel === "camera" && !!e.seeThrough;
};

/**
 * Distance along a ray to the first static geometry: solids (boxes, slopes, prisms) and the
 * terrain (ADR-0043), or null within `maxDist`. Solids `channel` passes do not count.
 */
export const rayGeometry = (world: World<Entity>, origin: Vec3, dir: Vec3, maxDist: number, channel: RayChannel = "body"): number | null => {
  let best = maxDist;
  let hit = false;
  const end = { x: origin.x + dir.x * maxDist, y: 0, z: origin.z + dir.z * maxDist };
  // The nearest hit does not depend on the order: the index hands over the solids along the ray.
  for (const e of solidIndexOf(world).alongSegment(origin, end)) {
    if (passes(e, channel)) continue;
    const t = raySolidEntity(origin, dir, e, best);
    if (t !== null && t < best) {
      best = t;
      hit = true;
    }
  }
  const t = groundRay(groundOf(world), origin, dir, best);
  if (t !== null && t < best) return t;
  return hit ? best : null;
};

/** Casts a ray against static geometry and character bodies. Returns the nearest hit, or the ray end. */
export const hitscan = (world: World<Entity>, origin: Vec3, dir: Vec3, maxDist: number, ignore: EntityId): HitscanResult => {
  let best = rayGeometry(world, origin, dir, maxDist, "shot") ?? maxDist;
  let hitEntity: Entity | null = null;
  let zone: HitZone | null = null;
  for (const e of world.with("body", "health")) {
    if (e.id === ignore) continue;
    const box = bodyAabb(e);
    if (!box || rayAabb(origin, dir, box, best) === null) continue;
    const hit = rayHitboxes(e, origin, dir, best);
    if (hit && hit.distance < best) {
      best = hit.distance;
      hitEntity = e;
      zone = hit.zone;
    }
  }
  return {
    distance: best,
    entity: hitEntity,
    zone,
    point: { x: origin.x + dir.x * best, y: origin.y + dir.y * best, z: origin.z + dir.z * best },
  };
};

/**
 * True when nothing static (solids, and the terrain unless `terrain` is false) blocks the segment
 * between two points for a ray of `channel`. A walk's clearance keeps the `body`'s, a shot's line
 * is `clearShot`, the eye's `clearSight`.
 */
export const lineOfSight = (world: World<Entity>, from: Vec3, to: Vec3, terrain = true, channel: RayChannel = "body"): boolean => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dz = to.z - from.z;
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-6) return true;
  const dir = { x: dx / len, y: dy / len, z: dz / len };
  // Whether, not which: only the solids whose boxes the segment passes, not all of its box's (G-884).
  if (solidIndexOf(world).someAlongSegment(from, to, (e) => !passes(e, channel) && raySolidEntityHits(from, dir, e, len))) return false;
  return !terrain || groundRay(groundOf(world), from, dir, len) === null;
};

/** Does the eye at `from` see `to`: nothing static between but the fences and hedges (ADR-0077) and the still figures (G-1035)? */
export const clearSight = (world: World<Entity>, from: Vec3, to: Vec3): boolean => lineOfSight(world, from, to, true, "sight");

/** Would a shot from `from` reach `to`: nothing static between but the still figures (G-1035)? */
export const clearShot = (world: World<Entity>, from: Vec3, to: Vec3): boolean => lineOfSight(world, from, to, true, "shot");

/*
 * Eye heights over the feet, standing and fully crouched (m): one source for the lines of sight, the
 * shots and the cameras (ADR-0097, "Oczy Seki"). Pattern: a character's own eye heights in the
 * character controllers of engines (Unreal's `BaseEyeHeight` and `CrouchedEyeHeight` per pawn), here
 * per figure. The player's are her model's eyes (Seki 1.68 m, `seki.vrm` at scale 1.04: 1.50 m, and
 * 1.13 m in the crouch pose; `seki-eyes.test.ts` measures them); before 3.12 she was 1.88 m with
 * eyes at 1.62 m. Everyone else keeps the crowd's 1.62 m and 1.14 m (models 1.59-1.92 m tall).
 */
export const EYE_HEIGHT = 1.5;
export const CROUCH_EYE_HEIGHT = 1.13;
export const NPC_EYE_HEIGHT = 1.62;
export const NPC_CROUCH_EYE_HEIGHT = 1.14;
const CHEST_HEIGHT = 1.25;

/** Eye height for a crouch amount (0 standing .. 1 crouched): the player's, or with `player` false anyone else's. The camera uses the same curve. */
export const eyeHeightAt = (crouch: number, player = true): number => {
  const [standing, crouched] = player ? [EYE_HEIGHT, CROUCH_EYE_HEIGHT] : [NPC_EYE_HEIGHT, NPC_CROUCH_EYE_HEIGHT];
  return standing + (crouched - standing) * Math.min(1, Math.max(0, crouch));
};

export const eyeOf = (e: Entity): Vec3 => ({ x: e.position.x, y: e.position.y + eyeHeightAt(crouchOf(e), e.player === true), z: e.position.z });

/** Centre of the torso, where AI aims; lower while crouched. */
export const chestOf = (e: Entity): Vec3 => {
  const scale = e.body ? bodyHeightOf(e) / e.body.height : 1;
  return { x: e.position.x, y: e.position.y + CHEST_HEIGHT * scale, z: e.position.z };
};

/**
 * Over-the-shoulder offset of the TPP camera. The camera sits on the aim ray, so the crosshair
 * stays exact. At eye height, low over the right shoulder (ADR-0049; 0.12 m higher before).
 */
export const TPP_SHOULDER_OFFSET = 0.55;
export const TPP_HEIGHT_OFFSET = 0;

/** The camera's shoulder line: the eye in FPP, over the shoulder in TPP (the left one with `left`). */
export const aimOrigin = (e: Entity, mode: CameraMode, left = false): Vec3 => {
  const eye = eyeOf(e);
  if (mode === "FPP") return eye;
  const side = left ? -TPP_SHOULDER_OFFSET : TPP_SHOULDER_OFFSET;
  return {
    x: eye.x + Math.cos(e.yaw) * side,
    y: eye.y + TPP_HEIGHT_OFFSET,
    z: eye.z - Math.sin(e.yaw) * side,
  };
};

/** How far short of a wall between the eye and the shoulder a shot starts (m). */
const SHOT_CLEAR = 0.05;

/**
 * Where the player's shots start (G-961): the shoulder line (`aimOrigin`), but short of whatever stands between the eye
 * and it, so a shot fired with a wall on the shoulder's side starts in the shooter's own room, not past a thin wall in
 * the next one. Pattern: the muzzle obstruction check of third-person shooters (trace from the character to the
 * offset origin first, start where it stops).
 */
export const shotOrigin = (world: World<Entity>, e: Entity, mode: CameraMode, left = false): Vec3 => {
  const o = aimOrigin(e, mode, left);
  if (mode === "FPP") return o;
  const eye = eyeOf(e);
  const d = { x: o.x - eye.x, y: o.y - eye.y, z: o.z - eye.z };
  const len = Math.hypot(d.x, d.y, d.z);
  if (len < 1e-9) return o;
  const dir = { x: d.x / len, y: d.y / len, z: d.z / len };
  const t = rayGeometry(world, eye, dir, len, "shot");
  if (t === null) return o;
  const k = Math.max(0, t - SHOT_CLEAR);
  return { x: eye.x + dir.x * k, y: eye.y + dir.y * k, z: eye.z + dir.z * k };
};
