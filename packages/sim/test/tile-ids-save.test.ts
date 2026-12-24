import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SAVE_SCHEMA_VERSION, type SaveSnapshot, TILE_ENTITY_BASE } from "@seki/core";
import { Simulation } from "../src";

/**
 * A save holds no entity's id (ADR-0115 point 4): people by key, doors by key, the cars taken by
 * their place. So a save made before the map tiles' entity ids (ADR-0115 commit 7) loads the same
 * after them, with no new schema version. The saves of `fixtures/saves-before-tile-ids` were made by
 * the code before that commit (W-3's job alarmed, its guards fighting on; a new game with the crowd
 * and the traffic walked to Podzamcze), and that code loaded each back to the very same snapshot.
 * They were v57; v58 only names a taken car's index flag by its place, and they have no such flag,
 * so the v58 migration changes nothing in them but the version, which they carry; v59 (ADR-0116
 * stage 5b) only adds Tessen's units on calls, none of them out here (no `police`), likewise, v60
 * (stage 5b2) only their crews at the doors, and v61 (ADR-0119 E3) only the weapons fallen from dead
 * hands, none in them; v62 (ADR-0119 E3 part 2) only the loot kept in dead bodies, none in them
 * either; v63 (ADR-0066 stage 3) gives their Normal profile its parry window 1, as the migration does;
 * v64 (ADR-0126) only the player's dodge roll, none in them; v65 (ADR-0119 E3 part 4) only the takeaway
 * bags of bodies cleared away, none in them; v68 (ADR-0089 stage 7a) only a gunner's fight from cover, none in
 * them (saved before it); v69 (ADR-0125 4b1) only a heavy blow, a kick, the button's hold and a sidestep under
 * way, none in them either; v70 (G-1391) only who sits in Tessen's cars on calls and their doors, none out here.
 */

const SAVES = new URL("./fixtures/saves-before-tile-ids/", import.meta.url);
const read = (name: string): SaveSnapshot => JSON.parse(readFileSync(new URL(`${name}.json`, SAVES), "utf8")) as SaveSnapshot;
const roundTrip = (s: SaveSnapshot): SaveSnapshot => JSON.parse(JSON.stringify(s)) as SaveSnapshot;

/** A snapshot without its numeric `id` fields, were there any. */
const withoutIds = (v: unknown): unknown =>
  Array.isArray(v) ? v.map(withoutIds) : v !== null && typeof v === "object" ? Object.fromEntries(Object.entries(v).filter(([k, x]) => !(k === "id" && typeof x === "number")).map(([k, x]) => [k, withoutIds(x)])) : v;

/** Members who are thugs since the save (ADR-0125 4b2b2): as whole as they were saved, of a thug's health. */
const THUGS: Readonly<Record<string, number>> = { "hebi-bus-station-2": 122 };
const withThugs = (s: SaveSnapshot): SaveSnapshot => ({
  ...s,
  entities: s.entities.map((e) => {
    const max = THUGS[e.key];
    return max === undefined ? e : { ...e, hp: Math.round((e.hp! / e.maxHp!) * max), maxHp: max };
  }),
});

describe("a save from before the tiles' entity ids (ADR-0115 point 4)", () => {
  it.each([
    ["w3-alarmed", "off"],
    ["city", "high"],
  ] as const)("loads the same: %s", (name, crowd) => {
    const saved = read(name);
    expect(saved.version).toBe(SAVE_SCHEMA_VERSION);
    const loaded = Simulation.fromSnapshot(roundTrip(saved), undefined, crowd, crowd);
    expect(withoutIds(roundTrip(loaded.snapshot(null, "t", "")))).toEqual(withoutIds(withThugs(saved)));
    // The keyed people and devices of the tiles' chunks woke with their tiles' ids, not the allocator's they had
    // when it was saved (a job's people, `c<n>-…`, keep the allocator's).
    const tiled = new Set(loaded.streamer.chunks.filter((c) => c.tile !== undefined).map((c) => c.id));
    const own = [...loaded.world].filter((e) => e.key && e.key !== "player" && !/^c\d+-/.test(e.key) && tiled.has(e.chunk ?? ""));
    expect(own.length).toBeGreaterThan(3);
    expect(own.filter((e) => e.id < TILE_ENTITY_BASE).map((e) => e.key)).toEqual([]);
  });

  it("a member wounded in the save, a thug since, comes back as wounded", () => {
    const saved = read("city");
    const wounded = { ...saved, entities: saved.entities.map((e) => (e.key === "hebi-bus-station-2" ? { ...e, hp: 50 } : e)) };
    const back = Simulation.fromSnapshot(roundTrip(wounded), undefined, "high", "high").snapshot(null, "t", "");
    expect(back.entities.find((e) => e.key === "hebi-bus-station-2")).toMatchObject({ hp: 56, maxHp: 122 });
  });
});
