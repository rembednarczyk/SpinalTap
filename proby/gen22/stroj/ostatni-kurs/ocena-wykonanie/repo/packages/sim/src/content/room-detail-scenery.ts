import type { StreetPropItem } from "@seki/core";
import type { Rect } from "./builders";
import { CAR_WASH_DETAIL } from "./car-wash-detail";
import { BRAMA_DETAIL } from "./brama-detail";
import { CLINIC_DETAIL } from "./clinic-detail";
import { KOI_DETAIL } from "./koi-detail";
import { KOI_BACK_DETAIL } from "./koi-back";
import { TRASA_DETAIL } from "./trasa-detail";
import { CAPSULE_DETAIL } from "./capsule-detail";
import { CAPSULE_SITE } from "./capsule-room";
import { TESSEN_OFFICE_DETAIL } from "./tessen-w3/office-detail";
import { W3_BASEMENT_DETAIL } from "./tessen-w3/basement-detail";
import { W3_HALL_DETAIL } from "./tessen-w3/hall-detail";
import { W3_OUTSIDE_DETAIL } from "./tessen-w3/outside-dress";
import { W3_BOUNDS } from "./tessen-w3/site";
import { metroDetailAt } from "./metro-detail";
import { METRO_PLATFORM_COUNT, metroPlatformSite } from "./metro";
import { SHELTER_DETAIL } from "./alchemia/shelter-detail";
import { PAVILION_ROOF_DETAIL } from "./alchemia/pavilion-roof-dress";
import { P2_DETAIL } from "./alchemia/p2-detail";
import { P1_DETAIL } from "./alchemia/p1-detail";
import { FOODHALL_DETAIL } from "./alchemia/foodhall-detail";
import { T1_DETAIL, T2_DETAIL } from "./alchemia";
import { P1_DRESSING, P2_TUNNEL_DRESSING, SHELTER_DRESSING, TESSEN_OFFICE_DRESSING, W3_HALL_DRESSING } from "./room-dressing-rooms";
import { SHOP_DRESSING } from "./room-dressing-shops";
import { PLAC_LITEWSKI_DETAIL } from "./plac-litewski-detail";
import { RYNEK_DETAIL } from "./rynek-detail";
import { GRODZKA_DETAIL } from "./grodzka-detail";
import { DEPTAK_DETAIL } from "./deptak-detail";
import { PLAC_ZAMKOWY_AREA, PLAC_ZAMKOWY_DETAIL } from "./plac-zamkowy-detail";
import { DWORZEC_DETAIL } from "./dworzec-detail";
import { PO_FARZE_DETAIL } from "./po-farze-detail";
import { LUBARTOWSKA_DETAIL } from "./lubartowska-detail";
import { KATEDRALNY_DETAIL } from "./katedralny-detail";
import { BAZAR_AREA, DWORZEC_METRO_DETAIL, HEBI_BULB_DETAIL, RUSKA_AREA, TARG_MARKET_DETAIL } from "./district-targ";
import { TRASA_PODZIEMNA_BOUNDS } from "./kanal-underground";
import { CLINIC_SITE, KOI_SITE } from "./lublin/sites";
import type { SceneryItem } from "./lublin/city";
import { type SceneryParts, joinedScenery, mapChunkOf, sitedScenery } from "./scenery-sites";
import { lazyArray } from "./lazy";

/*
 * The rooms' detail built by Blender after their cards (ADR-0098), one view a room, in the chunk of its first piece; the
 * scenes of the locations' cards (ADR-0102) go the same way. Each room with its site (ADR-0115 B3c3b): a rectangle that
 * holds every piece of it (a test pins it, naming the room), known before the room is made, so the catalog makes a
 * room's view only for a chunk its site meets. Before, the first chunk asked made every room, the metro's platforms with
 * the quay's among them. The sites are the room's own where the content has one (a room cut into a tenement, W-3's
 * bounds, a platform's floor, a square's market), else baked round its pieces to the metre with a metre to spare.
 */

/** A room's detail and where it stands. */
interface RoomDetail {
  readonly name: string;
  readonly site: Rect;
  readonly items: readonly StreetPropItem[];
}

/** Alchemia's rooms (ADR-0074, ADR-0093): its gallery, food hall, P-1, P-2, shelter, pavilion roof and terraces. */
const ALCHEMIA: Rect = { minX: 390, maxX: 455, minZ: -10, maxZ: 115 };
/** Both food markets of Podzamcze, the Bazaar and Targ na Ruskiej, under one rectangle. */
const MARKETS: Rect = { minX: Math.min(BAZAR_AREA.minX, RUSKA_AREA.minX), maxX: Math.max(BAZAR_AREA.maxX, RUSKA_AREA.maxX), minZ: Math.min(BAZAR_AREA.minZ, RUSKA_AREA.minZ), maxZ: Math.max(BAZAR_AREA.maxZ, RUSKA_AREA.maxZ) };
const rect = (minX: number, maxX: number, minZ: number, maxZ: number): Rect => ({ minX, maxX, minZ, maxZ });
/** A room cut into a tenement with its walls: its rectangle and a metre round it (the pieces on its walls). */
const walled = (r: Rect): Rect => rect(r.minX - 1, r.maxX + 1, r.minZ - 1, r.maxZ + 1);

