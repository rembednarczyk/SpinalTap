import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { CharacterModels } from "../src/renderer/character-models";
import { type CharacterRig, buildGanger } from "../src/renderer/characters";
import { Loadouts } from "../src/renderer/loadout";
import type { ModelChoice } from "../src/renderer/model-cast";
import { type CharacterModelManifest, ModelLibrary, toonSourceOf } from "../src/renderer/model-library";
import { MODEL_LINGER_S } from "../src/renderer/model-memory";
import { backgroundVariantOf, variantOf } from "../src/renderer/model-variant";
import { WeaponMounts } from "../src/renderer/weapon-mount";
import { disposeModelScenes, modelScene, readModelFile, skipSkinnedBounds } from "./game-models";

/**
 * A model file that failed to download (G-1940): it is asked for again until it comes, a character
 * that borrows cloth never wears another file's for want of its donor, and nothing a failed or late
 * try has made is left standing in the scene. The lightest file goes under every name, so each load
 * is short and every file lends to every other.
 */

/** A look of the background that takes another file's trousers, and one that wears its own file's alone. */
const lookThat = (borrows: boolean): number => {
  for (let look = 0; ; look++) {
    const v = variantOf(backgroundVariantOf(look), undefined, false);
    if (borrows ? v.bottomFrom !== null : v.topFrom === null && v.bottomFrom === null) return look;
  }
};
const BORROWER: ModelChoice = { fallback: "ganger", pool: "ganger", look: lookThat(true) };
const PLAIN: ModelChoice = { fallback: "ganger", pool: "ganger", look: lookThat(false) };
/** Always the last donor's trousers (`second.vrm`, by name): with it missing, the first one's would do for a shorter list. */
const TETSU: ModelChoice = { fallback: "ganger", cast: "tetsu" };

const MANIFEST: CharacterModelManifest = {
  civilian: { url: "donor.vrm" },
  fixer: { url: "second.vrm" },
  cast: { tetsu: { url: "own.vrm", variant: 150, dress: { topFrom: null, bottomFrom: 0.99 } } },
  pools: { ganger: [{ url: "own.vrm" }] },
};

const tick = () => new Promise((ok) => setTimeout(ok, 0));

/** Serves the file under any name; `fails` says how many more asks of a name fail, `hold` keeps answers back until `release` or `cut`. */
const serve = (fails: Record<string, number> = {}, hold: readonly string[] = []) => {
  const asked: string[] = [];
  const held = new Map<string, { ok: () => void; cut: () => void }>();
  const bytes = readModelFile("ganger.vrm");
  vi.stubGlobal("fetch", (url: string) => {
    asked.push(url);
    const left = fails[url] ?? 0;
    if (left > 0) {
      fails[url] = left - 1;
      return Promise.reject(new Error(`${url}: offline`));
    }
    const answer = { ok: true, arrayBuffer: () => Promise.resolve(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)) };
    return hold.includes(url) ? new Promise((ok, no) => held.set(url, { ok: () => ok(answer), cut: () => no(new Error(`${url}: cut off`)) })) : Promise.resolve(answer);
  });
  return { fails, times: (url: string) => asked.filter((u) => u === url).length, release: (url: string) => held.get(url)?.ok(), cut: (url: string) => held.get(url)?.cut() };
};

