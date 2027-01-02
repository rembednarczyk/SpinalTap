import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CAST_KEYS, type CastKey } from "@seki/core";
import { CAST_OF_SPAWN } from "@seki/sim";
import { BACKGROUND_VARIANTS, modelChoiceOf, resolveModel, variantOf, variantText } from "@seki/engine";
import { parseModelManifest } from "../src/model-manifest";

const BASE = "https://example.test/game/models/manifest.json";

describe("parseModelManifest", () => {
  it("resolves model URLs against the manifest and keeps known characters only", () => {
    const manifest = parseModelManifest({ heroine: { url: "seki.vrm", scale: 1.1 }, fixer: { scale: 2 }, dragon: { url: "x.glb" } }, BASE);
    expect(manifest).toEqual({ heroine: { url: "https://example.test/game/models/seki.vrm", scale: 1.1 } });
  });

  it("treats anything but an object as an empty manifest", () => {
    expect(parseModelManifest(null, "https://example.test/")).toEqual({});
    expect(parseModelManifest("nope", "https://example.test/")).toEqual({});
  });

  it("reads the cast and the pools (ADR-0076), dropping unknown names, roles and entries without a URL", () => {
    const manifest = parseModelManifest(
      {
        civilian: { url: "civilian.vrm" },
        cast: { ume: { url: "ume.vrm", scale: 0.9, variant: 2 }, godzilla: { url: "g.vrm" }, hana: { scale: 1 } },
        pools: { civilian: [{ url: "a.vrm", weight: 3 }, { weight: 1 }], dragons: [{ url: "d.vrm" }], corpo: [] },
      },
      BASE,
    );
    expect(manifest).toEqual({
      civilian: { url: "https://example.test/game/models/civilian.vrm" },
      cast: { ume: { url: "https://example.test/game/models/ume.vrm", scale: 0.9, variant: 2 } },
      pools: { civilian: [{ url: "https://example.test/game/models/a.vrm", weight: 3 }] },
    });
    // A weight that is no finite number of 0 or more drops its entry (G-488).
    expect(
      parseModelManifest({ pools: { vendor: [{ url: "a.vrm", weight: "abc" }, { url: "b.vrm", weight: -1 }, { url: "c.vrm", weight: 0 }, { url: "d.vrm", weight: Number.POSITIVE_INFINITY }] } }, BASE),
    ).toEqual({ pools: { vendor: [{ url: "https://example.test/game/models/c.vrm", weight: 0 }] } });
    // The street cars' drivers have a pool of their own (ADR-0097, 3.12).
    expect(parseModelManifest({ pools: { driver: [{ url: "short.vrm", scale: 0.97 }] } }, BASE)).toEqual({ pools: { driver: [{ url: "https://example.test/game/models/short.vrm", scale: 0.97 }] } });
    // Broken sections are dropped, the role models stay.
    expect(parseModelManifest({ civilian: { url: "c.vrm" }, cast: [1], pools: "x" }, BASE)).toEqual({ civilian: { url: "https://example.test/game/models/c.vrm" } });
  });

  it("keeps a cast entry's `child` and drops an entry whose `child` is no boolean (G-2005)", () => {
    const manifest = parseModelManifest({ cast: { nao: { url: "n.vrm", child: true }, hina: { url: "h.vrm", child: "true" } } }, BASE);
    expect(manifest).toEqual({ cast: { nao: { url: "https://example.test/game/models/n.vrm", child: true } } });
    expect([GAME.cast?.hina?.child, GAME.cast?.nao?.child]).toEqual([true, true]);
  });

  it("keeps an entry's `film` and drops one whose `film` is no boolean; the heroine's file is such a one (ADR-0142)", () => {
    const manifest = parseModelManifest({ cast: { nao: { url: "n.vrm", film: true }, hina: { url: "h.vrm", film: 1 } } }, BASE);
    expect(manifest).toEqual({ cast: { nao: { url: "https://example.test/game/models/n.vrm", film: true } } });
    expect([GAME.heroine?.film, GAME.fixer?.film]).toEqual([true, undefined]);
  });

  it("keeps a cast entry's `lends` and drops an entry whose `lends` is no boolean (G-580)", () => {
    const manifest = parseModelManifest({ cast: { ume: { url: "ume.vrm", lends: true }, hana: { url: "h.vrm", lends: false }, kiku: { url: "k.vrm", lends: "yes" }, mei: { url: "m.vrm", lends: 1 } } }, BASE);
    expect(manifest).toEqual({ cast: { ume: { url: "https://example.test/game/models/ume.vrm", lends: true }, hana: { url: "https://example.test/game/models/h.vrm", lends: false } } });
    // The game's base-female.vrm lends through Ume's entry (G-575): the donors depend on it.
    expect(GAME.cast?.ume?.lends).toBe(true);
  });
});

const read = readFileSync as (u: URL) => Uint8Array;
const RAW = JSON.parse(new TextDecoder().decode(read(new URL("../public/models/manifest.json", import.meta.url)))) as { pools: Record<string, unknown> };
const GAME = parseModelManifest(RAW, BASE);

