// @ts-expect-error The engine is typed for the browser; the test reads the files off disk.
import { readFileSync } from "node:fs";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Scene, Vector3 } from "../src/babylon";
import { fileRetriesOf } from "../src/file-retry";
import { ToonMaterials } from "../src/npr/toon-material";
import { type BlockView, CityKitLoader } from "../src/renderer/city-kit-loader";
import type { CityProps } from "../src/renderer/city-props";
import type { KitState } from "../src/renderer/dressing";
import type { Stage } from "../src/renderer/stage";
import type { CloseUpFiles } from "../src/renderer/vehicle-closeup-files";
import { nullRenderer } from "./fixtures/null-renderer";

/**
 * The city's files lost to the connection (G-2130): fetched again by the files' clock, put in only
 * behind the next loading screen (`enter`), since a late kit or props file rebuilds the cars and the
 * city round the player in one frame of most of a second.
 */

const KIT = "city-kit.glb";
const PROPS = ["door-props.glb", "drone-props.glb", "market-props.glb"];
const onDisk = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const FILES = new Map([KIT, ...PROPS].map((n) => [n, onDisk(n)]));

type Answer = "lost" | "ok" | "broken" | number;
const stage = (answers: Record<string, Answer[]> = {}) => {
  const asked: string[] = [];
  vi.stubGlobal("fetch", async (url: string) => {
    asked.push(url);
    const list = answers[url] ?? ["ok"];
    const a = list.length > 1 ? list.shift()! : list[0]!;
    if (a === "lost") throw new TypeError("Failed to fetch");
    if (typeof a === "number") return { ok: false, status: a };
    return { ok: true, status: 200, arrayBuffer: async () => (a === "broken" ? new ArrayBuffer(16) : FILES.get(url)!) };
  });
  const scene = new Scene(new NullEngine());
  const states: KitState[] = [];
  const given: CityProps[] = [];
  const loader = new CityKitLoader({
    stage: { scene, glow: null } as unknown as Stage,
    materials: new ToonMaterials(scene),
    shadow: { invalidateStatics: () => {} } as never,
    dressing: { setKit: (k: KitState) => states.push(k) } as never,
    blocks: () => [],
    onProps: (p) => given.push(p),
  });
  loader.load(KIT, PROPS);
  const settle = () => new Promise((ok) => setTimeout(ok, 0));
  const seconds = async (n: number) => {
    for (let s = 0; s < n; s += 5) {
      fileRetriesOf(scene.getEngine()).update(5);
      for (let i = 0; i < 3; i++) await settle();
    }
  };
  return { scene, loader, states, given, seconds, times: (url: string) => asked.filter((u) => u === url).length };
};

