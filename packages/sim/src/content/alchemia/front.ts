import type { Rect } from "../builders";
import { P1, P1_RAMP, P1_RAMP_STEP, P1_STAIR, p1RampCeiling } from "./parking";
import { PARAPET, type Box, type Piece, box, outlined, piece } from "./plan";
import { type Rectangle, balustrade, outerCorners, roundedOutline } from "./rounded";
import { FRONT_OVERHANG, MALL, MALL_LEVELS } from "./mall-plan";
import { slabOf, storey as tierStorey } from "./storey";
import { ARCADE_FOOTPRINTS, ARCADE_FRONT, ARCADE_WALK, arcadeFrontPieces } from "./arcade-front";
import { FOUNTAIN, PLAZA_FLOOR } from "./front-plaza";
import { PLAZA_FOOTPRINTS, PLAZA_KIOSKS } from "./front-plaza-cafe";

/*
 * Alchemia's front on Bajkowskiego (ADR-0074, "Bryła na całym terenie", stage B1, decisions of
 * 19.11): the board `docs/world/koncepty/alchemia/01-rozbudowa-front.jpg` is a view from
 * Bajkowskiego and Plac Łokietka, and the complex fills the whole site, the car park w173531008
 * included. Over P-1 three storeys step back from the street:
 * - L1, the podium: a west wing along the car park's slanted edge by Świętoduska, its roof stepping
 *   down westwards in green, screens on its front, and an east wing between the triangular pavilion
 *   and metro B's pavilion;
 * - L2, one slab on columns over T0 between the wings, its south edge a terrace over the street: under
 *   it P-1's ramp (open to z 11), its stair house, the beds by the ramp and the way into metro B stay
 *   T0's, a covered passage;
 * - L3, the top storey, the sign ALCHEMIA CENTRUM HANDLOWE on its south face and masts on its roof.
 * Every roof lies on a floor of the gallery behind (ADR-0093 O1: L1 on P2's level, L2 on P3's, L3 on
 * its roof), every slab has its strip of light. Solid boxes of lit glass against the gallery's south
 * face until ADR-0093 O5; storeys of the gallery's arcade since, their glass a wall round their rooms
 * (`front-shell.ts`), their doors in the gallery's glass on P2 and P3.
 */

/** The storeys' roofs: L1 on the gallery's P2, L2 on its P3, L3 on its roof. */
export const L1_TOP = MALL_LEVELS.p2;
export const L2_TOP = MALL_LEVELS.p3;
export const L3_TOP = MALL_LEVELS.roof;
/** A slab's overhang past the glass (the tiers' storeys'). */
const OVER = 0.3;

/** L1's west wing: by Bajkowskiego as deep as the car park's slanted west edge allows, narrower to the north. */
export const WEST_WING: readonly Rect[] = [
  // Its front behind the house with arcades' walk (C3): its lit shops under the arches.
  { minX: 394, maxX: 404, minZ: ARCADE_FRONT.minZ + ARCADE_WALK, maxZ: 14 },
  { minX: 396, maxX: 404, minZ: 14, maxZ: 27.5 },
];
/** The green steps down the west wing's west side, westwards to the car park's edge: their x spans and tops. */
export const GREEN_STEPS: readonly { readonly x0: number; readonly x1: number; readonly top: number }[] = [
  { x0: 391.6, x1: 394, top: L1_TOP - 1.05 },
  { x0: 389.2, x1: 391.6, top: L1_TOP - 2.1 },
  { x0: 386.8, x1: 389.2, top: L1_TOP - 3.15 },
];
const STEPS_Z = { z0: -2, z1: 14 } as const;
/**
 * The green steps drawn as the board's slope (C2, 19.11): from L1's roof edge down to the lowest
 * step's top at its foot, along their z span. The simulation keeps its three steps.
 */