/** The cloth materials of a character file, by its glTF header. */
const clothOf = (url: string): string[] => {
  const b = read(new URL(`../public/models/${url.slice(url.lastIndexOf("/") + 1)}`, import.meta.url));
  const length = new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(12, true);
  const gltf = JSON.parse(new TextDecoder().decode(b.subarray(20, 20 + length))) as { materials: { name: string }[] };
  return gltf.materials.map((m) => m.name).filter((n) => /_CLOTH/.test(n));
};

/**
 * Named characters who share a look with another (ADR-0076): empty since stage 2, when every
 * one got a variant of its own (decision 6 of the user). A name may never come back on it.
 */
const SHARED: readonly CastKey[] = [];

describe("the game's cast (ADR-0076)", () => {
  it("has a model for every named character the simulation places", () => {
    for (const key of new Set(Object.values(CAST_OF_SPAWN))) expect(GAME.cast?.[key], key).toBeDefined();
    for (const key of CAST_KEYS) expect(GAME.cast?.[key], key).toBeDefined();
  });

  it("gives no two named characters the same file and variant, but for the known exceptions", () => {
    const seen = new Map<string, CastKey>();
    const clashes: CastKey[] = [];
    for (const key of CAST_KEYS) {
      const spec = GAME.cast?.[key];
      if (!spec) continue;
      const look = `${spec.url}#${spec.variant ?? 0}`;
      if (seen.has(look)) clashes.push(key);
      else seen.set(look, key);
    }
    expect(clashes.filter((k) => !SHARED.includes(k))).toEqual([]);
    // A name taken off the list for good stays off: the exceptions only shrink.
    expect(SHARED.filter((k) => !clashes.includes(k))).toEqual([]);
  });

  it("dresses no two named characters of one file alike, nor like the background of that file", () => {
    const looks = new Map<string, CastKey>();
    for (const key of CAST_KEYS) {
      const spec = GAME.cast![key]!;
      const look = `${spec.url}#${variantText(variantOf(spec.variant ?? 0, spec.dress))}`;
      expect(looks.get(look), `${key} looks like ${looks.get(look)}`).toBeUndefined();
      looks.set(look, key);
      // Named variants are 0 (the file's own, one character per file) or from 100 up, never a passer-by's.
      expect(spec.variant === undefined || spec.variant === 0 || spec.variant > BACKGROUND_VARIANTS, key).toBe(true);
    }
  });

  it("puts Mori on the generator's file of his own, his apron and glasses in it (ADR-0132 E7), and Kurosawa on a file of his own (decisions 3 and 4)", () => {
    const mori = GAME.cast!.mori!;
    expect(mori).toEqual({ url: expect.stringMatching(/\/ripperdoc\.vrm$/) as string });
    // The role's model, today's before him, stays in an apron and glasses of the engine's.
    expect(GAME.ripperdoc!.url).toMatch(/ganger\.vrm$/);
    expect(variantOf(GAME.ripperdoc!.variant ?? 0, GAME.ripperdoc!.dress).accessories.map((a) => a.id).sort()).toEqual(["apron", "glasses"]);
    // Stage 3: his own face and hair (HairSample_Male), worn by no other named character nor the pools.
    const kurosawa = GAME.cast!.kurosawa!;
    expect(kurosawa.url).toMatch(/kurosawa\.vrm$/);
    expect(CAST_KEYS.filter((k) => GAME.cast?.[k]?.url === kurosawa.url)).toEqual(["kurosawa"]);
    expect(Object.values(GAME.pools ?? {}).flat().some((p) => p.url === kurosawa.url)).toBe(false);
    // Still dressed unlike Kaito: the cold man of Kagami in a dark suit.
    const kaito = variantOf(GAME.cast!.kaito!.variant ?? 0, GAME.cast!.kaito!.dress);
    const look = variantOf(kurosawa.variant ?? 0, kurosawa.dress);
    expect((["hair", "top", "bottom"] as const).filter((k) => kaito[k] !== look[k])).toEqual(["hair", "top", "bottom"]);
  });

  it("ties no man's school tie in the file's orange: his outfit's colour, or his own where the role wears one (ADR-0132 E0)", () => {
    // Office, uniform, bar: the tie belongs to the role and shows on the shirt.
    const ROLE_TIES: readonly CastKey[] = ["hideo", "salaryman", "gull-guard", "barman"];
    const men = CAST_KEYS.filter((k) => /(ganger|kaito)\.vrm$/.test(GAME.cast![k]!.url));
    expect(men).toHaveLength(19);
    for (const key of men) {
      const look = variantOf(GAME.cast![key]!.variant ?? 0, GAME.cast![key]!.dress);
      expect(look.tie, key).not.toBeNull();
      if (look.top !== null) expect(look.tie === look.top, `${key}: tie ${look.tie}, top ${look.top}`).toBe(!ROLE_TIES.includes(key));
    }
    // The fixer's model stands in for Kaito: dressed as him.
    expect(GAME.fixer).toEqual(GAME.cast!.kaito);
  });

  it("gives Kaito grey hair and Koji dark brown, on every entry that shows them (ADR-0132 E0)", () => {
    expect([GAME.cast!.kaito!.dress?.hair, GAME.fixer!.dress?.hair, GAME.cast!.koji!.dress?.hair]).toEqual(["#6e6a66", "#6e6a66", "#2b211c"]);
    // Nobody else on his file took Kaito's grey.
    expect(Object.entries(GAME.cast!).filter(([, e]) => e.dress?.hair === "#6e6a66").map(([k]) => k)).toEqual(["kaito"]);
  });

  it("names the hair of the street's men by hand, not by the seed, and gives Akane her apron and Tomo his vest (ADR-0132 E0)", () => {
    for (const key of ["tetsu", "hideo", "takumi"] as const) expect(GAME.cast![key]!.dress?.hair, key).toMatch(/^#[0-9a-f]{6}$/);
    const worn = (key: CastKey) => variantOf(GAME.cast![key]!.variant ?? 0, GAME.cast![key]!.dress).accessories.map((a) => a.id);
    expect(worn("akane")).toContain("apron");
    expect(worn("tomo")).toContain("vest");
  });

  it("dresses every child, named or of the pool, in a shirt and a skirt or trousers, never in a grown woman's one-piece (ADR-0132 E0)", () => {
    const CHILDREN: readonly CastKey[] = ["hina", "nao"];
    const small = (Object.entries(GAME.cast!) as [CastKey, { url: string; scale?: number }][]).filter(([, s]) => (s.scale ?? 1) < 0.8);
    expect(small.map(([k]) => k).sort()).toEqual([...CHILDREN].sort());
    const drawn = Array.from({ length: 200 }, (_, look) => resolveModel(GAME, modelChoiceOf({ kind: "npc", preset: "civilian", umbrella: false, look, body: "child" }))!);
    // Whatever pool a small figure stands in, it is a child's.
    const pooled = Object.values(GAME.pools ?? {}).flat().filter((s) => (s.scale ?? 1) < 0.8);
    for (const { url } of new Set([...small.map(([, s]) => s), ...GAME.pools!.child!, ...drawn, ...pooled])) {
      const cloth = clothOf(url);
      expect(cloth.filter((m) => /onepi/i.test(m)), url).toEqual([]);
      expect(cloth.some((m) => /_Tops_/.test(m)), url).toBe(true);
      expect(cloth.some((m) => /_Bottoms_/.test(m)), url).toBe(true);
    }
    // The file the children wore until now fails on it: a dress cut down to bare shoulders and thighs.
    expect(clothOf("mori.vrm").some((m) => /onepi/i.test(m))).toBe(true);
  });

  it("keeps the cast's files within 80 MiB (decision 5)", () => {
    const files = new Set([...Object.values(GAME.cast ?? {}), ...Object.values(GAME.pools ?? {}).flat(), GAME.heroine, GAME.fixer, GAME.civilian, GAME.ganger, GAME.ripperdoc].map((s) => s?.url));
    files.delete(undefined);
    expect(files.size).toBeGreaterThanOrEqual(7);
    const bytes = [...files].reduce((sum, url) => sum + read(new URL(`../public/models/${url!.slice(url!.lastIndexOf("/") + 1)}`, import.meta.url)).byteLength, 0);
    console.info(`[cast] ${files.size} files, ${(bytes / 2 ** 20).toFixed(1)} MiB`);
    expect(bytes / 2 ** 20).toBeLessThanOrEqual(80);
  });

  it("keeps a pool for every background role, in the files of the role models", () => {
    expect(Object.keys(GAME.pools ?? {}).sort()).toEqual(["child", "civilian", "corpo", "driver", "ganger", "vendor"]);
    // Every pool of the file reaches the game: the reader dropped `child` without a word (#1416).
    expect(Object.keys(GAME.pools ?? {}).sort()).toEqual(Object.keys(RAW.pools).sort());
    // The drivers and the children wear only files the civilians do (ADR-0097, 3.12; ADR-0117 §6).
    const civilians = new Set(GAME.pools!.civilian!.map((s) => s.url));
    expect(GAME.pools!.driver!.every((s) => civilians.has(s.url))).toBe(true);
    expect(GAME.pools!.child!.every((s) => civilians.has(s.url))).toBe(true);
  });

  it("draws a child in the metro small, from the game's manifest as the game reads it (ADR-0117 §6)", () => {
    for (let look = 0; look < 200; look++) {
      const spec = resolveModel(GAME, modelChoiceOf({ kind: "npc", preset: "civilian", umbrella: false, look, body: "child" }));
      expect(spec?.scale ?? 1, `look ${look}: ${spec?.url}`).toBeLessThan(0.8);
    }
  });
});
