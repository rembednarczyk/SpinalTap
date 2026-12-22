import { describe, expect, it } from "vitest";
import { FAITHFUL, type Vec3, hm } from "@seki/core";
import {
  FAITHFUL_ACTORS,
  FAITHFUL_SCHEDULES,
  FAITHFUL_SPOTS,
  FARA_PROJECTOR,
  KANAL_SPOTS,
  OUT_OF_SIGHT,
  SCHEDULES,
  type ScheduleDef,
  VIGIL_CANDLES,
  WORLD_CHUNKS,
  chunkAt,
  isPresent,
  scheduledPose,
} from "../src";
import { GAME_ACTORS } from "../src/content/street-props";
import { WORLD_BARRIERS } from "../src/content/world-barriers";
import { distanceToBarrier } from "../src/content/lublin/barriers";
import { groundY } from "../src/content/lublin/terrain";
import { inBuilding } from "../src/content/lublin/places";
import { onRoad } from "../src/content/lublin/roads";
import { FARA_LEVEL } from "../src/content/lublin/fara-pad";

/**
 * "Wierni hologramu" in the world (ADR-0108): the sexton, the kid and the vigil stand on the
 * fara's levelled square inside its foundations, clear of their walls and piers (G-1003: every
 * place of a plan and its variants on the floor), Kurosawa on Zamkowa; no one of them comes or
 * goes before the player's eyes when Hideo takes the permit or the projector after dark.
 */

const BODY = 0.45;
const BARRIERS = Object.values(WORLD_BARRIERS).flat();
const SOLIDS = WORLD_CHUNKS.flatMap((c) => c.props).filter((p) => p.solid && p.view.kind === "block" && !p.mechanism);
const wallAt = (p: Vec3): number => Math.min(99, ...BARRIERS.filter((b) => Math.abs(b.x - p.x) < 30 && Math.abs(b.z - p.z) < 30).map((b) => distanceToBarrier(b, p.x, p.z)));
const blocked = (p: Vec3): boolean =>
  SOLIDS.some((s) => {
    if (s.view.kind !== "block" || s.view.slope) return false;
    const { x: w, y: h, z: d } = s.view.size;
    if (s.center.y + h / 2 <= p.y + 0.3 || s.center.y - h / 2 >= p.y + 1.8) return false;
    return Math.abs(p.x - s.center.x) < w / 2 + BODY && Math.abs(p.z - s.center.z) < d / 2 + BODY;
  });

/** Every plan of the job, its variants' too. */
const PLANS: readonly [string, ScheduleDef][] = Object.entries(FAITHFUL_SCHEDULES).flatMap(([key, def]) => [[key, def] as [string, ScheduleDef], ...(def.variants ?? []).map((v, i) => [`${key}#${i}`, v.plan] as [string, ScheduleDef])]);

/** Points every 25 cm along a plan's walks, each from where the stop before left off. */
const walked = (def: ScheduleDef): Vec3[] =>
  def.stops.flatMap((stop, i) => {
    const before = def.stops[(i - 1 + def.stops.length) % def.stops.length] ?? stop;
    const line = [before.path.at(-1) ?? before.path[0], ...stop.path];
    return line.slice(1).flatMap((b, k) => {
      const a = line[k]!;
      const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.25));
      return Array.from({ length: n + 1 }, (_, j) => ({ x: a.x + ((b.x - a.x) * j) / n, y: a.y + ((b.y - a.y) * j) / n, z: a.z + ((b.z - a.z) * j) / n }));
    });
  });

