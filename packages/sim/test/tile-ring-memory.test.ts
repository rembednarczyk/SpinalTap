import { describe, expect, it, vi } from "vitest";
import { MAP_TILE_DRAW_RADIUS, MAP_TILE_DRAW_UNLOAD_RADIUS, MAP_TRAFFIC_ROUTES_FILE, type MapTileId, type MapTileLayer, type MapTilePort, mapTileReach, mapTilesWithin } from "@seki/core";
import { CONTENT_REACH } from "../src/content/lublin/content-reach.generated";
import { RingMemory } from "../src/content/lublin/ring-memory";
import { type HeldTiles, MapTileRegistry, MapTileStream, TILE_RETRY_FRAMES, TrafficLayers, firstMapTiles, withContentReach } from "../src/content/lublin/tiles";
import { TrafficRing } from "../src/content/lublin/traffic-layers";
import { INDEX, QUAY, START, load, read } from "./fixtures/tile-registry";

/*
 * The rings of the map's tiles kept between the frames (ADR-0079 E3b, stage 3): the stream asks for the same tiles, lets
 * the same go and in the same order as with every ring made anew at each asking, over a walk of 2.5 km with tiles
 * coming late and failing; standing makes no ring, walking each of the three once a frame, a tile coming or going
 * each once more at most. The content's layers are stubs of the index (the rings read no content), the traffic's the map's.
 */

const TABLE = read(MAP_TRAFFIC_ROUTES_FILE);
const TRAFFIC = new Map(INDEX.tiles.map((t) => [t.id, load(t.id, "traffic")] as const));
const layer = (id: MapTileId, what: MapTileLayer): unknown => {
  if (what === "traffic") return TRAFFIC.get(id);
  return what === "props" ? { format: INDEX.format, props: {} } : { format: INDEX.format, chunks: INDEX.tiles.find((t) => t.id === id)!.chunks.map((c) => ({ id: c.id, bounds: c.bounds })) };
};
const contentOf = (id: MapTileId) => ({ chunks: layer(id, "chunks"), props: layer(id, "props") });

interface Point {
  x: number;
  z: number;
}

/** The tiles round `at` as `openMapTiles` holds them, in no global slot, the content's rows of tiles read through `reach`. */
const openAt = (at: Point, reach = CONTENT_REACH): HeldTiles => {
  const first = firstMapTiles(INDEX, at);
  const layers = new TrafficRing(INDEX, TABLE).wanted(at.x, at.z, first);
  return {
    registry: new MapTileRegistry(INDEX, (id) => layer(id, "map"), new Map(first.map((id) => [id, contentOf(id)])), reach),
    traffic: new TrafficLayers(INDEX, TABLE, new Map(layers.map((id) => [id, TRAFFIC.get(id)]))),
  };
};

/** The content's ring made anew, from the core's radii and the baked rows. */
const contentRing = (registry: MapTileRegistry, x: number, z: number): MapTileId[] => {
  const within = (radius: number) => new Set(withContentReach(INDEX, mapTilesWithin(INDEX, x, z, radius), CONTENT_REACH));
  const [near, kept] = [within(MAP_TILE_DRAW_RADIUS), within(MAP_TILE_DRAW_UNLOAD_RADIUS)];
  return INDEX.tiles.map((t) => t.id).filter((id) => near.has(id) || (registry.has(id) && kept.has(id)));
};

/** The same tiles with every ring made anew at each asking, as before the memory. */
const anew = ({ registry, traffic }: HeldTiles): HeldTiles => {
  Object.assign(registry, { wanted: (x: number, z: number) => contentRing(registry, x, z) });
  Object.assign(traffic, {
    wanted: (x: number, z: number, content: Iterable<MapTileId>) => traffic.ring.wanted(x, z, content),
    toLeave: (x: number, z: number, content: Iterable<MapTileId>) => {
      const keep = traffic.ring.wanted(x, z, content, (i) => traffic.whole(i));
      return INDEX.tiles.map((t) => t.id).filter((id) => traffic.has(id) && !keep.includes(id));
    },
  });
  return { registry, traffic };
};

/** A port whose layers come `wait(id)` frames after they were asked for, or fail while `fails(id, n)` says so of the n-th asking; `asked` in order. */
const framePort = (wait: (id: MapTileId) => number, fails: (id: MapTileId, n: number) => boolean = () => false) => {
  const asked: string[] = [];
  const times = new Map<string, number>();
  let coming: { left: number; settle: () => void }[] = [];
  const port: MapTilePort = {
    index: async () => INDEX,
    routes: async () => TABLE,
    load: (id, what) =>
      new Promise((resolve, reject) => {
        const name = `${id}.${what}`;
        const n = (times.get(name) ?? 0) + 1;
        times.set(name, n);
        asked.push(name);
        coming.push({ left: wait(id), settle: () => (fails(id, n) ? reject(new Error(`no ${name}`)) : resolve(layer(id, what))) });
      }),
  };
  /** One frame over: what is due comes in. */
  const frame = async (): Promise<void> => {
    for (const c of coming) if (--c.left < 0) c.settle();
    coming = coming.filter((c) => c.left >= 0);
    await new Promise((r) => setImmediate(r));
  };
  return { port, asked, frame };
};

