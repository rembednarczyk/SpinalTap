import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { type PrepareStage, type RenderPort, SCENERY_NEAR_RADIUS, type Vec3, type ViewDescriptor } from "@seki/core";
import { ScenerySync, WORLD_SCENERY_CATALOG, groundY } from "@seki/sim";
import { afterAll, describe, expect, it } from "vitest";
import { FreeCamera, RawTexture, Scene, Vector3 } from "../src/babylon";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import type { CharacterViews } from "../src/renderer/character-views";
import type { Cell } from "../src/renderer/mapcity/map-cells";
import { MapCity, type MapView } from "../src/renderer/mapcity/map-city";
import { type P2, centroid, distanceToBox } from "../src/renderer/mapcity/polygon";
import { RendererLoading, START_REACH, cityBuild } from "../src/renderer/renderer-loading";
import type { Stage } from "../src/renderer/stage";

/**
 * ADR-0115 B1: behind the loading screen the map city builds the cells round the player's place
 * (the scenery's near ring) and the city stage ends with them; the cells beyond come in the game's
 * frames, a slice each, nearest first. A load far from the start waits for the cells round the
 * save's place. The renderer's loading part is the real one over a NullEngine scene; the city gets
 * the buildings of the scenery's rings (the ground of the whole city would only make it slow), and
 * in the start prepared with its ground, whose picture is compared, the water and the ground by the
 * start and by the reach's edge.
 */

const START = { x: 319.6, z: -64.9 };
/**
 * A save on the far side of Podzamcze, 1 km from the start: its rings hold the start's cells too,
 * beyond its reach (on Nabrzeże every cell of the rings is within it, so where they wait is not seen).
 */
const SAVED = { x: 1020, z: 685 };

/** What a world's map city takes of the scenery: a view and where it stands. */
type Keep = (view: ViewDescriptor, at: Vec3) => boolean;
const buildings: Keep = (view) => view.kind === "building";
/**
 * The buildings, every water and the ground whose middle lies by the start or by the edge of its
 * reach (`START_REACH` ± 150 m), where cells in reach meet cells left for the game (#1376's check).
 * The ground of the whole city would make the test some 4 s slower.
 */
const groundAndWater: Keep = (view, at) => {
  if (view.kind !== "ground") return view.kind === "building";
  if (view.surface === "water" || view.surface === "basin") return true;
  const c = centroid(view.outline.map((p) => ({ x: p.x + at.x, z: p.z + at.z })));
  const d = Math.hypot(c.x - START.x, c.z - START.z);
  return d < 100 || Math.abs(d - START_REACH) < 150;
};

