// @ts-expect-error The engine is typed for the browser; the test reads the props off disk.
import { readFileSync } from "node:fs";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { Transform } from "@seki/core";
import { describe, expect, it } from "vitest";
import { FreeCamera, type Mesh, type Plane, Scene, Vector3 } from "../src/babylon";
import type { PointLightDef } from "../src/npr/lighting";
import { ToonMaterials } from "../src/npr/toon-material";
import { CityKit } from "../src/renderer/city-kit";
import { parseCityKit } from "../src/renderer/city-kit-data";
import { mergeCityProps, parseCityProps } from "../src/renderer/city-props";
import type { DroneLane, DroneWorld } from "../src/renderer/drones/drone-lanes";
import { DroneViews, type DroneViewsDeps } from "../src/renderer/drones/drone-views";
import { reachOf } from "../src/renderer/drones/drone-slots";
import { PatrolAir } from "../src/renderer/drones/patrol-air";
import { PATROL_CEILING, type PatrolLane } from "../src/renderer/drones/patrol-flight";
import type { PatrolWorld } from "../src/renderer/drones/patrol-lanes";
import { POOL_SEGMENTS, patrolTemplates } from "../src/renderer/drones/patrol-models";
import { mirrorCard } from "./fixtures/card-mirror";

/**
 * Only the drones in the view are written and sent to the card (ADR-0079, plan `odchudzanie-miasta` stage 4): the
 * picture is the one of every drone written, and a drone out of the view costs no vertex. The placed drones are
 * Tessen's scouts: the low patrol's model, searchlight and all, where the test puts them.
 */

const file = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const kitData = parseCityKit(file("city-kit.glb"));
const props = mergeCityProps(parseCityProps(file("city-props.glb")), parseCityProps(file("drone-props.glb")));
/** The patrol's near model, its pool's vertices after its body's. */
const PATROL = patrolTemplates(kitData, props).near;
const REACH = reachOf(PATROL);

/** Paving at 0, and 3 m lower past x = 1: a pool over the edge lies on both. */
const surfaceAt = (x: number): number => (x > 1 ? -3 : 0);
const patrolWorld: PatrolWorld = { axes: [], roads: [], air: new PatrolAir([], []), groundAt: () => 0, quietAt: () => false, surfaceAt, squareAt: () => false };
const at = (x: number, y: number, z: number, yaw = 0): Transform => ({ position: { x, y, z }, yaw, pitch: 0, speed: 0 });

interface Setup {
  readonly deps?: Partial<DroneViewsDeps>;
  /** Without a camera every drone is written: the picture to compare with. */
  readonly camera?: boolean;
}

const setup = ({ deps = {}, camera: seen = true }: Setup = {}) => {
  const engine = new NullEngine();
  const card = mirrorCard(engine);
  const scene = new Scene(engine);
  const kit = new CityKit(scene, new ToonMaterials(scene), null, kitData, { labels: false });
  const eye = new Vector3(0, 2, 0);
  const camera = seen ? new FreeCamera("eye", eye, scene) : null;
  const views = new DroneViews({ scene, kit: () => kit, props: () => props, world: () => null, patrolWorld: () => patrolWorld, patrolPlan: () => [], eye: () => eye, quality: "high", ...deps });
  const mesh = () => scene.getMeshByName("drones") as Mesh;
  return {
    views,
    card,
    eye,
    mesh,
    /** The camera where the frame draws from: at the eye, turned by `yaw`, `pitch` down. */
    look: (yaw: number, pitch: number): void => {
      camera!.position.copyFrom(eye);
      camera!.rotation.set(pitch, yaw, 0);
    },
    planes: (): readonly Plane[] => {
      scene.updateTransformMatrix(true);
      return scene.frustumPlanes;
    },
    /** The scene asks whether the mesh is in the view, as it does in every frame, and sends what is; whether it draws it. */
    draw(): boolean {
      card.floats = 0;
      return mesh().isEnabled() && mesh().isInFrustum([...this.planes()]);
    },
    /** Vertices sent since: a position and a normal each. */
    sent: () => card.floats / 6,
  };
};