/** A frame of the game (`SessionLoop.render`): is all in, ask and let go, what is stuck. */
const play = (stream: MapTileStream, at: Point): readonly unknown[] => {
  const ready = stream.ready(at);
  stream.pump(at, ready);
  return [ready, stream.stuck(at)];
};

describe("the rings of the map's tiles kept between the frames (ADR-0079 E3b, stage 3)", () => {
  it("asks, lets go and reports over 2.5 km of a walk as with every ring made anew, in the same order", async () => {
    const number = (id: MapTileId): number => INDEX.tiles.findIndex((t) => t.id === id);
    /** The stream walked from the start to the quay and part of the way back, stopping on the way: a line for each frame. */
    const walk = async (held: HeldTiles) => {
      const { port, asked, frame } = framePort((id) => number(id) % 9, (id, n) => number(id) % 4 === 0 && n === 1);
      const stream = new MapTileStream(held, port, { release: true });
      const gone: string[] = [];
      const [content, layers, release] = [held.registry.leave.bind(held.registry), held.traffic.leave.bind(held.traffic), stream.release.bind(stream)];
      held.registry.leave = (id) => (gone.push(id), content(id));
      held.traffic.leave = (id) => (gone.push(`${id}.traffic`), layers(id));
      stream.release = (at) => {
        const out = release(at);
        gone.push(`let go: ${out.join()}`);
        return out;
      };
      const lines: string[] = [];
      const total = { asked: 0, missing: 0, content: 0, layers: 0 };
      // One object moved in place, as the player's position is.
      const at = { ...START };
      const line = async (): Promise<void> => {
        const missing = stream.missing(at);
        const seen = [missing, ...play(stream, at)];
        total.asked += asked.length;
        total.missing += missing.length;
        total.layers += gone.filter((g) => g.endsWith(".traffic")).length;
        total.content += gone.filter((g) => /^-?\d+_-?\d+$/.test(g)).length;
        lines.push(JSON.stringify([at.x, at.z, seen, asked.splice(0), gone.splice(0), stream.inMemory()]));
        await frame();
      };
      for (const to of [{ x: QUAY.x, z: START.z }, QUAY, { x: QUAY.x - 600, z: QUAY.z }]) {
        const [from, far] = [{ ...at }, Math.hypot(to.x - at.x, to.z - at.z)];
        for (let d = 5; d < far; d += 5) {
          at.x = from.x + ((to.x - from.x) * d) / far;
          at.z = from.z + ((to.z - from.z) * d) / far;
          await line();
          // A stop now and then: the tiles come in, the failed ones are asked for again, and what is left goes.
          if (d % 400 === 0) for (let k = 0; k < 45; k++) await line();
        }
      }
      return { lines, total };
    };
    const kept = await walk(openAt(START));
    const before = await walk(anew(openAt(START)));
    expect(kept.lines.findIndex((l, i) => l !== before.lines[i])).toBe(-1);
    expect([kept.lines.length, kept.total]).toEqual([before.lines.length, before.total]);
    // The walk saw what it is about: hundreds of frames, tiles asked for, waited for and let go, content and layer.
    expect(kept.lines.length).toBeGreaterThan(900);
    for (const [what, n] of Object.entries(kept.total)) expect(n, what).toBeGreaterThan(0);
  });

  /** How often each ring was made since the last look: the content's, the traffic's to bring in and the traffic's to keep. */
  const counted = (at: Point) => {
    // A making of the content's ring reads the row of the tile under her twice: within the draw radius and the unload radius.
    const under = INDEX.tiles.find((t) => mapTileReach(t, at.x, at.z) === 0)!.id;
    let rows = 0;
    const held = openAt(at, new Proxy(CONTENT_REACH, { get: (t, id, r) => ((rows += Number(id === under)), Reflect.get(t, id, r) as readonly string[]) }));
    const ring = vi.spyOn(held.traffic.ring, "wanted");
    const made = (): number[] => {
      const whole = ring.mock.calls.filter((c) => c[3] !== undefined).length;
      const out = [rows / 2, ring.mock.calls.length - whole, whole];
      rows = 0;
      ring.mockClear();
      return out;
    };
    return { held, made };
  };

  it("makes no traffic's ring while the player stands, and each once a frame while she walks", () => {
    const { held, made } = counted(START);
    const stream = new MapTileStream(held, framePort(() => 0).port, { release: true });
    const at = { ...START };
    play(stream, at);
    made();
    for (let k = 0; k < 10; k++) play(stream, at);
    expect(made().slice(1)).toEqual([0, 0]);
    for (const [x, z] of [[0.1, 0], [0, 0.1], [-0.1, 0.1]] as const) {
      at.x += x;
      at.z += z;
      play(stream, at);
      expect(made().slice(1)).toEqual([1, 1]);
    }
  });

  it("makes no content's ring while the player stands, and one a frame while she walks", () => {
    const { held, made } = counted(START);
    const stream = new MapTileStream(held, framePort(() => 0).port, { release: true });
    const at = { ...START };
    play(stream, at);
    made();
    for (let k = 0; k < 10; k++) play(stream, at);
    expect(made()[0]).toBe(0);
    for (const [x, z] of [[0.1, 0], [0, 0.1], [-0.1, 0.1]] as const) {
      at.x += x;
      at.z += z;
      play(stream, at);
      expect(made()[0]).toBe(1);
    }
  });

  it("makes each ring once more at most when tiles came in or went, and none again while she stands on", async () => {
    const { held, made } = counted(START);
    const { port, frame } = framePort(() => 0);
    const stream = new MapTileStream(held, port, { release: true });
    // The quay's tiles come in, three held till they are let go of (the fourth goes at once, so the city is not whole),
    // the player standing at the start.
    const release = stream.hold(["9_0", "10_0", "9_1"]);
    const brought = stream.bring(QUAY);
    for (let k = 0; k < 4; k++) await frame();
    await brought;
    play(stream, START);
    play(stream, START);
    made();
    play(stream, START);
    expect(made()).toEqual([0, 0, 0]);
    const at = { ...START };
    release();
    // Standing, the frame that lets the content's tiles and their layers go, then the next, over what is left.
    const frames = [0, 0, 0].map(() => {
      const left = held.registry.tables.left!() + held.traffic.left();
      play(stream, at);
      return { made: made(), left: held.registry.tables.left!() + held.traffic.left() - left };
    });
    expect(frames).toEqual([{ made: [1, 0, 1], left: expect.any(Number) }, { made: [0, 0, 1], left: 0 }, { made: [0, 0, 0], left: 0 }]);
    expect(frames[0]!.left).toBeGreaterThan(1);
  });

  it("asks for a tile that did not come again after 30, 60 and 120 frames while the player stands", async () => {
    const at = { ...QUAY };
    const lost = firstMapTiles(INDEX, at)[0]!;
    const held = openAt(at);
    held.registry.leave(lost);
    const { port, asked, frame } = framePort(() => 0, () => true);
    const stream = new MapTileStream(held, port, { release: true });
    const tries: number[] = [];
    for (let k = 1; k <= 400; k++) {
      play(stream, at);
      if (asked.splice(0).includes(`${lost}.chunks`)) tries.push(k);
      await frame();
    }
    expect(tries.slice(1).map((k, i) => k - tries[i]!)).toEqual([TILE_RETRY_FRAMES, 2 * TILE_RETRY_FRAMES, 4 * TILE_RETRY_FRAMES]);
    expect(stream.stuck(at)).toEqual([lost]);
  });

  it("lets a tile go, content and layer, in the frame after its hold ends while the player stands", () => {
    const held = openAt(START);
    const stream = new MapTileStream(held, framePort(() => 9e9).port, { release: true });
    const far = held.registry.toLeave(QUAY.x, QUAY.z)[0]!;
    const layerFar = held.traffic.toLeave(QUAY.x, QUAY.z, contentRing(held.registry, QUAY.x, QUAY.z))[0]!;
    const release = stream.hold([far, layerFar]);
    for (let k = 0; k < 5; k++) stream.pump(QUAY);
    expect([held.registry.has(far), held.traffic.has(layerFar)]).toEqual([true, true]);
    release();
    stream.pump(QUAY);
    expect([held.registry.has(far), held.traffic.has(layerFar)]).toEqual([false, false]);
  });

  it("sees a tile leave between the letting go and the asking of one frame, and a late one come in", () => {
    // West of the start, a tile in past the draw radius and within the unload radius: kept while in, never asked for.
    const held = openAt(START);
    const at = { ...START };
    const ring = (registry: MapTileRegistry) => contentRing(registry, at.x, at.z);
    const edge = (): MapTileId | undefined => ring(held.registry).find((id) => !firstMapTiles(INDEX, at).includes(id));
    while (!edge()) at.x += 1;
    const tile = edge()!;
    const { port, asked } = framePort(() => 9e9);
    const stream = new MapTileStream(held, port, { release: true });
    expect(stream.release(at)).not.toContain(tile);
    held.registry.leave(tile);
    stream.pump(at, false);
    expect(asked).not.toContain(`${tile}.chunks`);
    expect(held.registry.wanted(at.x, at.z)).toEqual(ring(held.registry));
    // Its fetch from before comes in at last: the ring keeps it, and the frame does not let it go.
    held.registry.enter(tile, contentOf(tile));
    expect(held.registry.wanted(at.x, at.z)).toContain(tile);
    expect(stream.release(at)).toEqual([]);
    expect(held.registry.has(tile)).toBe(true);
    // As many tiles in as before, another one for it: still another ring.
    held.registry.leave(tile);
    held.registry.enter("9_0", contentOf("9_0"));
    expect(held.registry.wanted(at.x, at.z)).not.toContain(tile);
  });

  it("wants the layers next to the content's tiles as they are now, the player standing", () => {
    const { traffic } = openAt(START);
    const near = firstMapTiles(INDEX, START);
    const far = [...near, "10_1"];
    const made = [near, far].map((content) => traffic.ring.wanted(START.x, START.z, content));
    expect(made[1]!.length).toBeGreaterThan(made[0]!.length);
    expect([near, far, near].map((content) => traffic.wanted(START.x, START.z, content))).toEqual([made[0], made[1], made[0]]);
    // The next frame's to bring in, over the content as it is then.
    const enter = [near, far].map((content) => traffic.toEnter(START.x, START.z, content));
    expect(enter[1]!.length).toBeGreaterThan(enter[0]!.length);
  });

  it("keeps the layers of a route once its last one came in, the player standing, and lets them go once it is no longer whole", () => {
    // A place where a whole route a quarter tile further keeps a layer the ring would not bring in, and would no longer without it.
    const at = { x: 2344.6, z: -64.9 };
    const { traffic } = openAt(at);
    const content = firstMapTiles(INDEX, at);
    const kept = (): MapTileId[] => traffic.ring.wanted(at.x, at.z, content, (i) => traffic.whole(i));
    const tile: MapTileId = "0_-1";
    traffic.enter(tile, TRAFFIC.get(tile));
    expect(traffic.ring.wanted(at.x, at.z, content)).not.toContain(tile);
    expect(kept()).toContain(tile);
    expect(traffic.toLeave(at.x, at.z, content)).not.toContain(tile);
    traffic.leave(tile);
    expect(kept()).not.toContain(tile);
    const others = INDEX.tiles.map((t) => t.id).filter((id) => traffic.has(id) && !kept().includes(id));
    expect(traffic.toLeave(at.x, at.z, content)).toEqual(others);
    // Another layer in for it meanwhile, then it in for that one: as many as before, another ring.
    const other = INDEX.tiles.map((t) => t.id).find((id) => !traffic.has(id) && id !== tile && TRAFFIC.get(id))!;
    traffic.enter(other, TRAFFIC.get(other));
    traffic.toLeave(at.x, at.z, content);
    traffic.leave(other);
    traffic.enter(tile, TRAFFIC.get(tile));
    expect(kept()).toContain(tile);
    expect(traffic.toLeave(at.x, at.z, content)).not.toContain(tile);
  });
});