const stage = (manifest: CharacterModelManifest = MANIFEST) => {
  const scene: Scene = modelScene();
  const materials = new ToonMaterials(scene);
  const library = new ModelLibrary(scene, materials);
  const loadouts = new Loadouts(scene, materials, new WeaponMounts(library), () => undefined);
  const models = new CharacterModels({ library, loadouts, addCaster: () => undefined, scene, materials });
  models.setManifest(manifest);
  let made = 0;
  const spawn = (choice: ModelChoice): CharacterRig => {
    const name = `c${made++}`;
    const rig = buildGanger(scene, materials, name);
    models.dress(rig, choice, name);
    return rig;
  };
  const leave = (rig: CharacterRig) => {
    models.release(rig);
    rig.root.dispose(false, false);
  };
  const settled = async () => {
    for (let i = 0; i < 4; i++) await tick();
    for (let i = 0; i < 4000 && models.loadingCount > 0; i++) await tick();
    expect(models.loadingCount).toBe(0);
  };
  /** Seconds of frames, everything that can come in a second come. */
  const seconds = async (n: number) => {
    for (let s = 0; s < n; s++) {
      models.update(1, s);
      await settled();
    }
  };
  /** Seconds of frames while a held file keeps its characters loading. */
  const frames = async (n: number) => {
    // What has failed by now has its clock running before the first second.
    for (let i = 0; i < 4; i++) await tick();
    for (let s = 0; s < n; s++) {
      models.update(1, s);
      for (let i = 0; i < 20; i++) await tick();
    }
  };
  /** Models drawn on nobody, at the scene's origin. */
  const lost = () => scene.rootNodes.filter((n) => /-m-/.test(n.name) && n.isEnabled(false)).length;
  /** Every model made, worn, pooled or lost. */
  const standing = () => scene.meshes.filter((m) => /-m-__root__$/.test(m.name)).length;
  /** The file a dressed character's trousers come from. */
  const legsOf = async (rig: CharacterRig): Promise<string | undefined> => {
    const mesh = models.of(rig)!.model.meshes.find((m) => m.getTotalVertices() > 0 && toonSourceOf(m)?.source.part === "legs")!;
    const drawn = (mesh.material as unknown as { getActiveTextures(): unknown[] }).getActiveTextures();
    for (const url of library.loadedFiles()) if ((await library.texturesOf({ url })).some((t) => drawn.includes(t))) return url;
    return undefined;
  };
  return { scene, library, models, spawn, leave, settled, seconds, frames, lost, standing, legsOf };
};