/** The card's triangles of the mesh that reach into the view: by their first index, their corners' positions and normals. */
const picture = (s: ReturnType<typeof setup>, planes: readonly Plane[]): Map<number, readonly number[]> => {
  const [pos, nor, idx] = [s.card.of(s.mesh(), "position"), s.card.of(s.mesh(), "normal"), s.mesh().getIndices()!];
  // Each vertex's sides: a bit for every plane it is past (a tenth of a millimetre for the 32-bit numbers).
  const past = new Uint8Array(pos.length / 3);
  planes.forEach(({ normal: { x, y, z }, d }, bit) => {
    for (let v = 0; v < past.length; v++) if (x * pos[v * 3]! + y * pos[v * 3 + 1]! + z * pos[v * 3 + 2]! + d < 1e-4) past[v]! |= 1 << bit;
  });
  const same = (a: number, b: number) => pos[a * 3] === pos[b * 3] && pos[a * 3 + 1] === pos[b * 3 + 1] && pos[a * 3 + 2] === pos[b * 3 + 2];
  const out = new Map<number, readonly number[]>();
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [idx[i]!, idx[i + 1]!, idx[i + 2]!];
    // Out of the view when all of it is past one plane; folded when all of it is one point.
    if ((past[a]! & past[b]! & past[c]!) !== 0 || (same(a, b) && same(b, c))) continue;
    out.set(i, [a, b, c].flatMap((v) => [pos[v * 3]!, pos[v * 3 + 1]!, pos[v * 3 + 2]!, nor[v * 3]!, nor[v * 3 + 1]!, nor[v * 3 + 2]!]));
  }
  return out;
};

const lane = (z: number, seed: number): DroneLane => ({ points: Array.from({ length: 51 }, (_, i) => ({ x: -100 + i * 4, z })), levels: Array.from({ length: 51 }, () => 14), length: 200, seed });
const LANES = [lane(30, 7), lane(-25, 3), lane(60, 11)];
/** A low patrol's beat beside the eye, over the paving at 0. */
const PATROL_LANE: PatrolLane = { points: [0, 1, 2, 3, 4, 5].map((i) => ({ x: i * 4 - 30, z: 0 })), grounds: [0, 0, 0, 0, 0, 0], length: 20, seed: 7, quiet: false, square: 0, ceilings: [PATROL_CEILING, PATROL_CEILING], roofs: [PATROL_CEILING, PATROL_CEILING] };
const city: Partial<DroneViewsDeps> = {
  world: (() => {
    const world: DroneWorld = { axes: [], roads: [], buildings: [], groundAt: () => 0 };
    return () => world;
  })(),
  plan: () => LANES,
};

