import { SCREEN, STAGE, STAGE_SPOTS, type StageAct, groundY, lazy } from "@seki/sim";
import type { PointLightDef } from "../../npr/lighting";
import { type MeshSink, type Vec, hexColor } from "../mesh-sink";

/*
 * The square before Centrum Kultury in the picture (ADR-0111 stage 3a, `docs/lokacje/centrum-kultury.md`): while the film
 * is on, the projector on its cart before the projectionist, the cinema's loungers at its audience's places, the beam
 * and the picture on the north facade; the stage's warm white light while an act plays on it after dark. What is on comes
 * from the simulation's programme (`stageShow`, a pure function of the seed and the clock), fed by the app each frame;
 * the places from its spots (`STAGE_SPOTS`). Pattern: smart objects (The Sims) for the loungers, which offer their seat
 * to whoever sits down at them; the lights as the scenes' (`SceneLamps`), registered near the eye.
 */

/** What the square shows: the film (the projector's beam, its picture and light) and the stage's light. */
export interface StageLook {
  readonly film: boolean;
  readonly stageLight: boolean;
}

/** Below this daylight (0 night .. 1 day, ADR-0017) the stage's light is on while an act plays: dusk and darker. */
export const STAGE_DARK = 0.5;

/** The acts played on the stage itself: its light is theirs (the mural is on the facade, the film has its projector). */
const STAGE_ACTS: ReadonlySet<StageAct> = new Set<StageAct>(["rehearsal", "buskers", "circus", "holo"]);

/** What the square shows for the acts on (null: nothing, at night) at `daylight`. */
export const stageLook = (acts: readonly StageAct[] | null, daylight: number): StageLook => ({
  film: acts?.includes("cinema") ?? false,
  stageLight: daylight < STAGE_DARK && (acts?.some((a) => STAGE_ACTS.has(a)) ?? false),
});

/** A place of the square: where, facing where (the renderer's yaw: +z at 0, +x at a quarter turn). */
interface Place {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
}

const placeOf = (id: string): Place => {
  const s = STAGE_SPOTS.find((p) => p.id === id);
  if (!s) throw new Error(`no stage spot ${id}`);
  return { ...s.at, yaw: s.yaw };
};

/** The loungers: the cinema's audience's places, the player's (`CINEMA_SEAT`) among them; read on first use (their ground). */
export const loungerPlaces = lazy((): readonly Place[] => STAGE_SPOTS.filter((s) => s.id.startsWith("ck-cinema-")).map((s) => ({ ...s.at, yaw: s.yaw })));

/**
 * A character sitting down nearer than this to a lounger's place sits on it (m): the simulation's reach of a spot (0.35)
 * and the picture's lag behind the step.
 */
export const LOUNGER_REACH = 0.5;

/** Whether one sitting down at (x, z) sits on a lounger of `places`. */
export const onLounger = (x: number, z: number, places: readonly Place[] = loungerPlaces()): boolean => places.some((p) => Math.hypot(p.x - x, p.z - z) < LOUNGER_REACH);

/** A point `along` the place's facing, `side` to its right, `up` over its ground. */
const local = (p: Place, along: number, side: number, up: number): Vec => {
  const [fx, fz] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  return { x: p.x + fx * along + fz * side, y: p.y + up, z: p.z + fz * along - fx * side };
};

const WOOD = hexColor("#7a5a3c");
const METAL = hexColor("#2b2f36");
const CANVAS = ["#d9653b", "#2f8f8a", "#c9b23a", "#b0413e"] as const;
/** The lounger's canvas half width, its seat's front and back along the facing, the backrest's top behind (m). */
const L = { half: 0.27, front: 0.35, seat: 0.4, back: -0.15, top: -0.45, topY: 0.95 } as const;

/** A quad both ways (the canvas is seen from under it too). */
const twoSided = (sink: MeshSink, c: readonly [Vec, Vec, Vec, Vec], color: readonly [number, number, number, number]): void => {
  const [a, b, d] = [c[0], c[1], c[3]];
  const u = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
  const v = { x: d.x - a.x, y: d.y - a.y, z: d.z - a.z };
  const n = { x: u.y * v.z - u.z * v.y, y: u.z * v.x - u.x * v.z, z: u.x * v.y - u.y * v.x };
  const l = Math.hypot(n.x, n.y, n.z) || 1;
  sink.quad(c, { x: n.x / l, y: n.y / l, z: n.z / l }, color);
  sink.quad([c[1], c[0], c[3], c[2]], { x: -n.x / l, y: -n.y / l, z: -n.z / l }, color);
};

/** A deckchair at a place: its sling seat at the sitter's hips, its backrest behind, two pairs of legs. */
const lounger = (sink: MeshSink, p: Place, k: number): void => {
  const canvas = hexColor(CANVAS[k % CANVAS.length]!);
  const at = (along: number, side: number, up: number) => local(p, along, side, up);
  twoSided(sink, [at(L.front, -L.half, L.seat), at(L.front, L.half, L.seat), at(L.back, L.half, L.seat - 0.06), at(L.back, -L.half, L.seat - 0.06)], canvas);
  twoSided(sink, [at(L.back, -L.half, L.seat - 0.06), at(L.back, L.half, L.seat - 0.06), at(L.top, L.half, L.topY), at(L.top, -L.half, L.topY)], canvas);
  for (const side of [-1, 1]) {
    // The front legs up to the seat's bar, the back ones up the backrest's frame.
    sink.box(at(L.front, side * (L.half + 0.02), L.seat / 2), 0.035, L.seat, 0.035, WOOD, { rotY: p.yaw, bottom: false });
    sink.box(at((L.back + L.top) / 2, side * (L.half + 0.02), L.topY / 2), 0.035, L.topY, 0.035, WOOD, { rotY: p.yaw, bottom: false });
  }
};

