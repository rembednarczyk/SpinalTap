import { afterAll, describe, expect, it, vi } from "vitest";

/*
 * The world's map and the scenes it draws load without asking the map (ADR-0115 B3b3b2c): no height, paving, wall,
 * building or street prop is looked up when they load, only on the first read of what they place; and since B3b3b2d
 * Alchemia's graph, the markets' festoons and the stage before Centrum Kultury. The sites' table loads first: the sites
 * are the game's places (B3b1). Each query of the map is counted while the scenes load; the chunks' content read as
 * ghosts is `places-ghosts.test.ts`'s.
 *
 * A shared worker (`isolate: false`) may hold the content from an earlier file, bound to the real map, and a hoisted
 * `vi.mock` does not reach it (G-881): the registry is reset and the content imported after the counting stand-ins,
 * and reset again after the file.
 */
const asked = { on: false, what: new Map<string, number>() };
const counted = <M extends Record<string, unknown>>(m: M, names: readonly string[]): M => {
  const out: Record<string, unknown> = { ...m };
  for (const n of names) {
    const f = m[n] as (...a: unknown[]) => unknown;
    out[n] = (...a: unknown[]) => {
      if (asked.on) asked.what.set(n, (asked.what.get(n) ?? 0) + 1);
      return f(...a);
    };
  }
  return out as M;
};
/** The chunks' shaped terrain, each chunk's grid counted when it is asked for (`SHAPED_TERRAIN.get`). */
const terrainCounted = <M extends { SHAPED_TERRAIN: ReadonlyMap<string, unknown> }>(m: M): M => {
  const shaped = m.SHAPED_TERRAIN;
  const get = (id: string): unknown => {
    if (asked.on) asked.what.set("SHAPED_TERRAIN.get", (asked.what.get("SHAPED_TERRAIN.get") ?? 0) + 1);
    return shaped.get(id);
  };
  const SHAPED_TERRAIN = new Proxy(shaped, {
    get: (t, key) => {
      if (key === "get") return get;
      const v = Reflect.get(t, key, t) as unknown;
      return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(t) : v;
    },
  });
  return { ...m, SHAPED_TERRAIN };
};
vi.resetModules();
vi.doMock("../src/content/lublin/terrain", async (orig) => terrainCounted(counted(await orig(), ["groundY", "surfaceY", "onPaving", "restingY"])));
vi.doMock("../src/content/lublin/places", async (orig) => counted(await orig(), ["nearestWall", "inBuilding"]));
vi.doMock("../src/content/street-props", async (orig) => counted(await orig(), ["streetPropsNear"]));
vi.doMock("../src/content/lublin/map-chunks", async (orig) => counted(await orig(), ["rawHeight"]));
afterAll(() => {
  vi.doUnmock("../src/content/lublin/terrain");
  vi.doUnmock("../src/content/lublin/places");
  vi.doUnmock("../src/content/street-props");
  vi.doUnmock("../src/content/lublin/map-chunks");
  vi.resetModules();
});

const FIRST = ["lublin/sites"];
const SCENES = ["alchemia", "alchemia/nav", "alchemia/metro-door", "alchemia/t1-dress", "alchemia/t2-dress", "plac-zamkowy-festoons", "market-festoons", "ck-stage", "world-map", "plac-zamkowy-detail", "katedralny-detail", "katedralny-lights", "dworzec-detail", "metro-detail", "metro-nav", "metro-hall-lamps", "capsule-room", "kanal-underground", "interior-areas", "interior-floors", "district-targ", "po-farze-detail", "rynek-detail", "grodzka-detail", "deptak-detail", "lubartowska-detail", "plac-litewski-detail", "room-dressing-rooms"];

/**
 * The scenes' lists made on first use (`lazyArray`), by module: none made when they load. A list made of lists already
 * made asks nothing of the map, so made at once it would be unseen by the count above; `lazyFilled` sees that.
 */