const flat = (a: Vec3, b: { readonly x: number; readonly z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

describe("Wierni hologramu: where its people stand (ADR-0108)", () => {
  const spots = [...Object.entries(FAITHFUL_SPOTS), ...PLANS.flatMap(([key, def]) => def.stops.map((s) => [`${key} ${s.label}`, s.path.at(-1)!] as const))];

  it.each(spots)("%s stands on the floor of a chunk, clear of walls, solids, houses and roads", (_name, p) => {
    expect(chunkAt(p.x, p.z)).not.toBeNull();
    expect(p.y).toBeCloseTo(groundY(p.x, p.z), 6);
    expect(wallAt(p)).toBeGreaterThan(0.6);
    expect(blocked(p)).toBe(false);
    expect(inBuilding(p.x, p.z)).toBe(false);
    expect(onRoad(p.x, p.z)).toBe(false);
  });

  it("puts the sexton, the kid and the vigil on the fara's levelled square, in its chunk", () => {
    for (const def of PLANS.filter(([k]) => !k.startsWith("nao#")).map(([, d]) => d))
      for (const s of def.stops) {
        const p = s.path.at(-1)!;
        expect(p.y, `${s.label} ${p.x},${p.z}`).toBeCloseTo(FARA_LEVEL, 6);
        expect(chunkAt(p.x, p.z)?.id).toBe("stare-miasto-1-1");
      }
  });

  it.each(PLANS)("%s walks clear of the foundations' walls and piers, on the floor", (_key, def) => {
    const bad = walked(def).filter((p) => wallAt(p) < BODY || blocked(p) || Math.abs(p.y - groundY(p.x, p.z)) > 0.05);
    expect(bad.map((p) => `${p.x.toFixed(2)},${p.z.toFixed(2)}`)).toEqual([]);
  });

  it.each(PLANS)("%s arrives at each stop before the next begins", (key, def) => {
    def.stops.forEach((stop, i) => {
      const next = def.stops[(i + 1) % def.stops.length] ?? stop;
      const minutes = (next.at - stop.at + 1440) % 1440 || 1440;
      expect(scheduledPose(def, { seconds: (stop.at + minutes - 1) * 60 }).arrived, `${key} ${stop.label}`).toBe(true);
    });
  });

  it("keeps everyone a step apart where they stand at night, the projector free", () => {
    const night = PLANS.filter(([k]) => !k.includes("#")).map(([k, def]) => [k, scheduledPose(def, { seconds: hm(23, 30) * 60 }).position] as const);
    for (const [a, p] of night) {
      expect(flat(p, FARA_PROJECTOR), a).toBeGreaterThan(1);
      for (const [b, q] of night) if (a < b) expect(flat(p, q), `${a} ${b}`).toBeGreaterThan(1.2);
    }
  });
});

describe("Wierni hologramu: who comes and goes, and where from (ADR-0108)", () => {
  const defsOf = (key: string) => GAME_ACTORS.filter((a) => a.spawn.key === key);

  it("takes Setsuko off the square with the projector, brings the vigil with the permit", () => {
    const setsuko = defsOf("setsuko")[0]!;
    expect(isPresent(setsuko.when, [])).toBe(true);
    expect(isPresent(setsuko.when, [FAITHFUL.kept])).toBe(true);
    expect(isPresent(setsuko.when, [FAITHFUL.surrendered])).toBe(false);
    const vigil = FAITHFUL_ACTORS.filter((a) => a.spawn.key.startsWith("faithful-"));
    expect(vigil).toHaveLength(4);
    for (const v of vigil) {
      expect(isPresent(v.when, [FAITHFUL.sold])).toBe(false);
      expect(isPresent(v.when, [FAITHFUL.kept])).toBe(true);
    }
    // Nao moves to the terrace once the projector is gone, by a plan of her own.
    expect(SCHEDULES.nao?.variants?.map((v) => v.when)).toEqual([{ all: [FAITHFUL.sold] }, { all: [FAITHFUL.surrendered] }]);
  });

  it("never has two Kurosawas at once: each pair of his places rules the other out by a flag", () => {
    const places = ["kurosawa", "kurosawa-castle", "kurosawa-zamkowa"].flatMap((k) => defsOf(k).map((d) => [k, d.when ?? {}] as const));
    expect(places.filter(([k]) => k === "kurosawa-zamkowa")).toHaveLength(3);
    // Act II's and act III's bodies are apart by the story's order (cast-view test); Zamkowa's by the flags.
    for (const [i, [a, p]] of places.entries())
      for (const [b, q] of places.slice(i + 1).filter(([k]) => a === "kurosawa-zamkowa" || k === "kurosawa-zamkowa")) {
        const apart = (p.all ?? []).some((f) => (q.none ?? []).includes(f)) || (q.all ?? []).some((f) => (p.none ?? []).includes(f));
        expect(apart, `${a} ${JSON.stringify(p)} / ${b} ${JSON.stringify(q)}`).toBe(true);
      }
  });

  it("stands the vigil's candles on the floor, clear of the walls, of every walk and stand of the job's people and of the projector", () => {
    expect(VIGIL_CANDLES.length).toBeGreaterThanOrEqual(16);
    const people = [...PLANS.flatMap(([, def]) => walked(def)), ...FAITHFUL_ACTORS.map((a) => a.spawn.position), FARA_PROJECTOR];
    for (const c of VIGIL_CANDLES) {
      expect(Math.abs(groundY(c.x, c.z) - FARA_LEVEL), `${c.x},${c.z} on the floor`).toBeLessThan(0.05);
      expect(wallAt(c), `${c.x},${c.z} off the walls`).toBeGreaterThan(0.15);
      const near = Math.min(...people.map((p) => flat(c, p)));
      expect(near, `${c.x},${c.z} off the people's ways`).toBeGreaterThan(0.5);
    }
  });

  it("keeps Kurosawa on Zamkowa out of sight of the projector and of SAKE", () => {
    expect(flat(FAITHFUL_SPOTS.kurosawa, FARA_PROJECTOR)).toBeGreaterThan(OUT_OF_SIGHT);
    expect(flat(FAITHFUL_SPOTS.kurosawa, KANAL_SPOTS.hideoSake)).toBeGreaterThan(OUT_OF_SIGHT);
    expect(flat(FAITHFUL_SPOTS.kurosawa, KANAL_SPOTS.hideoHome)).toBeGreaterThan(OUT_OF_SIGHT);
  });

  it("has Hideo out of sight of the foundations and of Kurosawa whenever he takes paper (21:00-8:00)", () => {
    const hideo = SCHEDULES.hideo!;
    const watched = [...PLANS.flatMap(([, def]) => def.stops.map((s) => s.path.at(-1)!)), FAITHFUL_SPOTS.kurosawa];
    let nearest = Infinity;
    for (let minute = hm(21); minute < hm(21) + 11 * 60; minute++) {
      const at = scheduledPose(hideo, { seconds: (minute % 1440) * 60 }).position;
      for (const p of watched) nearest = Math.min(nearest, flat(at, p));
    }
    expect(nearest).toBeGreaterThan(OUT_OF_SIGHT);
  });
});