export const GREEN_SLOPE = { x0: GREEN_STEPS[GREEN_STEPS.length - 1]!.x0, x1: WEST_WING[0]!.minX, z0: STEPS_Z.z0, z1: STEPS_Z.z1, top: L1_TOP, foot: GREEN_STEPS[GREEN_STEPS.length - 1]!.top } as const;

/**
 * L1's east wing: north of the triangular pavilion, south of metro B's (its eaves clear), east of P-1's
 * stair house, which stands against its west face (ADR-0093 O2b: the house moved off the main
 * entrance's way, the wing gave it 3.7 m; it began at x 424 before); the walk from the stair house's
 * door east to Lubartowska passes south of it.
 */
export const EAST_WING: Rect = { minX: P1_STAIR.maxX, maxX: 436, minZ: 13.5, maxZ: 22.5 };

/** L2: over the west wing and the passage, east of x 422 only over the east wing and on (the walk from the stair house to Lubartowska open to the sky). */
export const L2_SLABS: readonly Rect[] = [
  { minX: 394, maxX: 422, minZ: 4, maxZ: 32 },
  { minX: 422, maxX: 436, minZ: EAST_WING.minZ, maxZ: 32 },
];
/**
 * L3: the top storey, set back from L2's front by a terrace, on north over T0's back strip to the
 * gallery's south face (ADR-0093 O1; B3 took it on to tier B's edge, z 38), whose roof it meets on
 * its level. North of the hall T1 is the hall's front and T2 the square with the memorial of Plac
 * Ofiar Getta (§6: no neon, no adverts by it), so the complex grows no wing there.
 */
export const L3: Rect = { minX: 398, maxX: 428, minZ: 12, maxZ: MALL.z0 };

/** L2's underside over the passage: a slab this thick under its glass. */
const SOFFIT = 0.35;
/** A column of the passage: its side. */
const COLUMN = 0.6;
/**
 * The passage's columns under L2, clear of the ramp's trench and its parapets, the stair house and
 * metro B's pavilion: on P-1's roof where the ramp runs covered (z over 11; over the ramp itself on
 * a transfer beam across it, G-1017) and by the walls. The two east of the ramp stand along its east
 * wall (ADR-0093 O2b), on the main entrance's way's west edge; at x 422.6 (z 9.5 and 24.5) they stood
 * in its middle.
 */
export const PASSAGE_COLUMNS: readonly { readonly x: number; readonly z: number }[] = [
  { x: 405.2, z: 5.5 },
  { x: 405.2, z: 15 },
  { x: 405.2, z: 24.5 },
  { x: P1_RAMP.minX + 4, z: 15 },
  { x: P1_RAMP.minX + 4, z: 24.5 },
  { x: P1_RAMP.maxX + 0.6, z: P1_RAMP.covered + 0.8 },
  { x: P1_RAMP.maxX + 0.6, z: 24.5 },
  { x: 434.6, z: 24.5 },
];

/** L1's storeys: the wings, their joints square. */
export const L1_LEVEL: readonly Rect[] = [...WEST_WING, EAST_WING];

const rectOf = (r: Rect): Rectangle => ({ x0: r.minX, x1: r.maxX, z0: r.minZ, z1: r.maxZ });
/** The gallery behind as a neighbour of L2 and L3 (ADR-0093 O1): their corners against its south face are joints, square. */
const GALLERY_FACE: Rectangle = { ...MALL, z0: MALL.z0 - FRONT_OVERHANG };
const withGallery = (level: readonly Rect[]): Rectangle[] => [...level.map(rectOf), GALLERY_FACE];

/** L2's underside over the passage, under its glass's rounded outline. */
const soffit = (r: Rect): Piece => outlined(roundedOutline(slabOf(r), -OVER, outerCorners(rectOf(r), withGallery(L2_SLABS))), L1_TOP - SOFFIT, L1_TOP, "roof");

/** The corners of a storey of a level whose storeys are `level`: the outer ones rounded (19.11), the joints and those against the gallery square. */
export const storeyCorners = (r: Rect, level: readonly Rect[] = [r]) => outerCorners(rectOf(r), withGallery(level));