describe("the drones in the view (ADR-0079, stage 4)", () => {
  it("draw the picture every drone written would, along a walk that turns, looks up and down, and passes under them", () => {
    const seen = setup({ deps: city });
    const every = setup({ deps: city, camera: false });
    let triangles = 0;
    let sent = 0;
    for (let f = 0; f < 150; f++) {
      const pose = at(Math.sin(f / 9) * 6, 4.6 + Math.sin(f / 5) * 2, 6 + Math.cos(f / 13) * 9, f / 20);
      for (const s of [seen, every]) {
        s.eye.set(Math.sin(f / 40) * 60, 1.7, Math.cos(f / 60) * 10 - 10);
        s.views.scout(9, f > 70 && f < 90 ? null : pose, true);
        s.views.update(f % 5 === 0 ? 0.3 : 1 / 60, false);
      }
      // The camera turns after the drones took their places, as in the renderer's frame.
      seen.look(f / 11, Math.sin(f / 7) * 0.8);
      seen.draw();
      sent += seen.sent();
      expect(seen.views.stats).toEqual(every.views.stats);
      const planes = seen.planes();
      const [a, b] = [picture(seen, planes), picture(every, planes)];
      expect(a.size, `frame ${f}`).toBe(b.size);
      for (const [i, corners] of b) if (corners.some((x, k) => a.get(i)![k] !== x)) throw new Error(`frame ${f}: triangle ${i} differs`);
      triangles += a.size;
    }
    expect(triangles).toBeGreaterThan(10_000);
    expect(sent / 150).toBeLessThan(seen.card.of(seen.mesh(), "position").length / 3 / 5);
  });

  it("cost no vertex out of the view, light and all; one that leaves folds once, one that comes in is there in the same frame", () => {
    const s = setup();
    // 15 m behind the camera, 6 m up: its light on the paving behind it.
    s.views.scout(1, at(0, 6, -15), true);
    s.views.update(1 / 60, false);
    s.look(0, 0.2);
    expect(s.draw()).toBe(false);
    expect(s.sent()).toBe(0);
    // The camera turns to it between the drones' update and the drawing.
    s.views.update(1 / 60, false);
    s.look(Math.PI, 0.2);
    expect(s.draw()).toBe(true);
    expect(s.sent()).toBe(PATROL.vertexCount);
    expect(picture(s, s.planes()).size).toBeGreaterThan(100);
    s.views.update(1 / 60, false);
    s.look(0, 0.2);
    expect(s.draw()).toBe(false);
    expect(s.sent()).toBe(PATROL.vertexCount);
    // Nothing of it is left where it was.
    s.look(Math.PI, 0.2);
    expect(picture(s, s.planes()).size).toBe(0);
    s.look(0, 0.2);
    s.views.update(1 / 60, false);
    expect(s.draw()).toBe(false);
    expect(s.sent()).toBe(0);
    // Back in the view it is whole again, with the pool that has lain there all along.
    s.look(Math.PI, 0.2);
    expect(s.draw()).toBe(true);
    const all = setup({ camera: false });
    all.views.scout(1, at(0, 6, -15), true);
    all.views.update(4 / 60, false);
    expect(picture(s, s.planes()).size).toBe(picture(all, s.planes()).size);
  });

  it("are asked for by the scene itself as it draws, once, by the planes of the camera as it stands then", () => {
    const s = setup();
    s.views.scout(1, at(0, 6, -15), true);
    s.views.update(1 / 60, false);
    const scene = s.mesh().getScene();
    s.look(0, 0.2);
    s.card.floats = 0;
    scene.render();
    expect(s.sent()).toBe(0);
    s.look(Math.PI, 0.2);
    scene.render();
    expect(s.sent()).toBe(PATROL.vertexCount);
    expect(scene.getActiveMeshes().data.slice(0, scene.getActiveMeshes().length)).toContain(s.mesh());
  });

  it("shows the pool of a drone over the frame's top, also where it lies lower than the drone's own column", () => {
    const pooled = (x: number, pitch: number, z = 4): { drawn: boolean; pool: number } => {
      const s = setup();
      s.views.scout(1, at(x, 5, z), true);
      s.views.update(1 / 60, false);
      s.look(0, pitch);
      const drawn = s.draw();
      return { drawn, pool: picture(s, s.planes()).size };
    };
    // Looking 0.5 rad down: the top of the frame 0.1 under the horizon, the drone 0.6 over it, its pool in the middle.
    const over = pooled(0, 0.5);
    expect(over.drawn).toBe(true);
    // The pool alone, none of the body's: its fan and its band, two triangles a quad.
    expect(over.pool).toBe(POOL_SEGMENTS * 4);
    // Its rim reaches 0.4 m past the edge at x = 1 to the paving 3 m lower: only that is in the frame.
    const low = pooled(0.6, 1.25);
    expect(low.drawn).toBe(true);
    expect(low.pool).toBeGreaterThan(0);
    // Looking up over a drone further on: neither it nor its pool.
    expect(pooled(0, -1.45, 12)).toEqual({ drawn: false, pool: 0 });
  });

  it("holds a drone to the frame's edge by its model's reach, no more", () => {
    const body = Math.max(...Array.from({ length: PATROL.beam }, (_, v) => Math.hypot(PATROL.positions[v * 3]!, PATROL.positions[v * 3 + 1]!, PATROL.positions[v * 3 + 2]!)));
    const s = setup();
    s.views.scout(1, at(0, 30, 40), true);
    s.look(0, 0);
    const right = s.planes()[3]!;
    // Out past the frame's right side by so many of its reaches (measured along the plane's own normal).
    const drawnAt = (reaches: number): boolean => {
      const n = right.normal;
      const x = -(right.d + n.y * 2 + n.z * 40 + reaches * body * (Math.abs(n.x) + Math.abs(n.y) + Math.abs(n.z))) / n.x;
      s.views.scout(1, at(x, 2, 40), true);
      s.views.update(0, true);
      s.look(0, 0);
      return s.draw();
    };
    expect(drawnAt(0.9)).toBe(true);
    // Its lamps grown at 40 m reach past the model a little; at one and a half reaches nothing does.
    expect(drawnAt(1.5)).toBe(false);
  });

  it.each([
    // 90 m ahead its lamps are at their largest, grown past its model.
    ["far, by its lamps", { y: 2, low: 2, z: 90, pitch: 0 }],
    // Over the frame's top, 4 m ahead: only the rim of its pool is still in it.
    ["over the frame, by its pool's rim", { y: 5, low: 0, z: 4, pitch: 0.5 }],
  ])("draws a drone sliding out over the frame's side as long as any of it is in: %s", (_, { y, low, z, pitch }) => {
    const [seen, every] = [setup(), setup({ camera: false })];
    let last = 0;
    for (let k = 0; k < 70; k++) {
      seen.look(0, pitch);
      // Out over the left side, where the paving lies at 0.
      const { normal: n, d } = seen.planes()[2]!;
      const x = -(d + n.y * low + n.z * z) / n.x - k * 0.04;
      for (const s of [seen, every]) {
        s.views.scout(1, at(x, y, z, 0.7), true);
        s.views.update(1 / 60, false);
      }
      seen.look(0, pitch);
      seen.draw();
      const [a, b] = [picture(seen, seen.planes()), picture(every, seen.planes())];
      expect(a.size, `step ${k}`).toBe(b.size);
      if (b.size > 0) last = k;
    }
    expect(last).toBeGreaterThan(10);
    expect(last).toBeLessThan(69);
  });

  it("keeps a drone whose outermost lamp alone is in, however it is turned", () => {
    // Turned by half its width, the frame's left side runs straight ahead of the eye: in are only the vertices right of
    // it. Far off the lamps are drawn at their largest: those at the tips end within 0.3 m of the drone's reach. Its pool
    // lies far under the frame.
    const [seen, every] = [setup(), setup({ camera: false })];
    for (const s of [seen, every]) s.eye.set(0, 100, 0);
    const half = Math.atan(2 * Math.tan(0.4));
    let edges = 0;
    for (let yaw = 0; yaw < Math.PI; yaw += Math.PI / 16) {
      for (let out = REACH - 0.35; out < REACH; out += out < REACH - 0.25 ? 0.005 : 0.05) {
        for (const s of [seen, every]) {
          s.views.scout(1, at(-out, 100, 150, yaw), true);
          s.views.update(1 / 60, false);
        }
        seen.look(half, 0);
        seen.draw();
        const all = picture(every, seen.planes()).size;
        expect(picture(seen, seen.planes()).size, `${out.toFixed(3)} m out, turned ${yaw.toFixed(2)}`).toBe(all);
        if (all > 0) edges = Math.max(edges, out);
      }
    }
    expect(edges, "a lamp's side in the frame").toBeGreaterThan(REACH - 0.3);
    expect(edges).toBeLessThan(REACH);
  });

  it("shows the pool on a step when the paving below it is under the frame and the drone over it", () => {
    const step = (x: number): number => (x > 1 ? 1.2 : 0);
    const raised: Partial<DroneViewsDeps> = { patrolWorld: () => world };
    const world: PatrolWorld = { ...patrolWorld, surfaceAt: step };
    const [seen, every] = [setup({ deps: raised }), setup({ deps: raised, camera: false })];
    for (const s of [seen, every]) {
      s.eye.set(0, 0.6, 0);
      s.views.scout(1, at(0.6, 6, 2), true);
      s.views.update(1 / 60, false);
    }
    // Up by half its height, the frame's lower side lies level at the eye: over the street, under the step's top.
    seen.look(0, -0.4);
    expect(seen.draw()).toBe(true);
    const all = picture(every, seen.planes()).size;
    expect(all).toBeGreaterThan(0);
    expect(all).toBeLessThan(POOL_SEGMENTS * 4);
    expect(picture(seen, seen.planes()).size).toBe(all);
  });

  it("has room for the two scouts the hunt flies", () => {
    const s = setup();
    for (const id of [1, 2, 3]) s.views.scout(id, at(id * 5 - 10, 30, 30), true);
    s.views.update(1 / 60, false);
    expect(s.views.stats.near).toBe(2);
  });
});

