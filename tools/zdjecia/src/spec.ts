/** The list of photos (`docs/agenci-kroki/zdjecia.md`), its checks, and how it is split into starts of the game. */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

export interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** A camera: the eye, the point it looks at, the vertical angle in degrees (null: the game's own) and the design's lens shift. */
export interface Camera {
  readonly eye: Point;
  readonly at: Point;
  readonly fov: number | null;
  readonly shift: number;
  /** Where Seki stands; null: 14 m behind the camera, out of the picture. */
  readonly seki: { readonly x: number; readonly z: number; readonly yaw: number } | null;
}

export interface Photo {
  readonly name: string;
  readonly camera: Camera;
  /** The address's parameters without the question mark. */
  readonly params: string;
  readonly hour: number;
  readonly size: readonly [number, number];
  /** Several pictures with the eye and its aim moved a step each time, for flicker in motion; null: one. */
  readonly series: { readonly pictures: number; readonly step: Point } | null;
}

/** An agent's own script instead of photos: its text travels with the list. */
export interface Script {
  readonly name: string;
  readonly script: string;
  readonly args: readonly string[];
}

export interface Plan {
  /** Pictures of one start of the game at most. */
  readonly perStart: number;
  readonly photos: readonly Photo[];
  readonly scripts: readonly Script[];
}

/** One start of the game with its photos, or one script. */
export type Unit = { readonly kind: "photos"; readonly photos: readonly Photo[] } | { readonly kind: "script"; readonly script: Script };

const FRAMES = JSON.parse(readFileSync(new URL("./kadry.json", import.meta.url), "utf8")) as Record<string, unknown>;
export const frameNames = (): string[] => Object.keys(FRAMES);

/** Photos of one start of the game: the start takes a minute, a picture a quarter of it. */
export const PER_START = 6;
const NAME = /^[\p{L}\p{N}][\p{L}\p{N}._-]*$/u;
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const num = (v: unknown, what: string): number => {
  if (typeof v !== "number" || !Number.isFinite(v)) throw new Error(`${what}: ma być liczbą`);
  return v;
};
const point = (v: unknown, what: string): Point => {
  if (!isObject(v)) throw new Error(`${what}: ma być {x, y, z}`);
  return { x: num(v["x"], `${what}.x`), y: num(v["y"], `${what}.y`), z: num(v["z"], `${what}.z`) };
};

const cameraOf = (v: unknown, own: Record<string, unknown>, what: string): Camera => {
  const c = typeof v === "string" ? (own[v] ?? FRAMES[v]) : v;
  if (!isObject(c)) throw new Error(`${what}: nieznany kadr ${JSON.stringify(v)}; są: ${[...Object.keys(own), ...frameNames()].join(", ")}`);
  const seki = c["seki"];
  return {
    eye: point(c["oko"], `${what}.oko`),
    at: point(c["cel"], `${what}.cel`),
    fov: c["fov"] === undefined ? null : num(c["fov"], `${what}.fov`),
    shift: c["przes"] === undefined ? 0 : num(c["przes"], `${what}.przes`),
    seki: isObject(seki) ? { x: num(seki["x"], `${what}.seki.x`), z: num(seki["z"], `${what}.seki.z`), yaw: seki["yaw"] === undefined ? 0 : num(seki["yaw"], `${what}.seki.yaw`) } : null,
  };
};

/** A camera by the name of a frame of `kadry.json`. */
export const cameraNamed = (name: string): Camera => cameraOf(name, {}, "kadr");

/** Pictures the machine can hold and draw in reasonable time without a graphics card. */
const SIDE_MAX = 2560;
const PICTURES_MAX = 60;

const photosOf = (v: unknown, rest: Record<string, unknown>, own: Record<string, unknown>, what: string): Photo[] => {
  if (!isObject(v)) throw new Error(`${what}: ma być obiektem`);
  const o = { ...rest, ...v };
  const names = (Array.isArray(o["kadry"]) ? o["kadry"] : [o["kadr"]]) as unknown[];
  const [w, h] = (o["rozmiar"] ?? [1280, 720]) as [unknown, unknown];
  const size: [number, number] = [num(w, `${what}.rozmiar`), num(h, `${what}.rozmiar`)];
  if (size.some((s) => !Number.isInteger(s) || s < 64 || s > SIDE_MAX)) throw new Error(`${what}.rozmiar: od 64 do ${SIDE_MAX}`);
  const hour = num(o["godzina"] ?? 22, `${what}.godzina`);
  if (hour < 0 || hour >= 24) throw new Error(`${what}.godzina: od 0 do 24`);
  const params = o["parametry"] ?? "";
  if (typeof params !== "string" || params.startsWith("?")) throw new Error(`${what}.parametry: tekst bez znaku zapytania`);
  const s = o["seria"];
  const series = isObject(s) ? { pictures: num(s["klatki"], `${what}.seria.klatki`), step: point(s["krok"], `${what}.seria.krok`) } : null;
  if (series && (!Number.isInteger(series.pictures) || series.pictures < 2 || series.pictures > PICTURES_MAX)) throw new Error(`${what}.seria.klatki: od 2 do ${PICTURES_MAX}`);
  return names.map((k) => {
    const name = typeof o["nazwa"] === "string" ? (names.length > 1 ? `${o["nazwa"]}-${String(k)}` : o["nazwa"]) : typeof k === "string" ? k : "";
    if (!NAME.test(name)) throw new Error(`${what}: brak nazwy albo zły znak w niej (${JSON.stringify(name)}); własny kadr musi mieć "nazwa"`);
    return { name, camera: cameraOf(k, own, `${what} ${name}`), params, hour, size, series };
  });
};

/** The list in the file's words, or why it is wrong. `dir` is the folder the scripts' paths start from; a list that came over already holds their text. */
export const parsePlan = (json: unknown, dir: string | null): Plan => {
  if (!isObject(json)) throw new Error("lista zdjęć ma być obiektem");
  const own = isObject(json["kadry"]) ? json["kadry"] : {};
  const list = json["zdjecia"] ?? [];
  const scripts = json["skrypty"] ?? [];
  if (!Array.isArray(list) || !Array.isArray(scripts)) throw new Error('"zdjecia" i "skrypty" mają być listami');
  const rest = isObject(json["wspolne"]) ? json["wspolne"] : {};
  const perStart = json["naStart"] ?? PER_START;
  if (typeof perStart !== "number" || !Number.isInteger(perStart) || perStart < 1 || perStart > PER_START) throw new Error(`naStart: od 1 do ${PER_START}`);
  const plan: Plan = {
    perStart,
    photos: list.flatMap((v, i) => photosOf(v, rest, own, `zdjecia[${i}]`)),
    scripts: scripts.map((v, i): Script => {
      if (!isObject(v) || typeof v["nazwa"] !== "string" || !NAME.test(v["nazwa"])) throw new Error(`skrypty[${i}]: brak "nazwa"`);
      const text = typeof v["tresc"] === "string" ? v["tresc"] : dir !== null && typeof v["plik"] === "string" ? readFileSync(resolve(dir, v["plik"]), "utf8") : null;
      if (text === null) throw new Error(`skrypty[${i}]: brak "plik"`);
      return { name: v["nazwa"], script: text, args: Array.isArray(v["argumenty"]) ? v["argumenty"].map(String) : [] };
    }),
  };
  const names = [...plan.photos, ...plan.scripts].map((p) => p.name);
  const twice = names.filter((n, i) => names.indexOf(n) !== i);
  if (twice.length > 0) throw new Error(`dwa razy ta sama nazwa: ${[...new Set(twice)].join(", ")}`);
  if (names.length === 0) throw new Error("pusta lista zdjęć");
  return plan;
};

/** The list written back for another machine: every frame by its numbers, every script by its text. */
export const planJson = (p: Plan): unknown => ({
  naStart: p.perStart,
  zdjecia: p.photos.map((x) => ({
    nazwa: x.name,
    kadr: { oko: x.camera.eye, cel: x.camera.at, ...(x.camera.fov === null ? {} : { fov: x.camera.fov }), przes: x.camera.shift, ...(x.camera.seki ? { seki: x.camera.seki } : {}) },
    parametry: x.params,
    godzina: x.hour,
    rozmiar: x.size,
    ...(x.series ? { seria: { klatki: x.series.pictures, krok: x.series.step } } : {}),
  })),
  skrypty: p.scripts.map((s) => ({ nazwa: s.name, tresc: s.script, argumenty: s.args })),
});

const count = (ps: readonly Photo[]): number => ps.reduce((n, x) => n + (x.series?.pictures ?? 1), 0);

/** The list for so many machines: their starts run side by side, so each takes its share of the pictures and not all six. */
export const spread = (p: Plan, machines: number): Plan => ({ ...p, perStart: Math.min(p.perStart, Math.max(1, Math.ceil(count(p.photos) / Math.max(1, machines - p.scripts.length)))) });

/** The starts of the game: photos with the same parameters, hour and size share one, up to `perStart`; a series counts by its pictures. */
export const unitsOf = (p: Plan): Unit[] => {
  const groups = new Map<string, Photo[][]>();
  for (const x of p.photos) {
    const key = JSON.stringify([x.params, x.hour, x.size]);
    const starts = groups.get(key) ?? [];
    groups.set(key, starts);
    const last = starts.at(-1);
    if (last && count(last) + (x.series?.pictures ?? 1) <= p.perStart) last.push(x);
    else starts.push([x]);
  }
  return [...[...groups.values()].flat().map((photos): Unit => ({ kind: "photos", photos })), ...p.scripts.map((script): Unit => ({ kind: "script", script }))];
};
