import type { Vec3 } from "@seki/core";
import type { GroundCut } from "../world/ground";
import { type BlockMaterial, type Rect, type StaticProp, v } from "./builders";
import { MAP_CHUNKS } from "./lublin/sites";
import { groundY } from "./lublin/terrain";

/**
 * The pavilion over a metro entrance (ADR-0071 stage 2): a low box of 7.2 × 3.6 m and 3.1 m on
 * the street, open at one short end, with the stairs going down from the opening to a hall
 * 2.7 m lower, inside its walls. The ticket machine stands in the hall against the far wall. The
 * ground is dug out under the stairs and the hall only (`cut`), so the hole never shows outside
 * the walls. Stage 2 has plain blocks: concrete under the street and as the plinth, glass above
 * it, a flat roof with its eaves; stage 3 dresses it. They are solids drawn by the scenery: the
 * renderer bakes them into the street furniture's meshes (no draw call of their own).
 *
 * Pavilions stand square to the map's axes: the dug ground is a rectangle of the ground's own
 * grid (`GroundCut`) and the stairs a slope along an axis.
 */

/** The footprint: along the long side, across it, and the height over the street. */
export const PAVILION = { length: 7.2, width: 3.6, height: 3.1 } as const;
/** How far down the hall lies under the street at the opening. */
export const HALL_DEPTH = 2.7;
/** The stairs: 16 steps of 0.17 m, 0.28 m deep, 2.4 m wide, below a landing inside the opening. */
export const STAIRS = { steps: 16, run: 4.48, width: 2.4, landing: 0.5 } as const;
/**
 * The landing stands this much over the street at the opening: a sill. The terrain there is the
 * dug shaft's edge, steep as a bank (ADR-0043); feet on the sill are over the street outside, so
 * they walk out where the street climbs a little from the opening.
 */
const SILL = 0.05;
/** The end wall's thickness; the side walls fill the rest of the width beside the stairs. */
const END_WALL = 0.25;
/** The granite plinth over the street, the eaves round the roof, the roof's slab. */
const PLINTH = 0.5;
const EAVES = 0.6;
const ROOF = 0.2;
/** The lintel over the opening starts this high over the street. */
const LINTEL = 2.5;
/** How far short of a wall beside the pavilion its eaves stop (T-160). */
const WALL_CLEAR = 0.05;
/** The threshold's depth before the opening, and the drop under the sill it takes to have one. */
const THRESHOLD = 0.35;
const THRESHOLD_DROP = 0.2;
/** The ticket machine: across the hall, deep, tall. */
export const MACHINE_SIZE: Vec3 = v(0.8, 1.6, 0.45);

/** Where an entrance stands: its middle, the axis its long side runs along and the way its opening faces. */
export interface PavilionSpot {
  readonly x: number;
  readonly z: number;
  readonly along: "x" | "z";
  /** The opening is at the end of the long side towards +along (1) or -along (-1). */
  readonly opens: 1 | -1;
  /**
   * A wall of the map this close beside the pavilion, on the side towards +across (1) or
   * -across (-1): the eaves stop short of it (T-160).
   */
  readonly wall?: { readonly side: 1 | -1; readonly gap: number };
}

/** A pavilion built: its outline, the dug ground, the street and hall levels, its blocks, the machine and where a rider comes up. */
export interface Pavilion {
  readonly outline: Rect;
  /** The roof with its eaves, as drawn and as solid. */
  readonly roof: Rect;
  /**
   * A granite step before the opening where the street falls away beside it (G-333): its top
   * halves the drop from the sill to the lowest street there; null on level streets.
   */
  readonly threshold: { readonly bounds: Rect; readonly top: number } | null;
  readonly cut: GroundCut;
  /** The street at the opening: the head of the stairs. */
  readonly street: number;
  /** The hall's floor. */
  readonly floor: number;
  /** The way into the pavilion from the street, a step outside the opening. */
  readonly door: Vec3;
  readonly props: readonly StaticProp[];
  /** Middle of the ticket machine's foot, its box on the world's axes; it faces `machineYaw`. */
  readonly machine: Vec3;
  readonly machineSize: Vec3;
  readonly machineYaw: number;
  /** On the hall's floor, facing the stairs up. */
  readonly arrival: Vec3;
  readonly arrivalYaw: number;
}

/** The yaw facing +x, +z, -x or -z (0 faces +Z). */
const yawOf = (along: "x" | "z", sign: 1 | -1): number => (along === "z" ? (sign > 0 ? 0 : Math.PI) : sign > 0 ? Math.PI / 2 : -Math.PI / 2);

/** The map chunk holding (x, z). */
export const pavilionChunk = (x: number, z: number): string => {
  const c = MAP_CHUNKS.find((m) => x >= m.bounds.minX && x <= m.bounds.maxX && z >= m.bounds.minZ && z <= m.bounds.maxZ);
  if (!c) throw new Error(`no map chunk at ${x},${z}`);
  return c.id;
};

