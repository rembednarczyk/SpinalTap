import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type * as Places from "../src/content/lublin/places";

/*
 * Every place by a wall in the content (G-1539, after G-1528 and G-1537): `againstWall` takes the point asked for to the
 * nearest wall however far it lies, so a point in the code far off its wall says where a thing does not stand. Each call
 * is spied on, the content's tables read whole so their lazy places are made, and each place held within its call's
 * limit of the point asked for.
 */

const calls: { site: string; x: number; z: number; place: Places.WallPlace }[] = [];

/** The content's file and line that called, from the stack. */
const siteOf = (stack: string | undefined): string => /\/src\/content\/([\w/.-]+\.ts):(\d+)/.exec((stack ?? "").split("\n").slice(2).join("\n"))?.slice(1, 3).join(":") ?? "?";

/** `againstWall` spied on; the content made anew over it, as a shared worker may hold it made already (`vi.resetModules`). */
const spyOnWalls = (): void => {
  vi.doMock("../src/content/lublin/places", async (importOriginal) => {
    const m = await importOriginal<typeof Places>();
    const againstWall: typeof m.againstWall = (...args) => {
      const place = m.againstWall(...args);
      calls.push({ site: siteOf(new Error().stack), x: args[0], z: args[1], place });
      return place;
    };
    return { ...m, againstWall };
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

/** The lines of the content that call `againstWall`, but its own file's. */
const callers = (): string[] =>
  FILES.filter((f) => f !== "lublin/places.ts").flatMap((f) =>
    readFileSync(new URL(f, CONTENT), "utf8")
      .split("\n")
      .flatMap((l, i) => (/againstWall\(/.test(l) && !/^\s*(\*|\/\/)/.test(l) ? [`${f}:${i + 1}`] : [])),
  );

describe("the content's places by the walls (G-1539)", () => {
  it("lies each within its call's limit of the point asked for, as the code says where it stands", async () => {
    spyOnWalls();
    try {
      const seen = new Set<unknown>();
      for (const f of FILES) readAll(await import(/* @vite-ignore */ new URL(f, CONTENT).href), seen, 4);
      // The passers-by's spots, made from their sources by chunk.
      readAll((await import("../src/content/activity-spots")).ACTIVITY_SPOTS, seen, 3);
      readAll((await import("../src/content/crowd")).CROWD_SPOTS, seen, 3);
    } finally {
      vi.doUnmock("../src/content/lublin/places");
      vi.resetModules();
    }
    // Every call in the content was made, or a place went untested.
    const made = new Set(calls.map((c) => c.site));
    expect(callers().filter((s) => !made.has(s))).toEqual([]);
    expect(calls.length).toBeGreaterThan(40);
    // Before the limit was the place's (G-1539), it was 1.5 m for every call.
    const far = calls
      .map((c) => ({ ...c, shift: Math.hypot(c.place.at.x - c.x, c.place.at.z - c.z), limit: c.place.maxShift ?? 1.5 }))
      .filter((c) => c.shift > c.limit)
      .map((c) => `${c.site} (${c.x}, ${c.z}) -> (${c.place.at.x}, ${c.place.at.z}) ${c.shift.toFixed(2)} m`);
    expect(far).toEqual([]);
    // The calls that mean a farther wall, each saying why by its call.
    const allowed = [...new Set(calls.filter((c) => c.place.maxShift > 1.5).map((c) => c.site.replace(/:\d+$/, "")))].sort();
    expect(allowed).toEqual(["kanal-patrols.ts", "lubartowska-detail.ts"]);
  });
});