/** Where the pool of the one drone lies on the card: its middle and its rim's radius, from its last vertices. */
const poolOnCard = (s: ReturnType<typeof setup>): { readonly r: number; readonly x: number } => {
  const pos = s.card.of(s.mesh(), "position");
  const slot = s.views.slots.find((q) => q.shown)!;
  let [low, high] = [Infinity, -Infinity];
  for (let v = slot.offset + PATROL.beam; v < slot.offset + PATROL.vertexCount; v++) [low, high] = [Math.min(low, pos[v * 3]!), Math.max(high, pos[v * 3]!)];
  return { r: (high - low) / 2, x: (high + low) / 2 };
};

describe("a patrol's pool (ADR-0058 stage 7b)", () => {
  /** A drone 5 m over the paving at x = -10, the eye `away` from it: the pool's radius on the card. */
  const pool = () => {
    const s = setup({ camera: false });
    /** The drone gone for a frame, then the eye `away` from it, back in its place. */
    return (away: number, gone = false): number => {
      if (gone) {
        s.views.scout(1, null);
        s.views.update(0, true);
      }
      s.views.scout(1, at(-10, 5, 0), true);
      s.eye.set(-10 + Math.sqrt(away ** 2 - 1), 4, 0);
      s.views.update(0, true);
      return poolOnCard(s).r;
    };
  };

  it("shrinks to nothing over the last 20 m of the near model's 70", () => {
    const full = pool()(30);
    expect(full).toBeGreaterThan(1);
    expect(pool()(51)).toBeCloseTo(full * 0.95, 2);
    expect(pool()(60)).toBeCloseTo(full * 0.5, 2);
    expect(pool()(69)).toBeCloseTo(full * 0.05, 2);
  });

  it("is laid again when its radius changes by over 0.1 m, not by less", () => {
    const r = pool();
    const first = r(60);
    // 1 m nearer: 0.07 m wider; 2 m: 0.15 m.
    expect(r(59)).toBe(first);
    expect(r(58)).toBeCloseTo((first * 12) / 10, 2);
    // A drone that takes the slot anew lays its own.
    expect(r(57, true)).toBeCloseTo((first * 13) / 10, 2);
  });

  it("is laid again when the drone has moved by over a centimetre, not by less", () => {
    const s = setup({ camera: false });
    const x = (to: number): number => {
      s.views.scout(1, at(to, 5, 0), true);
      s.eye.set(to, 4, 10);
      s.views.update(0, true);
      return poolOnCard(s).x;
    };
    const first = x(-10);
    expect(first).toBeCloseTo(-10, 4);
    expect(x(-9.993)).toBe(first);
    expect(x(-9.98)).toBeCloseTo(-9.98, 4);
  });

  it("goes with the drone, in the view or not, and its light of the scene with it", () => {
    const lights: [(PointLightDef | null)[], (PointLightDef | null)[]] = [[], []];
    const deps = (k: 0 | 1): Partial<DroneViewsDeps> => ({ patrolPlan: () => [PATROL_LANE], light: (_, l) => void lights[k].push(l) });
    const [seen, every] = [setup({ deps: deps(0) }), setup({ deps: deps(1), camera: false })];
    for (let f = 0; f < 700; f++) {
      for (const s of [seen, every]) s.views.update(0.25, false);
      // The camera never looks its way: the drone flies behind it.
      seen.look(Math.PI / 2, 0);
      if (seen.mesh()) expect(seen.draw()).toBe(false);
    }
    expect(lights[1].filter((l) => l !== null).length).toBeGreaterThan(5);
    expect(lights[0]).toEqual(lights[1]);
  });
});