/** A storey's slab with its overhang and the light along it (its glass: `front-shell.ts`, ADR-0093 O5). */
const storey = (r: Rect, top: number, level: readonly Rect[] = [r]): Piece[] => tierStorey(r, top, storeyCorners(r, level));

/**
 * The balustrade round a terrace on a storey's roof, solid: since ADR-0093 O5 one walks out onto L2's
 * terrace from L3 and onto L3's roof from the gallery's (drawn only until then, when nobody did), open
 * along the gallery's south face, where the house with arcades' roof goes on, and over `open`.
 */
const roofRail = (r: Rect, top: number, level: readonly Rect[] = [r], open: readonly Rectangle[] = []): Piece[] =>
  balustrade(slabOf(r), -0.05, storeyCorners(r, level), top, PARAPET, true, [
    // Along the gallery's south face: its roof's own balustrade stands there (ADR-0093 O1).
    { x0: MALL.x0 - 0.5, x1: MALL.x1 + 0.5, z0: MALL.z0 - 0.5, z1: MALL.z0 + 0.5 },
    // L2's terrace goes on over the house with arcades' roof (C3): no balustrade between them.
    { x0: ARCADE_FRONT.minX - 0.5, x1: ARCADE_FRONT.maxX + 0.5, z0: ARCADE_FRONT.maxZ - 1, z1: ARCADE_FRONT.maxZ + 0.6 },
    ...open,
  ]);

/** L3 standing on L2's roof: L2's balustrade does not run through it (nor along L2's own joint under it). */
const UNDER_L3: Rectangle = { x0: L3.minX - 0.25, x1: L3.maxX + 0.25, z0: L3.minZ - 0.25, z1: L3.maxZ + 0.5 };

/** The balustrade round the house with arcades' roof, on its three open sides (C3), drawn only: L2's hedge keeps one off its roof. */
const arcadeRail = (): Piece[] => {
  const A = ARCADE_FRONT;
  return balustrade({ x0: A.minX - 0.1, x1: A.maxX + 0.1, z0: A.minZ - 0.1, z1: A.maxZ }, -0.05, [false, false, false, false], A.top, PARAPET, false, [
    { x0: A.minX - 1, x1: A.maxX + 1, z0: A.maxZ - 0.5, z1: A.maxZ + 1 },
  ]);
};

/** The ground under a wing, a little under its lowest corner: the glass stands in the terrain, not over it. */
const FOOT = -3;

/** The west wing's green steps, each with its strip of light along its edge to the west, as on the board. */
const greenSteps = (): Piece[] =>
  GREEN_STEPS.flatMap((s) => [
    // Planted all over, as the board's green slope down to the street (stage 8: pale walls read from Bajkowskiego as boxes).
    piece(box(s.x0, s.x1, STEPS_Z.z0, STEPS_Z.z1, FOOT, s.top - 0.05), "green", false),
    piece(box(s.x0, s.x1, STEPS_Z.z0, STEPS_Z.z1, s.top - 0.05, s.top), "lawn", false, false),
    piece(box(s.x0 - 0.04, s.x0, STEPS_Z.z0 - 0.04, STEPS_Z.z1 + 0.04, s.top - 0.14, s.top - 0.06), "led", false, false),
    piece(box(s.x0, s.x1, STEPS_Z.z0 - 0.04, STEPS_Z.z0, s.top - 0.14, s.top - 0.06), "led", false, false),
  ]);

/**
 * The screens on the east wing's front and on L2's south face over the passage. The east wing's
 * stands on the walk to Lubartowska on a dark plinth of its own outline down into the ground (as a
 * street LED wall's), not 0.4-0.8 m over the walk (the user's 20.11, `alchemia-off-ground`).
 */