/**
 * The step before an opening whose street falls more than `THRESHOLD_DROP` under the sill
 * somewhere across it (G-333: 0.32 m by a corner of Alchemia B's opening): a granite block from
 * under the lowest street to half the drop, so no rise is over half of it. Where the street is
 * higher the block lies under it.
 */
const thresholdOf = (sill: number, low: number, bounds: Rect): { bounds: Rect; top: number; bottom: number } | null => {
  const drop = sill - low;
  if (drop <= THRESHOLD_DROP) return null;
  return { bounds, top: Math.round((sill - drop / 2) * 100) / 100, bottom: low - 0.3 };
};

/** A pavilion's frame: `u` metres from the opening inwards along the long side, `w` across it; a box of it is a box of the world. */
export interface SpotFrame {
  point(u: number, w: number): { x: number; z: number };
  rect(u0: number, u1: number, w0: number, w1: number): Rect;
}

export const spotFrame = (spot: PavilionSpot): SpotFrame => {
  const { along, opens } = spot;
  const mouth = (along === "x" ? spot.x : spot.z) + (opens * PAVILION.length) / 2;
  const across = along === "x" ? spot.z : spot.x;
  const point = (u: number, w: number): { x: number; z: number } => (along === "x" ? { x: mouth - opens * u, z: across + w } : { x: across + w, z: mouth - opens * u });
  const rect = (u0: number, u1: number, w0: number, w1: number): Rect => {
    const a = point(u0, w0);
    const b = point(u1, w1);
    return { minX: Math.min(a.x, b.x), maxX: Math.max(a.x, b.x), minZ: Math.min(a.z, b.z), maxZ: Math.max(a.z, b.z) };
  };
  return { point, rect };
};

/** The yaw facing inwards (+u) or out of the opening (-u). */
export const inwardYaw = (spot: PavilionSpot, sign: 1 | -1): number => yawOf(spot.along, (-spot.opens * sign) as 1 | -1);

/** The end wall's doorway down to the platform of stage 4: as wide as the stairs, from the hall's floor up to `head` over it. */
export interface EndDoorway {
  readonly head: number;
  /**
   * The hall's floor runs on through the doorway (entrance B by Alchemia, ADR-0074 stage 10): the
   * end wall is one block over the head, so the pavilion keeps its number of blocks.
   */
  readonly through?: boolean;
}

/** The street at the opening: the head of the stairs, the level everything of the entrance counts from. */
export const pavilionStreet = (spot: PavilionSpot): number => {
  const at = spotFrame(spot).point(0, 0);
  return Math.round(groundY(at.x, at.z) * 100) / 100;
};

/** A pavilion's outline from its spot alone (no terrain): what `pavilion` builds it on. */
export const pavilionOutline = (spot: PavilionSpot): Rect => spotFrame(spot).rect(0, PAVILION.length, -PAVILION.width / 2, PAVILION.width / 2);

/** A pavilion's roof with its eaves from its spot alone (no terrain, ADR-0115 B3c3b): what `pavilion` draws. */
export const pavilionRoof = (spot: PavilionSpot): Rect => {
  const half = PAVILION.width / 2;
  const eaves = (side: 1 | -1): number => (spot.wall?.side === side ? Math.max(0, Math.min(EAVES, spot.wall.gap - WALL_CLEAR)) : EAVES);
  return spotFrame(spot).rect(-EAVES, PAVILION.length + EAVES, -half - eaves(-1), half + eaves(1));
};

/**
 * The terrain under a pavilion that its building reads (ADR-0115 B3c6a): three numbers, so the entrances of the plan are
 * built from a baked table (`metro-ground.generated.ts`) without the tiles under them, and a test checks the table
 * against the tiles (`pavilionGround`).
 */
export interface PavilionGround {
  /** The street at the opening, to 1 cm (`pavilionStreet`). */
  readonly street: number;
  /** The lowest street across the threshold before the opening (G-333). */
  readonly sill: number;
  /** The street at the door, a metre out of the opening. */
  readonly door: number;
}

/** The points across the threshold whose lowest street the step's block is laid from. */
const acrossThreshold = (spot: PavilionSpot): { x: number; z: number }[] => {
  const half = PAVILION.width / 2;
  const inner = STAIRS.width / 2;
  return [-half, -inner, 0, inner, half].map((w) => spotFrame(spot).point(-THRESHOLD / 2, w));
};

/** The door's point: a metre out of the opening, on its axis. */
const doorPoint = (spot: PavilionSpot): { x: number; z: number } => spotFrame(spot).point(-1, 0);

/** The terrain under a pavilion at `spot`, read off the map (the bake, and a spot of a tool's own). */
export const pavilionGround = (spot: PavilionSpot): PavilionGround => {
  const door = doorPoint(spot);
  return { street: pavilionStreet(spot), sill: Math.min(...acrossThreshold(spot).map((p) => groundY(p.x, p.z))), door: groundY(door.x, door.z) };
};