describe("a ring kept with what it was made of (`RingMemory`)", () => {
  it("is made again when x, z or a part is another, or there are more or fewer parts, and not otherwise", () => {
    const memory = new RingMemory();
    let makings = 0;
    const ask = (x: number, z: number, parts: readonly (string | number)[]) => memory.round(x, z, parts, () => [`${++makings}`])[0];
    expect([ask(0, 0, []), ask(0, 0, [])]).toEqual(["1", "1"]);
    expect([ask(1e-9, 0, []), ask(1e-9, 0, [])]).toEqual(["2", "2"]);
    expect([ask(1e-9, 1e-9, []), ask(1e-9, 1e-9, [])]).toEqual(["3", "3"]);
    expect([ask(1e-9, 1e-9, [1, "a"]), ask(1e-9, 1e-9, [1, "a"])]).toEqual(["4", "4"]);
    expect([ask(1e-9, 1e-9, [2, "a"]), ask(1e-9, 1e-9, [2, "b"]), ask(1e-9, 1e-9, [2, "b", "c"]), ask(1e-9, 1e-9, [2, "b"]), ask(1e-9, 1e-9, [2, "b"])]).toEqual(["5", "6", "7", "8", "8"]);
  });

  it("gives every asker one list none of them can change", () => {
    const { registry, traffic } = openAt(START);
    const content = registry.wanted(START.x, START.z);
    expect(registry.wanted(START.x, START.z)).toBe(content);
    const lists = [content, traffic.wanted(START.x, START.z, content)];
    for (const list of lists) expect(() => (list as string[]).sort()).toThrow(TypeError);
  });
});
