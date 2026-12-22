import { afterEach, describe, expect, it, vi } from "vitest";
import type * as Rooms from "../src/content/room-detail-scenery";
import type * as WorldMap from "../src/content/world-map";
import type * as Targ from "../src/content/district-targ";
import type * as Metro from "../src/content/metro";
import type * as MetroDetail from "../src/content/metro-detail";
import type * as Lazy from "../src/content/lazy";
import type * as MetroDoor from "../src/content/alchemia/metro-door";
import type * as Festoons from "../src/content/plac-zamkowy-festoons";
import { ROOM_DETAILS, ROOM_DETAIL_PARTS, ROOM_DETAIL_SCENERY } from "../src/content/room-detail-scenery";
import { W3_SCENERY_PARTS } from "../src/content/world-map";
import { SCENE_LAMP_GROUPS, type SceneLampGroup } from "../src/content/district-targ";
import { METRO_ENTRANCES, METRO_ENTRANCE_SITES, METRO_PLATFORMS, METRO_PLATFORM_COUNT, metroEntrance, metroEntranceAt, metroPlatformAt } from "../src/content/metro";
import { W3_BOUNDS, W3_SCENERY } from "../src/content/tessen-w3";
import { metroDoor } from "../src/content/alchemia/metro-door";
import { PLAC_ZAMKOWY_FESTOONS } from "../src/content/plac-zamkowy-festoons";
import { MAP_CHUNKS } from "../src/content/lublin/map-chunks";
import { lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import { NOT_LOADED, enterQuay, overRegistry, text } from "./fixtures/tile-registry";

/**
 * The scenery's parts by place and the scenes' lights (ADR-0115 B3c3b): over the registry of the tiles round the start
 * the rooms' detail, W-3's scenery and the lights' list of the start's chunks are the city's, reading no chunk of the
 * quay; the quay's room and W-3 read it, and once its tiles are in, give the city's; the pavilions' lights stand on the
 * terrain baked under them (B3c6a), so the quay's is the city's without its tiles.
 */

const CITY = lublinTables();
const QUAY = MAP_CHUNKS.filter((c) => c.id.startsWith("nabrzeze-")).map((c) => c.id);
const HELD = MAP_CHUNKS.filter((c) => !c.id.startsWith("nabrzeze-")).map((c) => c.id);
/** The quay's pavilion's light: its group is listed with the others, its light stands on the quay's terrain, baked (B3c6a). */
const QUAY_HALL = "metro-hall-doki-A";
type Box = { readonly minX: number; readonly maxX: number; readonly minZ: number; readonly maxZ: number };
const inBox = (b: Box, p: { readonly x: number; readonly z: number }): boolean => p.x >= b.minX && p.x <= b.maxX && p.z >= b.minZ && p.z <= b.maxZ;
const meet = (a: Box, b: Box): boolean => a.minX <= b.maxX && a.maxX >= b.minX && a.minZ <= b.maxZ && a.maxZ >= b.minZ;
const groupsText = (groups: readonly SceneLampGroup[]) => text(groups.map((g) => [g.id, g.centre, g.near]));
const lampsOf = (groups: readonly SceneLampGroup[], id: string) => groups.find((g) => g.id === id)!.lamps;

afterEach(() => {
  setLublinTables(CITY);
  vi.resetModules();
});

describe("the scenery by place and the scenes' lights round the start (ADR-0115 B3c3b)", () => {
  it("makes the start's rooms, W-3's scenery and the lights as the city's without the quay's tiles; the quay's once they are in", async () => {
    const registry = overRegistry();
    const rooms = (await import("../src/content/room-detail-scenery")) as typeof Rooms;
    const wm = (await import("../src/content/world-map")) as typeof WorldMap;
    const targ = (await import("../src/content/district-targ")) as typeof Targ;
    const metro = (await import("../src/content/metro")) as typeof Metro;
    const door = (await import("../src/content/alchemia/metro-door")) as typeof MetroDoor;
    const festoons = (await import("../src/content/plac-zamkowy-festoons")) as typeof Festoons;
    let views = 0;
    for (const id of HELD) {
      const own = rooms.ROOM_DETAIL_PARTS.of(id);
      expect(text(own), id).toBe(text(ROOM_DETAIL_PARTS.of(id)));
      expect(wm.W3_SCENERY_PARTS.of(id), id).toEqual([]);
      views += own.length;
    }
    // Every room but the quay's: W-3's six and the quay's platform.
    expect(views).toBe(ROOM_DETAIL_SCENERY.filter((v) => !v.chunk.startsWith("nabrzeze-")).length);
    // The lights' list whole and each group's light, the quay's pavilion's too (its street baked under it since
    // B3c6a), the pavilions built alone, Alchemia's door to P-1, the market's cables clear of the pavilions' roofs.
    expect(groupsText(targ.SCENE_LAMP_GROUPS)).toBe(groupsText(SCENE_LAMP_GROUPS));
    for (const g of targ.SCENE_LAMP_GROUPS) expect(text(g.lamps), g.id).toBe(text(lampsOf(SCENE_LAMP_GROUPS, g.id)));
    expect(text(metro.metroEntrance("targ", "B"))).toBe(text(metroEntrance("targ", "B")));
    expect(text(metro.metroEntrance("doki", "A"))).toBe(text(metroEntrance("doki", "A")));
    expect(text(door.metroDoor())).toBe(text(metroDoor()));
    expect(text(festoons.PLAC_ZAMKOWY_FESTOONS)).toBe(text(PLAC_ZAMKOWY_FESTOONS));
    expect(() => rooms.ROOM_DETAIL_PARTS.of("nabrzeze-1-1")).toThrow(NOT_LOADED);
    expect(() => wm.W3_SCENERY_PARTS.of("nabrzeze-1-1")).toThrow(NOT_LOADED);
    enterQuay(registry);
    for (const id of QUAY) {
      expect(text(rooms.ROOM_DETAIL_PARTS.of(id)), id).toBe(text(ROOM_DETAIL_PARTS.of(id)));
      expect(text(wm.W3_SCENERY_PARTS.of(id)), id).toBe(text(W3_SCENERY_PARTS.of(id)));
    }
    expect(text(lampsOf(targ.SCENE_LAMP_GROUPS, QUAY_HALL))).toBe(text(lampsOf(SCENE_LAMP_GROUPS, QUAY_HALL)));
  });

  it("makes a room's view only for a chunk its site meets", async () => {
    vi.resetModules();
    const rooms = (await import("../src/content/room-detail-scenery")) as typeof Rooms;
    const md = (await import("../src/content/metro-detail")) as typeof MetroDetail;
    const { lazyFilled } = (await import("../src/content/lazy")) as typeof Lazy;
    const chunk = MAP_CHUNKS.find((c) => c.id === "krakowskie-2-0")!;
    expect(rooms.ROOM_DETAIL_PARTS.of(chunk.id).length).toBeGreaterThan(0);
    const made = rooms.ROOM_DETAILS.filter((r) => lazyFilled(r.items)).map((r) => r.name);
    // Krakowskie's rooms made on first use (Plac Łokietka's platform, the car wash), none off the chunk, W-3's neither.
    expect(made).toEqual(expect.arrayContaining(["metro-kanal-A", "car-wash"]));
    expect(rooms.ROOM_DETAILS.filter((r) => made.includes(r.name) && !meet(r.site, chunk.bounds)).map((r) => r.name)).toEqual([]);
    // Each platform's detail made alone: Plac Łokietka's, not the others.
    expect(Array.from({ length: METRO_PLATFORM_COUNT }, (_, i) => lazyFilled(md.metroDetailAt(i)))).toEqual([false, true, false, false]);
  });

  it("holds every room's pieces in its site and W-3's scenery in W-3's bounds; the entrances alone are the stations' own", () => {
    for (const r of ROOM_DETAILS) for (const p of r.items) expect(inBox(r.site, p), `${r.name} ${p.x},${p.z}`).toBe(true);
    // A view's chunk holds its first piece, so it meets the room's site.
    const bounds = new Map(MAP_CHUNKS.map((c) => [c.id, c.bounds]));
    for (const v of ROOM_DETAIL_SCENERY) if (v.view.kind === "street-props") expect(inBox(bounds.get(v.chunk)!, v.view.items[0]!), v.chunk).toBe(true);
    expect(ROOM_DETAIL_SCENERY.length).toBe(ROOM_DETAILS.filter((r) => r.items.length > 0).length);
    for (const s of W3_SCENERY) expect(inBox(W3_BOUNDS, s.in), `${s.in.x},${s.in.z}`).toBe(true);
    // The entrances and platforms built alone are the lists' very objects, the sites' outlines and roofs the pavilions'.
    METRO_ENTRANCES.forEach((e, i) => {
      expect(metroEntranceAt(i)).toBe(e);
      expect(metroEntrance(e.station, e.label)).toBe(e);
      expect(METRO_ENTRANCE_SITES[i]!.outline).toEqual(e.outline);
      expect(METRO_ENTRANCE_SITES[i]!.roof).toEqual(e.roof);
      expect(METRO_ENTRANCE_SITES[i]!.platform !== null).toBe(e.platform !== null);
    });
    expect(METRO_PLATFORMS.length).toBe(METRO_PLATFORM_COUNT);
    METRO_PLATFORMS.forEach((p, k) => expect(metroPlatformAt(k)).toBe(p));
  });
});