const world = (keep: Keep = buildings, props: Promise<unknown> = Promise.resolve(), models: readonly Promise<unknown>[] = []) => {
  const scene = new Scene(new NullEngine());
  const materials = new ToonMaterials(scene);
  // Each look at the clock takes 10 ms: a slice of the frame (8 ms) builds one cell.
  let clock = 0;
  const city = new MapCity({ scene, materials, shadow: null, quality: "high", signAtlas: RawTexture.CreateRGBATexture(new Uint8Array(4), 1, 1, scene), now: () => (clock += 10) });
  const port = {
    spawn: (id, view, t) => {
      if (keep(view, t.position)) city.spawn(id, view as MapView, t.position);
    },
    despawn: (id) => city.despawn(id),
  } as Partial<RenderPort> as RenderPort;
  const sync = new ScenerySync(port, WORLD_SCENERY_CATALOG);
  // No shaders to compile without a GPU: the scene is ready at once.
  scene.whenReadyAsync = async () => {};
  scene.isReady = () => true;
  new FreeCamera("eye", Vector3.Zero(), scene);
  const loading = new RendererLoading({
    stage: { scene, pacer: { canDraw: true, canWarmUp: true, drawn: () => {} } } as unknown as Stage,
    materials,
    shadow: { update: () => null } as unknown as MoonShadow,
    characters: { modelLoading: { start: () => models, clothes: () => () => false, meshes: () => [], rest: () => {} } } as unknown as CharacterViews,
    cityKit: () => props,
    props: () => props,
    cityWaiting: () => city.waitingInReach,
    gbuffer: null,
  });
  const cells = (city as unknown as { cells: Map<string, Cell> }).cells;
  const due = () => [...cells.values()].filter((c) => c.dirty || c.signsDirty);
  /** A renderer frame with the player at `place` (`BabylonRenderer.frame`): the rings, the flush, the update, the loading's tick. */
  const frame = (place: P2, whole = false) => {
    sync.sync(place, []);
    const build = loading.cityBuild(whole, place, 16);
    city.flush(build.slice, build.from, build.reach);
    const eye = { x: place.x, y: groundY(place.x, place.z) + 1.7, z: place.z };
    city.pace = loading.pace;
    city.update(1 / 60, eye, false, null, eye, eye);
    loading.tick();
  };
  /**
   * A start at `place` behind the loading screen, its frames till the preparation is over: the
   * cells due when the city stage ended and those still due once the preparation is over.
   */
  const prepare = async (place: P2) => {
    sync.sync(place, []);
    const seen: { atCityEnd: Cell[] | null } = { atCityEnd: null };
    let over = false;
    const onProgress = (_: number, stage: PrepareStage) => {
      if (stage === "shaders") seen.atCityEnd ??= due();
    };
    void loading.prepare({ x: place.x, y: 0, z: place.z }, onProgress).then(() => (over = true));
    for (let f = 0; f < 200; f++) {
      await new Promise((r) => setTimeout(r, 0));
      if (over) break;
      frame(place);
    }
    expect(over).toBe(true);
    return { atCityEnd: seen.atCityEnd ?? [], afterPrep: due() };
  };
  const inReach = (c: Cell, at: P2) => distanceToBox(at.x, at.z, c.bounds) <= START_REACH;
  /** What the cells kept draw: their plaques' names and the shape of their far, sign, ground and water meshes. */
  const picture = (keep: (c: Cell) => boolean) => {
    const sum = (m: Cell["far"]) => {
      const p = m?.getVerticesData("position");
      if (!p) return "none";
      let s = 0;
      for (let i = 0; i < p.length; i += 3) s += p[i]! * 1.3 + p[i + 1]! * 0.7 + p[i + 2]!;
      return `${p.length / 3}:${s.toFixed(2)}`;
    };
    return new Map([...cells].filter(([, c]) => keep(c)).map(([k, c]) => [k, `${[...c.names].sort().join("|")} far ${sum(c.far)} signs ${sum(c.signs)} ground ${sum(c.ground)} water ${sum(c.water)}`]));
  };
  return { scene, city, cells, due, frame, loading, prepare, inReach, sync, port, picture };
};

/**
 * The start behind the loading screen with its ground and water, prepared once (G-1474): the test
 * of what it built and the test comparing it with a flush of everything share it, whichever runs
 * first prepares it, and neither changes it. Prepared in the comparison too, it was over 75% of its
 * time limit on CI.
 */
let started: Promise<{ w: ReturnType<typeof world>; atCityEnd: Cell[]; afterPrep: Cell[] }> | null = null;
const startWithGround = () =>
  (started ??= (async () => {
    const w = world(groundAndWater);
    return { w, ...(await w.prepare(START)) };
  })());