const LISTS: Record<string, readonly string[]> = {
  alchemia: [
    "ALCHEMIA_ROOF_PIECES",
    "FRONT_ROOM_PIECES",
    "FRONT_ROOM_DRAWN",
    "DEPTAK_NIGHT_PIECES",
    "ALCHEMIA_TIER_PIECES",
    "ALCHEMIA_PIECES",
    "ALCHEMIA_ROOF_PROPS",
    "ROOF_SOLID_PROPS",
    "ALCHEMIA_HALL_PROPS",
    "SHOP_SOLID_PROPS",
    "P2_PROPS",
    "SHELTER_PROPS",
    "CAR_LIFT_PROPS",
    "MALL_PROPS",
    "FOODHALL_SOLID_PROPS",
    "FRONT_PLAZA_SOLID_PROPS",
    "C7_PROPS",
    "DEPTAK_SOLID_PROPS",
    "DEPTAK_NIGHT_SOLID_PROPS",
    "FRONT_STOREY_PROPS",
    "FRONT_SHOP_SOLID_PROPS",
    "FRONT_ROOM_MODELS",
    "FRONT_ROOM_SOLID_PROPS",
    "FRONT_O5_PROPS",
    "FRONT_VENUE_SIGNS",
    "ALCHEMIA_PROPS",
    "ALCHEMIA_VAULTS",
  ],
  "alchemia/metro-door": ["METRO_DOOR_PIECES", "P1_ALL_PIECES"],
  "alchemia/t1-dress": ["T1_FURNITURE", "T1_DETAIL"],
  "alchemia/t2-dress": ["T2_DETAIL"],
  "plac-zamkowy-festoons": ["PLAC_ZAMKOWY_FESTOONS"],
  "market-festoons": ["RUSKA_FESTOONS", "BAZAR_FESTOONS", "MARKET_FESTOONS", "MARKET_NEON_EDGES"],
  "ck-stage": ["STAGE_SPOTS"],
  "world-map": ["ROOM_DETAIL_SCENERY"],
  "plac-zamkowy-detail": ["PLAC_ZAMKOWY_STALLS", "PLAC_ZAMKOWY_DETAIL", "PLAC_ZAMKOWY_SIGNS"],
  "katedralny-detail": ["KATEDRALNY_DETAIL"],
  "dworzec-detail": ["DWORZEC_DETAIL"],
  "metro-detail": ["METRO_DETAIL"],
  "metro-hall-lamps": ["METRO_HALL_LAMPS"],
  "kanal-underground": ["TRASA_PODZIEMNA_ROOMS"],
  "interior-areas": ["INTERIORS"],
  "district-targ": ["BAZAR_STALLS", "RUSKA_STALLS", "TARG_MARKET_DETAIL", "HEBI_BULBS", "HEBI_BULB_DETAIL", "HEBI_LAMPS", "DWORZEC_METRO_DETAIL", "DWORZEC_METRO_LAMPS", "SCENE_LAMP_GROUPS", "TARG_RADIOS", "SCENE_RADIOS"],
  "po-farze-detail": ["FARA_BENCHES", "PO_FARZE_DETAIL"],
  "rynek-detail": ["RYNEK_FURNITURE", "RYNEK_DETAIL"],
  "grodzka-detail": ["GRODZKA_FURNITURE", "GRODZKA_SOLIDS", "GRODZKA_DETAIL"],
  "deptak-detail": ["DEPTAK_FURNITURE", "DEPTAK_SOLIDS", "DEPTAK_DETAIL"],
  "lubartowska-detail": ["LUBARTOWSKA_FURNITURE", "LUBARTOWSKA_DETAIL"],
  "plac-litewski-detail": ["PLAC_LITEWSKI_FURNITURE", "PLAC_LITEWSKI_DETAIL"],
  "room-dressing-rooms": ["P2_TUNNEL_DRESSING", "TESSEN_OFFICE_DRESSING", "SHELTER_DRESSING", "P1_DRESSING", "W3_HALL_DRESSING"],
};

describe("the world's map and its scenes on first use (ADR-0115 B3b3b2c)", () => {
  it("loads them without a query of the map, and asks it on the first read of what they place", async () => {
    for (const path of FIRST) await import(/* @vite-ignore */ `../src/content/${path}`);
    asked.on = true;
    const ms: Record<string, unknown>[] = [];
    for (const path of SCENES) ms.push((await import(/* @vite-ignore */ `../src/content/${path}`)) as Record<string, unknown>);
    expect(Object.fromEntries(asked.what)).toEqual({});
    const { lazyFilled } = await import("../src/content/lazy");
    const lists = SCENES.flatMap((path, i) => (LISTS[path] ?? []).map((name) => [`${path} ${name}`, ms[i]![name] as readonly unknown[]] as const));
    expect(lists.length).toBe(Object.values(LISTS).flat().length);
    expect(lists.filter(([, l]) => lazyFilled(l)).map(([n]) => n)).toEqual([]);
    for (const [, l] of lists) void l.length;
    expect(lists.filter(([, l]) => !lazyFilled(l)).map(([n]) => n)).toEqual([]);
    const { ROOM_DETAIL_SCENERY, WORLD_CHUNKS, worldNav } = await import("../src/content/world-map");
    const { interiors } = await import("../src/content/interior-areas");
    const { SCENE_LAMP_GROUPS } = await import("../src/content/district-targ");
    const { ALCHEMIA_NAV } = await import("../src/content/alchemia/nav");
    const { METRO_DOOR } = await import("../src/content/alchemia/metro-door");
    const { CINEMA_SEAT } = await import("../src/content/ck-stage");
    expect([ROOM_DETAIL_SCENERY.length > 0, worldNav().nodes.length > 0, interiors().length > 0, SCENE_LAMP_GROUPS.every((g) => g.lamps.length > 0)]).toEqual([true, true, true, true]);
    expect([ALCHEMIA_NAV.nodes.length > 0, Number.isFinite(METRO_DOOR.hall), Number.isFinite(CINEMA_SEAT.at.y)]).toEqual([true, true, true]);
    expect(WORLD_CHUNKS.filter((c) => c.terrain).length).toBeGreaterThan(0);
    expect([(asked.what.get("groundY") ?? 0) > 0, (asked.what.get("SHAPED_TERRAIN.get") ?? 0) > 0]).toEqual([true, true]);
  });
});