const screens = (): Piece[] => [
  piece(box(EAST_WING.minX + 1, 435, EAST_WING.minZ - 0.06, EAST_WING.minZ, -0.4, 1.7), "screen", false, false),
  piece(box(EAST_WING.minX + 1, 435, EAST_WING.minZ - 0.06, EAST_WING.minZ, FOOT, -0.4), "frame", false, false),
  // On L2's south face over the ramp's mouth, east of the house with arcades (C3).
  piece(box(ARCADE_FRONT.maxX + 2, ARCADE_FRONT.maxX + 10, L2_SLABS[0]!.minZ - 0.06, L2_SLABS[0]!.minZ, L1_TOP + 0.5, L2_TOP - 0.8), "screen", false, false),
];

/**
 * The sign on L3's south face over the passage (C4, the board's lightbox): its box, the letters are
 * the engine's (proper name). In front of the slab's edge, its top a metre over the roof's: seen
 * from the square over L2's terrace and its hedge, whose line of sight meets the face some 8.8 m up
 * (under its foot until C4 the sign showed only the top of ALCHEMIA). Drawn only, nobody reaches it.
 */
export const FRONT_SIGN: Box = box(403, 423, L3.minZ - OVER - 0.55, L3.minZ - OVER - 0.15, L2_TOP + 1.9, L3_TOP + 1.0);

/** Masts on L3's roof, thin: the board's antennas. */
const masts = (): Piece[] =>
  [
    { x: 400.5, z: 29, h: 7 },
    { x: 425.5, z: 28, h: 5 },
  ].flatMap((m) => [
    piece(box(m.x - 0.12, m.x + 0.12, m.z - 0.12, m.z + 0.12, L3_TOP, L3_TOP + m.h), "column", false),
    piece(box(m.x - 0.5, m.x + 0.5, m.z - 0.05, m.z + 0.05, L3_TOP + m.h - 1.2, L3_TOP + m.h - 0.4), "column", false, false),
  ]);

/** A transfer beam's upstand over the higher of the ramp's ceiling steps under it. */
const UPSTAND = 0.3;

/**
 * The transfer beam under a column standing over the ramp's covered part, where its stepped ceiling
 * lies over FOOT (G-1017: the column at x 414 went down through it into the headroom, a car stopped
 * at it): an upstand across the ramp from wall to wall on the ceiling's slab, under T0's ground, so
 * the column's load goes down the ramp's walls, not through its headroom. Over a joint of the
 * ceiling's steps in two parts, each on its own step's slab, their tops level. Empty off it.
 */
const rampBeam = (c: { readonly x: number; readonly z: number }): Box[] => {
  const r = P1_RAMP;
  if (c.x + COLUMN / 2 <= r.minX || c.x - COLUMN / 2 >= r.maxX) return [];
  const [z0, z1] = [c.z - COLUMN / 2, c.z + COLUMN / 2];
  // The column is narrower than a step: over at most one joint.
  const joint = r.covered + Math.ceil((z0 - r.covered) / P1_RAMP_STEP) * P1_RAMP_STEP;
  const parts = (joint > z0 && joint < z1 ? [[z0, joint], [joint, z1]] : [[z0, z1]]).flatMap(([a, b]) => {
    const under = p1RampCeiling(a!);
    return under === null ? [] : [{ a: a!, b: b!, y: under + P1.slab }];
  });
  if (parts.length === 0 || Math.max(...parts.map((p) => p.y)) <= FOOT) return [];
  const top = Math.max(...parts.map((p) => p.y)) + UPSTAND;
  return parts.map((p) => box(r.minX - P1.wall, r.maxX + P1.wall, p.a, p.b, p.y, top));
};

/** The passage's columns, from the ground (or a transfer beam over the ramp) to L2's underside. */
const columns = (): Piece[] =>
  PASSAGE_COLUMNS.map((c) => piece(box(c.x - COLUMN / 2, c.x + COLUMN / 2, c.z - COLUMN / 2, c.z + COLUMN / 2, rampBeam(c)[0]?.y1 ?? FOOT, L1_TOP - SOFFIT), "column", false));