/** The platforms' detail, each on its platform's floor (`platformArea`), in `METRO_DETAIL`'s order. */
const platforms = (): RoomDetail[] =>
  Array.from({ length: METRO_PLATFORM_COUNT }, (_, i) => {
    const s = metroPlatformSite(i);
    return { name: `metro-${s.station}-${s.label}`, site: s.platform!, items: metroDetailAt(i) };
  });

/** The rooms in the order they came: the scenery's last views, so every id before them stays (a new room goes last). */
export const ROOM_DETAILS: readonly RoomDetail[] = [
  { name: "koi", site: walled(KOI_SITE.rect), items: KOI_DETAIL },
  { name: "clinic", site: walled(CLINIC_SITE.rect), items: CLINIC_DETAIL },
  { name: "tessen-office", site: W3_BOUNDS, items: TESSEN_OFFICE_DETAIL },
  { name: "trasa", site: TRASA_PODZIEMNA_BOUNDS, items: TRASA_DETAIL },
  { name: "capsule", site: walled(CAPSULE_SITE.rect), items: CAPSULE_DETAIL },
  { name: "w3-basement", site: W3_BOUNDS, items: W3_BASEMENT_DETAIL },
  { name: "w3-hall", site: W3_BOUNDS, items: W3_HALL_DETAIL },
  ...platforms(),
  { name: "shelter", site: ALCHEMIA, items: SHELTER_DETAIL },
  { name: "p2", site: ALCHEMIA, items: P2_DETAIL },
  { name: "p1", site: ALCHEMIA, items: P1_DETAIL },
  { name: "foodhall", site: ALCHEMIA, items: FOODHALL_DETAIL },
  { name: "p2-tunnel-dressing", site: ALCHEMIA, items: P2_TUNNEL_DRESSING },
  { name: "tessen-office-dressing", site: W3_BOUNDS, items: TESSEN_OFFICE_DRESSING },
  { name: "shop-dressing", site: ALCHEMIA, items: SHOP_DRESSING },
  { name: "shelter-dressing", site: ALCHEMIA, items: SHELTER_DRESSING },
  { name: "p1-dressing", site: ALCHEMIA, items: P1_DRESSING },
  { name: "w3-hall-dressing", site: W3_BOUNDS, items: W3_HALL_DRESSING },
  { name: "car-wash", site: rect(395, 421, -43, -24), items: CAR_WASH_DETAIL },
  { name: "koi-back", site: rect(290, 316, -122, -96), items: KOI_BACK_DETAIL },
  // From x 90: the market stall before bench 2 (ADR-0128 stage 4).
  { name: "plac-litewski", site: rect(90, 158, -62, -21), items: PLAC_LITEWSKI_DETAIL },
  { name: "pavilion-roof", site: ALCHEMIA, items: PAVILION_ROOF_DETAIL },
  { name: "brama", site: rect(452, 511, -99, -66), items: BRAMA_DETAIL },
  { name: "t1", site: ALCHEMIA, items: T1_DETAIL },
  { name: "t2", site: ALCHEMIA, items: T2_DETAIL },
  { name: "rynek", site: rect(552, 593, -86, -10), items: RYNEK_DETAIL },
  { name: "grodzka", site: rect(649, 756, 69, 152), items: GRODZKA_DETAIL },
  { name: "deptak", site: rect(305, 331, -96, -71), items: DEPTAK_DETAIL },
  { name: "w3-outside", site: W3_BOUNDS, items: W3_OUTSIDE_DETAIL },
  { name: "plac-zamkowy", site: PLAC_ZAMKOWY_AREA, items: PLAC_ZAMKOWY_DETAIL },
  { name: "dworzec", site: rect(743, 746, 375, 378), items: DWORZEC_DETAIL },
  { name: "po-farze", site: rect(687, 696, 46, 59), items: PO_FARZE_DETAIL },
  { name: "lubartowska", site: rect(524, 532, 342, 350), items: LUBARTOWSKA_DETAIL },
  // Four scenes that may come empty: no view then, as before (`length > 0`).
  { name: "katedralny", site: rect(582, 657, -228, -132), items: KATEDRALNY_DETAIL },
  { name: "targ-market", site: MARKETS, items: TARG_MARKET_DETAIL },
  { name: "hebi-bulbs", site: rect(524, 834, 346, 520), items: HEBI_BULB_DETAIL },
  { name: "dworzec-metro", site: rect(753, 755, 374, 377), items: DWORZEC_METRO_DETAIL },
];

/** A room's detail as a view of the scenery, in the chunk of its first piece; none for a room that came empty. */
const roomDetail = (items: readonly StreetPropItem[]): SceneryItem[] =>
  items.length > 0 ? [{ chunk: mapChunkOf(items[0]!.x, items[0]!.z), view: { kind: "street-props", items }, at: { x: 0, y: 0, z: 0 } }] : [];

/** The rooms' views by place: a chunk's made only for the rooms whose site meets it, the whole list in the rooms' order. */
export const ROOM_DETAIL_PARTS: SceneryParts = joinedScenery(ROOM_DETAILS.map((r) => sitedScenery(r.site, () => roomDetail(r.items))));

/**
 * The rooms' detail built by Blender after their cards (ADR-0098), one view a room in the order the rooms
 * came: the scenery's last views, so every id before them stays (a new room goes last). The scenes of the
 * locations' cards (ADR-0102) go the same way: Plac Litewski's wreck and its night.
 */
export const ROOM_DETAIL_SCENERY: readonly SceneryItem[] = lazyArray(() => ROOM_DETAIL_PARTS.all());
