import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type * as Places from "../src/content/lublin/places";

/*
 * Every free spot in the content (G-1542, after G-1539): `spotNear` takes the point asked for out to the nearest free
 * place however far it lies, so a point in the code far off its spot says where a thing does not stand. Each call is
 * spied on, the content's tables read whole so their lazy places are made, and each spot held within a hand of the point
 * asked for: what is left is the rounding to the centimetre and a doorway's step off its wall.
 */

const MAX_SHIFT = 0.15;

const calls: { site: string; x: number; z: number; at: { readonly x: number; readonly z: number } }[] = [];

/** The content's file and line that called, from the stack. */
const siteOf = (stack: string | undefined): string => /\/src\/content\/([\w/.-]+\.ts):(\d+)/.exec((stack ?? "").split("\n").slice(2).join("\n"))?.slice(1, 3).join(":") ?? "?";

/** `spotNear` spied on; the content made anew over it, as a shared worker may hold it made already (`vi.resetModules`). */
const spyOnSpots = (): void => {
  vi.doMock("../src/content/lublin/places", async (importOriginal) => {
    const m = await importOriginal<typeof Places>();
    const spotNear: typeof m.spotNear = (...args) => {
      const at = m.spotNear(...args);
      calls.push({ site: siteOf(new Error().stack), x: args[0], z: args[1], at });
      return at;
    };
    return { ...m, spotNear };
  });
  vi.resetModules();
};

const CONTENT = new URL("../src/content/", import.meta.url);
const FILES = readdirSync(CONTENT, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".ts"));

/** Reads every field of `v` down to `depth`, so the lazy points and tables in it are made. */
const readAll = (v: unknown, seen: Set<unknown>, depth: number): void => {
  if (depth < 0 || v === null || typeof v !== "object" || seen.has(v) || ArrayBuffer.isView(v)) return;
  seen.add(v);
  for (const k of Object.keys(v)) readAll((v as Record<string, unknown>)[k], seen, depth - 1);
};

/** The lines of the content that call `spotNear`, but its own file's. */
const callers = (): string[] =>
  FILES.filter((f) => f !== "lublin/places.ts").flatMap((f) =>
    readFileSync(new URL(f, CONTENT), "utf8")
      .split("\n")
      .flatMap((l, i) => (/spotNear\(/.test(l) && !/^\s*(\*|\/\/)/.test(l) ? [`${f}:${i + 1}`] : [])),
  );

describe("the content's free spots (G-1542)", () => {
  it("lies each within a hand of the point asked for, as the code says where it stands", async () => {
    spyOnSpots();
    try {
      const seen = new Set<unknown>();
      for (const f of FILES) readAll(await import(/* @vite-ignore */ new URL(f, CONTENT).href), seen, 4);
    } finally {
      vi.doUnmock("../src/content/lublin/places");
      vi.resetModules();
    }
    // Every call in the content was made, or a spot went untested.
    const made = new Set(calls.map((c) => c.site));
    expect(callers().filter((s) => !made.has(s))).toEqual([]);
    expect(calls.length).toBeGreaterThan(60);
    const far = calls
      .map((c) => ({ ...c, shift: Math.hypot(c.at.x - c.x, c.at.z - c.z) }))
      .filter((c) => c.shift > MAX_SHIFT)
      .map((c) => `${c.site} (${c.x}, ${c.z}) -> (${c.at.x}, ${c.at.z}) ${c.shift.toFixed(2)} m`);
    expect(far).toEqual([]);
  });
});