describe("the start's city behind the loading screen (ADR-0115 B1)", () => {
  afterAll(async () => (await started)?.w.scene.dispose());

  it("builds every cell within the near ring of the start and ends the city stage before any beyond", async () => {
    const w = world();
    const { atCityEnd, afterPrep } = await w.prepare(START);
    const cells = [...w.cells.values()];
    const near = cells.filter((c) => w.inReach(c, START));
    expect(near.length).toBeGreaterThan(20);
    for (const c of near) expect(c.dirty || c.signsDirty).toBe(false);
    // The cells beyond wait, unbuilt, through the city stage and the rest of the preparation.
    expect(atCityEnd.length).toBeGreaterThan(5);
    for (const c of atCityEnd) expect(w.inReach(c, START)).toBe(false);
    expect(afterPrep.map((c) => c.bounds)).toEqual(atCityEnd.map((c) => c.bounds));
    for (const c of afterPrep) expect(c.far).toBeNull();
    // Their frames change nothing: the wet probe is not drawn again for them (each of its renders is six faces).
    expect(w.city.flush(Infinity, START, START_REACH)).toBe(false);
    w.scene.dispose();
  });

  it("builds no near detail before the props files it is built with come, then all of it before the city stage ends (G-2132)", async () => {
    let come = () => {};
    const w = world(buildings, new Promise<void>((r) => (come = r)));
    const near = () => [...w.cells.values()].filter((c) => c.near !== null).length;
    const stages: PrepareStage[] = [];
    let atCityEnd: number | null = null;
    w.sync.sync(START, []);
    const over = w.loading.prepare({ x: START.x, y: 0, z: START.z }, (_, stage) => {
      stages.push(stage);
      if (stage === "shaders") atCityEnd ??= w.city.waitingInReach;
    });
    const frames = async (n: number) => {
      for (let f = 0; f < n; f++) {
        await new Promise((r) => setTimeout(r, 0));
        w.frame(START);
      }
    };
    await frames(5);
    expect([w.city.pace, near(), stages.at(-1)]).toEqual(["hold", 0, "models"]);
    // The far blocks stand meanwhile, and the start waits for the detail.
    expect(w.city.waitingInReach).toBeGreaterThan(3);
    expect(w.city.flush(Infinity, START, START_REACH)).toBe(false);
    come();
    await frames(1);
    expect([w.city.pace, near()]).toEqual(["start", 2]);
    await frames(40);
    await over;
    w.frame(START);
    expect([w.city.pace, atCityEnd]).toEqual(["play", 0]);
    expect(near()).toBeGreaterThan(4);
    w.scene.dispose();
  });

  it("holds the detail for the props alone, not for the models still on their way, and not past the city kit's stage (G-2132)", async () => {
    const start = async (props: Promise<unknown>, models: readonly Promise<unknown>[]) => {
      const w = world(() => false, props, models);
      void w.loading.prepare({ x: START.x, y: 0, z: START.z }, () => {});
      const paces: [string, number][] = [];
      for (let f = 0; f < 4000 && paces.length < 2; f++) {
        if (f < 3 || f % 100 === 0) await new Promise((r) => setTimeout(r, 0));
        if (paces.at(-1)?.[0] !== w.loading.pace) paces.push([w.loading.pace, f]);
        w.loading.tick();
      }
      // Back to the title: the game's pace again.
      w.loading.cancel();
      expect(w.loading.pace).toBe("play");
      w.scene.dispose();
      return paces;
    };
    const never = new Promise(() => {});
    expect((await start(Promise.resolve(), [never]))[0]![0]).toBe("start");
    // Props that never answer: given up on after 1800 frames, and the detail is built without them.
    const paces = await start(never, []);
    expect(paces.map(([p]) => p)).toEqual(["hold", "start"]);
    expect(paces[1]![1]).toBeGreaterThanOrEqual(1800);
    expect(paces[1]![1]).toBeLessThanOrEqual(1900);
  });

  it("hands its pace on to the street furniture (G-2132)", () => {
    const w = world();
    const items = Array.from({ length: 6 }, (_, i) => ({ prop: "bench" as const, x: i * 3, y: 0, z: 0, yaw: 0, variant: 0 }));
    w.city.spawn(9001 as Parameters<typeof w.city.spawn>[0], { kind: "street-props", items } as MapView, { x: START.x, y: 0, z: START.z });
    const eye = { x: START.x, y: 2, z: START.z };
    const detail = (pace: typeof w.city.pace) => {
      w.city.pace = pace;
      w.city.flush();
      for (let f = 0; f < 20; f++) w.city.update(1 / 60, eye, false);
      return w.city.meshes.filter((m) => /^props-[-\d]/.test(m.name)).length;
    };
    expect([detail("hold"), detail("whole")]).toEqual([0, 1]);
    w.scene.dispose();
  });

  it("ends the city stage with the cells round the start built with their ground and water, those by the reach's edge too", async () => {
    const { w, atCityEnd } = await startWithGround();
    const round = [...w.cells.values()].filter((c) => w.inReach(c, START));
    expect(round.length).toBeGreaterThan(20);
    for (const c of round) expect(c.dirty || c.signsDirty).toBe(false);
    expect(round.filter((c) => c.ground !== null && distanceToBox(START.x, START.z, c.bounds) > START_REACH - 150).length).toBeGreaterThan(5);
    expect(round.filter((c) => c.water !== null).length).toBeGreaterThan(0);
    // What waits is beyond the reach.
    expect(atCityEnd.length).toBeGreaterThan(5);
    for (const c of atCityEnd) expect(w.inReach(c, START)).toBe(false);
  });

  /**
   * The cells round the start, west and east of it, each half its own test (G-1816: one reference of every cell of the
   * rings went past 75% of the 20 s limit on CI). Each half's reference is a world of the same scenery with only that
   * half's cells left in it, all built at once, as a flush of everything builds them (`cityBuild` of a game stepped by
   * hand): a cell's build reads the scenery round it (its neighbours' buildings, the ground and water), not the other
   * cells, so the cells beyond the reach and those of the other half, which nothing here reads, are not built. The two
   * halves together match the reference of every cell, cell by cell (measured on 20.12).
   */
  const west = (c: Cell) => (c.bounds.minX + c.bounds.maxX) / 2 < START.x;
  it.each([
    ["west", west],
    ["east", (c: Cell) => !west(c)],
  ] as const)("ends the city stage with the cells round the start, %s of it, as a flush of everything builds them, their ground and water too", async (_, side) => {
    const { w } = await startWithGround();
    const round = (c: Cell) => w.inReach(c, START);
    const half = (c: Cell) => round(c) && side(c);
    const whole = world(groundAndWater);
    whole.sync.sync(START, []);
    for (const [key, c] of whole.cells) if (!half(c)) whole.cells.delete(key);
    for (let f = 0; f < 3; f++) whole.frame(START, true);
    expect(whole.due()).toHaveLength(0);
    expect(w.picture(round).size).toBeGreaterThan(20);
    // What is compared holds ground in cells by the reach's edge, next to cells left for the game, and water.
    const kept = [...w.cells.values()].filter(round);
    expect(kept.filter((c) => c.ground !== null && distanceToBox(START.x, START.z, c.bounds) > START_REACH - 150).length).toBeGreaterThan(5);
    expect(kept.filter((c) => c.water !== null).length).toBeGreaterThan(0);
    const shown = w.picture(half);
    expect(shown.size).toBeGreaterThan(10);
    expect(shown).toEqual(whole.picture(half));
    whole.scene.dispose();
  });

  it("leaves the cells beyond to the game's frames: a slice each, nearest the player first, till none is due", async () => {
    const w = world();
    const { afterPrep } = await w.prepare(START);
    let left = afterPrep.length;
    for (let f = 0; f < 100 && left > 0; f++) {
      const before = w.due();
      const nearest = Math.min(...before.map((c) => distanceToBox(START.x, START.z, c.bounds)));
      w.frame(START);
      const built = before.filter((c) => !c.dirty && !c.signsDirty);
      expect(built).toHaveLength(1);
      expect(distanceToBox(START.x, START.z, built[0]!.bounds)).toBe(nearest);
      left = w.due().length;
    }
    expect(left).toBe(0);
    expect(w.city.waiting).toBe(0);
    w.scene.dispose();
  });

  it("waits, on a load far from the start, for the cells round the save's place", async () => {
    const w = world();
    await w.prepare(START);
    // The load: the renderer cleared, the rings round the save's place, 1 km from the start.
    for (const id of w.city.ids()) w.port.despawn(id);
    w.sync.reset();
    const { atCityEnd } = await w.prepare(SAVED);
    const near = [...w.cells.values()].filter((c) => w.inReach(c, SAVED));
    expect(near.length).toBeGreaterThan(20);
    for (const c of near) expect(c.dirty || c.signsDirty).toBe(false);
    // What waits is beyond the save's reach, the cells round the start among it.
    expect(atCityEnd.filter((c) => w.inReach(c, START)).length).toBeGreaterThan(5);
    for (const c of atCityEnd) expect(w.inReach(c, SAVED)).toBe(false);
    w.scene.dispose();
  });

  it("builds whole in a game stepped by hand, round the start behind the loading screen, round the title's camera, in a slice in play", () => {
    const place = { x: 1, z: 2 };
    const eye = { x: 146, z: -49 };
    expect(cityBuild(true, START, place, 16)).toEqual({ slice: Infinity, from: place, reach: Infinity });
    expect(cityBuild(false, START, place, 16)).toEqual({ slice: Infinity, from: START, reach: SCENERY_NEAR_RADIUS });
    expect(cityBuild(false, START, place, 16, eye)).toEqual({ slice: Infinity, from: START, reach: SCENERY_NEAR_RADIUS });
    expect(cityBuild(false, null, place, 16, eye)).toEqual({ slice: 8, from: eye, reach: SCENERY_NEAR_RADIUS });
    expect(cityBuild(false, null, place, 16)).toEqual({ slice: 8, from: place, reach: Infinity });
  });
});