describe("the searchlight's light in the scene (G-2091)", () => {
  /** A patrol hanging low over the paving in front of the eye, and the light the scene was given last. */
  const lit = () => {
    let lanes: readonly PatrolLane[] = [];
    let world: PatrolWorld = { ...patrolWorld };
    const lamp: { is: PointLightDef | null; asked: number } = { is: null, asked: 0 };
    const deps: Partial<DroneViewsDeps> = {
      light: (_, def) => {
        lamp.is = def;
        lamp.asked++;
      },
      patrolWorld: () => world,
      patrolPlan: () => lanes,
    };
    const s = setup({ deps, camera: false });
    /** The chunks round her are other ones: the lanes are planned again. */
    const fly = (next: readonly PatrolLane[]) => {
      lanes = next;
      world = { ...patrolWorld };
      s.views.update(1 / 60, false);
    };
    return { ...s, lamp, fly };
  };
  it("goes out with the last drone, indoors or after a jump to streets without any, and comes back with the next", () => {
    const { views, lamp, fly } = lit();
    fly([PATROL_LANE]);
    for (let i = 0; i < 4000 && !lamp.is; i++) views.update(0.25, false);
    expect(lamp.is).not.toBeNull();
    fly([]);
    expect(views.stats).toMatchObject({ patrols: 0, patrolsDrawn: 0, meshes: 0 });
    expect(lamp.is).toBeNull();
    // Told once, not every frame without drones.
    const { asked } = lamp;
    for (let i = 0; i < 5; i++) views.update(1 / 60, false);
    expect(lamp.asked).toBe(asked);
    fly([PATROL_LANE]);
    for (let i = 0; i < 4000 && !lamp.is; i++) views.update(0.25, false);
    expect(lamp.is).not.toBeNull();
  });
});