beforeEach(() => {
  skipSkinnedBounds();
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  disposeModelScenes();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("a character's model after a failed download (G-1940)", () => {
  it.each([
    ["own.vrm", 1],
    ["own.vrm", 3],
    ["second.vrm", 1],
    ["second.vrm", 3],
  ])("%s failed %i times: the borrower stands as its rig, then wears the same trousers as ever, and leaves nothing behind", async (url, times) => {
    const net = serve({ [url]: times });
    const s = stage();
    const rig = s.spawn(TETSU);
    await s.settled();
    // Not a shorter list of donors: another's trousers now would be another look (ADR-0076 §3, G-560).
    expect(s.models.dressedCount).toBe(0);
    expect(rig.meshes.some((m) => m.isEnabled(false))).toBe(true);
    // 5, 10 and 20 s apart.
    await s.seconds(times === 1 ? 5 : 35);
    expect(s.models.dressedCount).toBe(1);
    expect(await s.legsOf(rig)).toBe("second.vrm");
    expect(net.times(url)).toBe(times + 1);
    for (const other of ["own.vrm", "donor.vrm", "second.vrm"]) if (other !== url) expect(net.times(other), other).toBe(1);
    expect(s.lost()).toBe(0);
    // One model made, the one it wears.
    expect(s.standing()).toBe(1);
  });

  it("a donor that never comes: borrowers stay rigs, the others are dressed, and neither models nor requests pile up", async () => {
    const net = serve({ "second.vrm": Number.POSITIVE_INFINITY });
    const s = stage();
    const rigs = [s.spawn(BORROWER)];
    const plain = s.spawn(PLAIN);
    await s.settled();
    expect(s.models.of(plain)).toBeDefined();
    // More borrowers walk in while the donor is missing, each at its own moment.
    for (let i = 0; i < 3; i++) {
      await s.seconds(3);
      rigs.push(s.spawn(BORROWER));
      await s.settled();
    }
    await s.seconds(66);
    const [before, models] = [net.times("second.vrm"), s.standing()];
    // Asked at 0, 5, 15, 35 and 75 s, whoever waits for it: no more often than one character's own file.
    expect(before).toBe(5);
    await s.seconds(120);
    expect(net.times("second.vrm")).toBe(before + 2);
    expect(s.standing()).toBe(models);
    expect(s.lost()).toBe(0);
    for (const rig of rigs) expect(s.models.of(rig)).toBeUndefined();
    // Only the one that is dressed counts in the file's budget of looks.
    expect(s.models.variantsOf("own.vrm")).toBe(1);
    // The network is back: the next ask dresses them all.
    net.fails["second.vrm"] = 0;
    await s.seconds(60);
    expect(rigs.every((rig) => s.models.of(rig))).toBe(true);
    expect(s.lost()).toBe(0);
  });

  it("a character gone while it waits gets no model, asks for nothing more and gives its look back", async () => {
    const net = serve({ "second.vrm": 1 });
    const s = stage();
    const rig = s.spawn(BORROWER);
    await s.settled();
    s.leave(rig);
    expect(s.models.variantsOf("own.vrm")).toBe(0);
    const asked = net.times("second.vrm");
    await s.seconds(30);
    expect(net.times("second.vrm")).toBe(asked);
    expect([s.models.dressedCount, s.models.loadingCount, s.lost()]).toEqual([0, 0, 0]);
    // What its try has made serves the next one with the file.
    const next = s.spawn(BORROWER);
    await s.settled();
    expect(s.models.of(next)).toBeDefined();
    expect(s.standing()).toBe(1);
  });

  it.each([
    ["3 s, before the donor is asked for again", 3, 1],
    ["8 s, after it", 8, 1],
    ["8 s, and the donor fails twice", 8, 2],
    ["20 s, and the donor fails twice", 20, 2],
  ])("its own file on its way for %s: one model for each character", async (_, held, fails) => {
    const net = serve({ "second.vrm": fails }, ["own.vrm"]);
    const s = stage();
    const rigs = [s.spawn(TETSU), s.spawn(BORROWER)];
    await s.frames(held);
    net.release("own.vrm");
    await s.settled();
    expect(s.lost()).toBe(0);
    // Whatever is left of the donor's 5 s, and the 10 s after its second failure.
    await s.seconds(fails === 1 ? 5 - Math.min(5, held) : 15);
    expect(rigs.every((rig) => s.models.of(rig))).toBe(true);
    expect(await s.legsOf(rigs[0]!)).toBe("second.vrm");
    expect(s.standing()).toBe(2);
    expect([net.times("own.vrm"), net.times("second.vrm")]).toEqual([1, fails + 1]);
  });

  it("its own file cut off after a donor failed is asked for by its own clock", async () => {
    const net = serve({ "second.vrm": 1 }, ["own.vrm"]);
    const s = stage();
    const rig = s.spawn(TETSU);
    await s.frames(8);
    net.cut("own.vrm");
    await s.settled();
    await s.seconds(4);
    expect(net.times("own.vrm")).toBe(1);
    await s.frames(1);
    expect(net.times("own.vrm")).toBe(2);
    net.release("own.vrm");
    await s.settled();
    expect(s.models.of(rig)).toBeDefined();
    expect(s.standing()).toBe(1);
  });

  it("a character gone while its own file is on its way after a donor failed leaves its model to the next one", async () => {
    const net = serve({ "second.vrm": 1 }, ["own.vrm"]);
    const s = stage();
    s.leave(s.spawn(BORROWER));
    await s.frames(8);
    net.release("own.vrm");
    await s.settled();
    expect([s.models.variantsOf("own.vrm"), s.lost(), s.standing()]).toEqual([0, 0, 1]);
    const next = s.spawn(BORROWER);
    await s.settled();
    expect(s.models.of(next)).toBeDefined();
    expect(s.standing()).toBe(1);
  });

  it("a character dressed by a new manifest while it waited is not dressed again when the wait ends", async () => {
    serve({ "second.vrm": 1 });
    const s = stage();
    const rig = s.spawn(TETSU);
    await s.settled();
    // The new manifest does without the file that failed; its caller dresses everyone on screen.
    const { fixer: _fixer, ...next } = MANIFEST;
    s.models.setManifest(next);
    s.models.dress(rig, TETSU, "again");
    await s.settled();
    const worn = s.models.of(rig)?.model;
    expect(worn).toBeDefined();
    await s.seconds(6);
    expect(s.models.of(rig)?.model).toBe(worn);
    expect([s.standing(), s.lost()]).toEqual([1, 0]);
  });

  it("a file come for someone else ends the wait at once", async () => {
    serve({ "own.vrm": 1 });
    const s = stage();
    const rig = s.spawn(TETSU);
    await s.settled();
    // The loading screen of a new start asks for its files whatever has failed before.
    await Promise.all(s.models.preload([TETSU]));
    await s.settled();
    expect(s.models.of(rig)).toBeDefined();
  });
});

describe("a manifest that changes while the models load (G-576)", () => {
  /** The same people, with one donor in place of the two: the last one's trousers are now `donor.vrm`'s. */
  const { fixer: _fixer, ...NEXT } = MANIFEST;

  it("a character on its way is dressed by the new manifest, in one model", async () => {
    const net = serve({}, ["second.vrm"]);
    const s = stage();
    const rig = s.spawn(TETSU);
    for (let i = 0; i < 20; i++) await tick();
    expect(s.models.loadingCount).toBe(1);
    s.models.setManifest(NEXT);
    net.release("second.vrm");
    await s.settled();
    expect(await s.legsOf(rig)).toBe("donor.vrm");
    expect([s.standing(), s.lost()]).toEqual([1, 0]);
  });

  it("donors ready for the old manifest lend nothing to a character that comes after the new one", async () => {
    serve();
    const s = stage();
    const first = s.spawn(TETSU);
    await s.settled();
    expect(await s.legsOf(first)).toBe("second.vrm");
    s.leave(first);
    s.models.setManifest(NEXT);
    const next = s.spawn(TETSU);
    await s.settled();
    expect(await s.legsOf(next)).toBe("donor.vrm");
  });

  it("a character the new manifest has no model for stays its rig and gives its look back", async () => {
    const net = serve({}, ["own.vrm"]);
    const s = stage();
    s.spawn(PLAIN);
    for (let i = 0; i < 20; i++) await tick();
    s.models.setManifest({ civilian: { url: "donor.vrm" } });
    net.release("own.vrm");
    await s.settled();
    expect([s.models.dressedCount, s.models.variantsOf("own.vrm"), s.lost()]).toEqual([0, 0, 0]);
  });

  it("a file of the old manifest that fails keeps nobody waiting", async () => {
    const net = serve({}, ["own.vrm"]);
    const s = stage();
    const rig = s.spawn(PLAIN);
    for (let i = 0; i < 20; i++) await tick();
    s.models.setManifest({ ...MANIFEST, pools: { ganger: [{ url: "donor.vrm" }] } });
    net.cut("own.vrm");
    await s.settled();
    expect(s.models.of(rig)?.url).toBe("donor.vrm");
  });

  it.each(["come", "fail"])("the old manifest's donors that %s late change nobody's trousers", async (how) => {
    const net = serve({}, ["second.vrm"]);
    const s = stage();
    const gone = s.spawn(TETSU);
    for (let i = 0; i < 20; i++) await tick();
    s.leave(gone);
    s.models.setManifest(NEXT);
    const first = s.spawn(TETSU);
    for (let i = 0; i < 400 && !s.models.of(first); i++) await tick();
    expect(await s.legsOf(first)).toBe("donor.vrm");
    if (how === "come") net.release("second.vrm");
    else net.cut("second.vrm");
    await s.settled();
    s.leave(first);
    // Dressed at once from the pool, with the donors kept from before.
    const next = s.spawn(TETSU);
    expect(await s.legsOf(next)).toBe("donor.vrm");
  });
});

describe("the files of a manifest replaced (G-591)", () => {
  const OTHER: CharacterModelManifest = { civilian: { url: "other.vrm" } };

  it("go like any file nobody wears, with their pooled models, the ones that came late too", async () => {
    const net = serve({}, ["second.vrm"]);
    const s = stage();
    s.leave(s.spawn(PLAIN));
    void s.models.preload([TETSU]);
    await s.settled();
    s.models.setManifest(OTHER);
    await s.seconds(1);
    net.release("second.vrm");
    for (let i = 0; i < 400 && !s.library.isLoaded("second.vrm"); i++) await tick();
    expect(s.library.loadedFiles().sort()).toEqual(["donor.vrm", "own.vrm", "second.vrm"]);
    await s.seconds(MODEL_LINGER_S + 1);
    expect(s.library.loadedFiles()).toEqual([]);
    expect(s.standing()).toBe(0);
  });

  it("stay while a character dressed before still wears them, its trousers' donor too", async () => {
    serve();
    const s = stage();
    const rig = s.spawn(TETSU);
    await s.settled();
    s.models.setManifest(OTHER);
    await s.seconds(MODEL_LINGER_S + 1);
    // Without the donor's file its trousers would lose their texture.
    expect(await s.legsOf(rig)).toBe("second.vrm");
    expect(s.library.isLoaded("own.vrm")).toBe(true);
    s.leave(rig);
    await s.seconds(MODEL_LINGER_S + 1);
    expect(s.library.loadedFiles()).toEqual([]);
  });

  it("go at once behind a new scene's loading screen", async () => {
    serve();
    const s = stage();
    s.leave(s.spawn(TETSU));
    await s.settled();
    s.models.setManifest(OTHER);
    await Promise.all(s.models.preload([]));
    expect(s.library.loadedFiles()).toEqual([]);
  });
});