/** The models of the city with every file in, in their order: the seeds pick by it. */
const whole = async (): Promise<string[]> => {
  const s = stage();
  await s.loader.enter();
  return [...s.loader.props!.models.keys()];
};

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the city's files lost to the connection (G-2130)", () => {
  it.each([
    [1, 5],
    [3, 35],
  ])("a props file lost %i times: the start goes on without it, and it goes in behind the next loading screen", async (times, after) => {
    const all = await whole();
    const s = stage({ [PROPS[0]!]: [...Array<Answer>(times).fill("lost"), "ok"] });
    await s.loader.enter();
    expect(s.given).toHaveLength(1);
    const without = [...s.loader.props!.models.keys()];
    expect(without.length).toBeLessThan(all.length);
    await s.seconds(after + 100);
    expect(s.times(PROPS[0]!)).toBe(times + 1);
    // On the street the city stays as it is.
    expect(s.given).toHaveLength(1);
    await s.loader.enter();
    expect(s.given).toHaveLength(2);
    expect([...s.given[1]!.models.keys()]).toEqual(all);
    expect(s.loader.props).toBe(s.given[1]);
    // Nothing new: the next loading screen rebuilds nothing.
    await s.loader.enter();
    expect(s.given).toHaveLength(2);
    expect(PROPS.slice(1).map(s.times)).toEqual([1, 1]);
  });

  it("the kit lost: plain blocks till the next loading screen, then the kit, its props and the blocks that waited, met before the failure or after", async () => {
    const all = await whole();
    const s = stage({ [KIT]: ["lost", "ok"] });
    const skin = { style: "tower", seed: 1 } as unknown as NonNullable<BlockView["skin"]>;
    const block = { kind: "block", size: { x: 10, y: 20, z: 10 }, material: "concrete", skin } as unknown as BlockView & { skin: typeof skin };
    s.loader.addSkin(1, block, new Vector3(0, 10, 0), null);
    await s.loader.enter();
    expect(s.states).toEqual(["bare"]);
    expect(PROPS.map(s.times)).toEqual([0, 0, 0]);
    s.loader.addSkin(2, block, new Vector3(1000, 10, 0), null);
    await s.seconds(10);
    expect(s.loader.kit).toBeNull();
    expect(s.states).toEqual(["bare"]);
    await s.loader.enter();
    expect(s.loader.kit).not.toBeNull();
    s.loader.flush();
    const { meshCount } = s.loader;
    s.loader.remove(1);
    s.loader.flush();
    expect(s.loader.meshCount, "the block met before the failure").toBeLessThan(meshCount);
    s.loader.remove(2);
    const second = s.loader.meshCount;
    s.loader.flush();
    expect(s.loader.meshCount, "the block met after it").toBeLessThan(second);
    expect(s.states).toEqual(["bare", "kit"]);
    expect([...s.loader.props!.models.keys()]).toEqual(all);
    expect([KIT, ...PROPS].map(s.times)).toEqual([2, 1, 1, 1]);
  });

  it("a loading screen waits for no try under way", async () => {
    const s = stage({ [KIT]: ["lost"] });
    await s.loader.enter();
    await s.loader.enter();
    expect(s.times(KIT)).toBe(1);
  });

  it("the renderer's frames move the clock, and its loading screen puts in what came late", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, status: 200, arrayBuffer: async () => FILES.get(KIT)! })).mockImplementationOnce(() => Promise.reject(new TypeError("Failed to fetch"))));
    const renderer = nullRenderer({ cityKit: KIT });
    const { cityKit, loading } = renderer as unknown as { cityKit: CityKitLoader; loading: { deps: { cityKit: () => Promise<unknown> } } };
    await loading.deps.cityKit();
    renderer.frame(5);
    for (let i = 0; i < 3; i++) await new Promise((ok) => setTimeout(ok, 0));
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(cityKit.kit).toBeNull();
    await loading.deps.cityKit();
    expect(cityKit.kit).not.toBeNull();
  });

  it("is asked for once a minute at most while the connection never comes back", async () => {
    const s = stage({ [PROPS[1]!]: ["lost"] });
    await s.loader.enter();
    await s.seconds(75);
    expect(s.times(PROPS[1]!)).toBe(5);
    await s.seconds(60);
    expect(s.times(PROPS[1]!)).toBe(6);
  });

  it("a prop that is a car's close-up too (the Kozioł) is asked for once for both, once a minute at most, never twice at once", async () => {
    const at = "https://x.pl/city/";
    const koziol = "veh-koziol-hi";
    let asked = 0;
    let now = 0;
    let peak = 0;
    vi.stubGlobal("fetch", async (url: string) => {
      if (!url.includes(koziol)) return { ok: true, status: 200, arrayBuffer: async () => FILES.get(url.slice(at.length))! };
      asked++;
      peak = Math.max(peak, ++now);
      await new Promise((ok) => setTimeout(ok, 0));
      now--;
      throw new TypeError("Failed to fetch");
    });
    const renderer = nullRenderer({ cityKit: at + KIT, cityProps: [`${at}vehicles/${koziol}.glb`], vehicleCloseUps: `${at}vehicles/` });
    const { cityKit, vehicles } = renderer as unknown as { cityKit: CityKitLoader; vehicles: { closeUpFiles: CloseUpFiles } };
    await cityKit.ready;
    const car = {};
    const seconds = async (n: number) => {
      for (let s = 0; s < n; s += 5) {
        renderer.loading.retries.update(5);
        vehicles.closeUpFiles.get(koziol, car);
        for (let i = 0; i < 4; i++) await new Promise((ok) => setTimeout(ok, 0));
      }
    };
    await seconds(75);
    expect([asked, peak]).toEqual([5, 1]);
    await seconds(60);
    expect([asked, peak]).toEqual([6, 1]);
  });

  it.each([404, "broken"] as const)("answered with %s, a file is asked for once", async (answer) => {
    const s = stage({ [PROPS[2]!]: [answer] });
    await s.loader.enter();
    await s.seconds(100);
    expect(s.times(PROPS[2]!)).toBe(1);
    const k = stage({ [KIT]: [answer] });
    await k.loader.enter();
    await k.seconds(100);
    expect(k.times(KIT)).toBe(1);
    expect(k.states).toEqual(["bare"]);
  });

  it("a kit the server turns out not to have, once the connection is back, asks for none of its props", async () => {
    const s = stage({ [KIT]: ["lost", 404] });
    await s.loader.enter();
    await s.seconds(100);
    expect([KIT, ...PROPS].map(s.times)).toEqual([2, 0, 0, 0]);
  });

  it("a late file that cannot be read keeps the others that came late", async () => {
    const s = stage({ [PROPS[0]!]: ["lost", "broken"], [PROPS[1]!]: [503, "ok"] });
    await s.loader.enter();
    const before = s.loader.props!.models.size;
    await s.seconds(5);
    await s.loader.enter();
    expect(s.loader.props!.models.size).toBeGreaterThan(before);
  });

  it("is asked for no more once the scene is closed, and a late kit makes nothing in it", async () => {
    const s = stage({ [KIT]: ["lost", "ok"] });
    await s.loader.enter();
    s.scene.dispose();
    await s.seconds(100);
    expect(s.times(KIT)).toBe(1);
    const late = stage({ [KIT]: ["lost", "ok"] });
    await late.loader.enter();
    await late.seconds(10);
    late.scene.dispose();
    await late.loader.enter();
    expect(late.loader.kit).toBeNull();
    const props = stage({ [PROPS[0]!]: ["lost", "ok"] });
    await props.loader.enter();
    await props.seconds(5);
    props.scene.dispose();
    await props.loader.enter();
    expect(props.given).toHaveLength(1);
  });
});