/** The projector's cart before the projectionist (m along its facing), the lens's height over the ground. */
const CART = { ahead: 0.75, lens: 0.92 } as const;

/** The projectionist's place: its projector stands before it, towards the picture. */
const projectionist = (): Place => placeOf("ck-projectionist");

/** Where the beam leaves the lens. */
export const lensAt = (): Vec => local(projectionist(), CART.ahead + 0.27, 0, CART.lens);

/** The cart and the projector on it. */
const projector = (sink: MeshSink): void => {
  const p = projectionist();
  sink.box(local(p, CART.ahead, 0, 0.36), 0.6, 0.72, 0.45, METAL, { rotY: p.yaw, bottom: false });
  sink.box(local(p, CART.ahead, 0, CART.lens), 0.32, 0.26, 0.44, hexColor("#4a4f58"), { rotY: p.yaw });
  sink.box(local(p, CART.ahead + 0.25, 0, CART.lens), 0.12, 0.12, 0.08, hexColor("#15171b"), { rotY: p.yaw });
  // Its reels on top.
  for (const along of [-0.12, 0.12]) sink.box(local(p, CART.ahead + along, 0, CART.lens + 0.24), 0.04, 0.22, 0.22, METAL, { rotY: p.yaw });
};

/**
 * The loungers, set out only for the film (G-1830): by day their places are the stage's, the buskers and the juggler
 * play 1.4 to 2.5 m off them, so they would stand on its slab among the artists all day.
 */
export const planLoungers = (sink: MeshSink): void => loungerPlaces().forEach((p, k) => lounger(sink, p, k));

/**
 * The projector on its cart, wheeled out only for the film (G-1846): by day the side busker plays 1.5 m off its cart,
 * where the projectionist is not.
 */
export const planProjector = (sink: MeshSink): void => projector(sink);

/** The north facade's run at the picture (OSM w67884882, (−149.6; −189.6) to (−87.0; −213.6)) and its normal out to the square. */
const FACADE = (() => {
  const [dx, dz] = [-87.0 - -149.6, -213.6 - -189.6];
  const l = Math.hypot(dx, dz);
  return { u: { x: dx / l, z: dz / l }, n: { x: -dz / l, z: dx / l } };
})();

/** The picture: its size (m), its bottom over the ground and how far off the wall it is drawn. */
export const PICTURE = { width: 6.4, height: 3.6, bottom: 1.6, off: 0.08 } as const;

/** The picture's corners on the facade: bottom left, bottom right, top right, top left, seen from the square. */
export const pictureCorners = (): readonly [Vec, Vec, Vec, Vec] => {
  const { u, n } = FACADE;
  const base = groundY(SCREEN.x, SCREEN.z) + PICTURE.bottom;
  const at = (s: number, up: number): Vec => ({ x: SCREEN.x + u.x * s + n.x * PICTURE.off, y: base + up, z: SCREEN.z + u.z * s + n.z * PICTURE.off });
  const h = PICTURE.width / 2;
  return [at(h, 0), at(-h, 0), at(-h, PICTURE.height), at(h, PICTURE.height)];
};

/** The film's kinds of surface in its shader (uv2.x): the beam's faces, the picture. */
export const FILM_KIND = { beam: 0, picture: 1 } as const;

/** The film: the beam, a pyramid from the lens to the picture's corners (uv.x 0 at the lens .. 1 at the wall), and the picture. */
export const planFilm = (sink: MeshSink): void => {
  const lens = lensAt();
  const c = pictureCorners();
  const white: readonly [number, number, number, number] = [1, 0.95, 0.85, 1];
  for (let i = 0; i < 4; i++) {
    const [a, b] = [c[i]!, c[(i + 1) % 4]!];
    sink.quad([lens, lens, b, a], { x: 0, y: 1, z: 0 }, white, [[0, 0], [0, 1], [1, 1], [1, 0]], [FILM_KIND.beam, 0]);
  }
  const { n } = FACADE;
  sink.quad([c[0], c[1], c[2], c[3]], { x: n.x, y: 0, z: n.z }, white, [[1, 0], [0, 0], [0, 1], [1, 1]], [FILM_KIND.picture, 0]);
};

/** The stage's warm white light from its frame over the middle of its band, and the picture's light thrown back onto the audience. */
export const STAGE_LAMP_KEY = "ck-stage-light";
export const FILM_LAMP_KEY = "ck-film-light";

export const stageLamp = lazy((): PointLightDef => ({ position: { x: STAGE.x - 2, y: groundY(STAGE.x - 2, STAGE.z) + 4.2, z: STAGE.z }, color: "#fff1d6", range: 9, intensity: 1.2 }));

export const filmLamp = lazy((): PointLightDef => {
  const c = pictureCorners();
  const mid = { x: (c[0].x + c[2].x) / 2, y: (c[0].y + c[2].y) / 2, z: (c[0].z + c[2].z) / 2 };
  return { position: { x: mid.x + FACADE.n.x * 2, y: mid.y, z: mid.z + FACADE.n.z * 2 }, color: "#c8d4ff", range: 10, intensity: 0.7 };
});