/** The transfer beams under the columns over the ramp. */
const rampBeams = (): Piece[] => PASSAGE_COLUMNS.flatMap(rampBeam).map((b) => piece(b, "column", false));

/**
 * Hedges along L2's and L3's south terraces, knee high, a step in from their edges: L2's on to its
 * west balustrade, between its terrace (one walks there since ADR-0093 O5) and the house with arcades'
 * roof; L3's along its south edge behind the sign (on its north edge until O5, where its roof meets
 * the gallery's, a way from it now).
 */
const hedges = (): Piece[] => [
  piece(box(L2_SLABS[0]!.minX + 1, L2_SLABS[0]!.maxX - 1, L2_SLABS[0]!.minZ + 0.3, L2_SLABS[0]!.minZ + 0.8, L2_TOP, L2_TOP + 0.6), "green", false),
  // Its west end on to the balustrade: the house with arcades' roof stays the board's, behind the hedge (a balustrade round it
  // solid would hide St Joseph's top from two more eyes of the street, `game-solid-landmark-occlusion`).
  piece(box(L2_SLABS[0]!.minX + 0.1, L2_SLABS[0]!.minX + 1, L2_SLABS[0]!.minZ + 0.3, L2_SLABS[0]!.minZ + 0.8, L2_TOP, L2_TOP + 0.6), "green", false),
  piece(box(L3.minX + 1, L3.maxX - 1, L3.minZ + 0.3, L3.minZ + 0.8, L3_TOP, L3_TOP + 0.6), "green", false),
];

/** The round fountain and the kiosks on the square before the front (B4, rebuilt to the board in C5): `front-plaza.ts`, `front-plaza-cafe.ts`. */
export { FOUNTAIN } from "./front-plaza";
/** The kiosks' outlines. */
export const FRONT_KIOSKS: readonly Rect[] = PLAZA_KIOSKS.map((k) => k.rect);

/**
 * What of the front stands on T0, in plan: the wings, the green steps and the passage's columns. The
 * map's furniture keeps clear of them (`street-props.ts`), as of the game's blocks.
 */
export const FRONT_FOOTPRINTS: readonly Rect[] = [
  ...WEST_WING,
  EAST_WING,
  { minX: GREEN_STEPS[GREEN_STEPS.length - 1]!.x0, maxX: WEST_WING[0]!.minX, minZ: STEPS_Z.z0, maxZ: STEPS_Z.z1 },
  ...PASSAGE_COLUMNS.map((c) => ({ minX: c.x - COLUMN / 2, maxX: c.x + COLUMN / 2, minZ: c.z - COLUMN / 2, maxZ: c.z + COLUMN / 2 })),
  ...ARCADE_FOOTPRINTS,
  // The square before it (C5): its podium with the stairs round it, the fountain on it, the kiosks and the café's tables.
  PLAZA_FLOOR,
  FOUNTAIN,
  ...PLAZA_FOOTPRINTS,
];

/** Every piece of the front, drawn with the tiers (their mesh): L1's wings, L2 on its columns, L3 with its sign. */
export const frontPieces = (): Piece[] => [
  // The wings' roofs are under the house with arcades and L2 all over: no balustrade (the east wing's
  // stood in L2's glass until ADR-0093 O5).
  ...WEST_WING.flatMap((r) => storey(r, L1_TOP, L1_LEVEL)),
  ...greenSteps(),
  ...storey(EAST_WING, L1_TOP, L1_LEVEL),
  ...L2_SLABS.flatMap((r) => [soffit(r), ...storey(r, L2_TOP, L2_SLABS), ...roofRail(r, L2_TOP, L2_SLABS, [UNDER_L3])]),
  ...storey(L3, L3_TOP),
  ...roofRail(L3, L3_TOP),
  ...columns(),
  ...screens(),
  piece(FRONT_SIGN, "sign", false, false),
  ...masts(),
  ...hedges(),
  ...arcadeFrontPieces(),
  ...arcadeRail(),
  // Last, so every piece above keeps its place (G-1017).
  ...rampBeams(),
];