export const pavilion = (spot: PavilionSpot, doorway: EndDoorway | null = null, ground: PavilionGround = pavilionGround(spot)): Pavilion => {
  const { along, opens } = spot;
  const { point, rect } = spotFrame(spot);
  const street = ground.street;
  const floor = street - HALL_DEPTH;
  const box = (u0: number, u1: number, w0: number, w1: number, y0: number, y1: number, material: BlockMaterial, solid = true): StaticProp => {
    const r = rect(u0, u1, w0, w1);
    return { center: v((r.minX + r.maxX) / 2, (y0 + y1) / 2, (r.minZ + r.maxZ) / 2), view: { kind: "block", size: v(r.maxX - r.minX, y1 - y0, r.maxZ - r.minZ), material }, solid, scenery: true };
  };
  const L = PAVILION.length;
  const half = PAVILION.width / 2;
  const inner = STAIRS.width / 2;
  const top = street + PAVILION.height;
  const base = floor - 0.3;
  const hallEnd = L - END_WALL;
  const foot = STAIRS.landing + STAIRS.run;
  const stairs = rect(STAIRS.landing, foot, -inner, inner);
  const roof = pavilionRoof(spot);
  const threshold = thresholdOf(street + SILL, ground.sill, rect(-THRESHOLD, 0, -half, half));
  const props: StaticProp[] = [
    // The landing inside the opening, and the stairs rising to it: one slope, drawn as its steps.
    box(0, STAIRS.landing, -inner, inner, base, street + SILL, "concrete"),
    {
      center: v((stairs.minX + stairs.maxX) / 2, (floor + street) / 2, (stairs.minZ + stairs.maxZ) / 2),
      view: { kind: "block", size: v(stairs.maxX - stairs.minX, street - floor, stairs.maxZ - stairs.minZ), material: "concrete", slope: { axis: along, dir: opens, low: 0, steps: STAIRS.steps } },
      solid: true,
      scenery: true,
    },
    // The hall's floor, on through the end wall's doorway where it is open to a passage beyond.
    box(foot, doorway?.through ? L : hallEnd, -inner, inner, base, floor, "concrete"),
    // The side walls and the end wall: concrete up to the plinth's top, glass above.
    ...[-1, 1].flatMap((s) => [box(0, L, s * inner, s * half, base, street + PLINTH, "concrete"), box(0, L, s * inner, s * half, street + PLINTH, top, "glass")]),
    // The end wall, with the doorway down to the platform where the entrance has one (stage 4).
    ...(doorway
      ? [...(doorway.through ? [] : [box(hallEnd, L, -inner, inner, base, floor, "concrete")]), box(hallEnd, L, -inner, inner, floor + doorway.head, street + PLINTH, "concrete")]
      : [box(hallEnd, L, -inner, inner, base, street + PLINTH, "concrete")]),
    box(hallEnd, L, -inner, inner, street + PLINTH, top, "glass"),
    // The lintel over the opening and the roof with its eaves.
    box(0, END_WALL, -inner, inner, street + LINTEL, top, "glass"),
    { center: v((roof.minX + roof.maxX) / 2, top + ROOF / 2, (roof.minZ + roof.maxZ) / 2), view: { kind: "block", size: v(roof.maxX - roof.minX, ROOF, roof.maxZ - roof.minZ), material: "concrete" }, solid: true, scenery: true },
    // Two gates by the machine, towards the second flight of stage 4: drawn, not in the way.
    ...[0.2, 0.85].map((w) => box(foot + 0.4, foot + 1.3, w, w + 0.15, floor, floor + 1, "metal", false)),
  ];
  if (threshold) {
    const b = threshold.bounds;
    props.push({ center: v((b.minX + b.maxX) / 2, (threshold.bottom + threshold.top) / 2, (b.minZ + b.maxZ) / 2), view: { kind: "block", size: v(b.maxX - b.minX, threshold.top - threshold.bottom, b.maxZ - b.minZ), material: "concrete" }, solid: true, scenery: true });
  }
  const m = point(hallEnd - MACHINE_SIZE.z / 2, -inner + MACHINE_SIZE.x / 2 + 0.1);
  const arrive = point(foot + 0.6, -0.2);
  const door = doorPoint(spot);
  return {
    outline: pavilionOutline(spot),
    roof,
    threshold: threshold ? { bounds: threshold.bounds, top: threshold.top } : null,
    cut: { bounds: rect(0, hallEnd, -inner, inner), floor: floor - 1 },
    street,
    floor,
    door: v(door.x, ground.door, door.z),
    props,
    machine: v(m.x, floor, m.z),
    machineSize: along === "x" ? v(MACHINE_SIZE.z, MACHINE_SIZE.y, MACHINE_SIZE.x) : MACHINE_SIZE,
    machineYaw: yawOf(along, opens),
    arrival: v(arrive.x, floor, arrive.z),
    arrivalYaw: yawOf(along, opens),
  };
};
