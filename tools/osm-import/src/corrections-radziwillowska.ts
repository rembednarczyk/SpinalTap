/**
 * Added areas round the clinic on Radziwiłłowska 13 and the Collegium on Radziwiłłowska 11 (T-245,
 * G-521), after `corrections-zn.ts`'s and laid the same way: OSM maps the buildings in the hospital's
 * and the university's grounds, a few lawns and the paths, and nothing between them.
 */
import type { AddedArea } from "./corrections.ts";
import { T243_AREAS } from "./corrections-ck.ts";
import { SETTS } from "./corrections-krakowskie.ts";
import { GRASS, ZN_AREAS, t245 } from "./corrections-zn.ts";

/**
 * The lawn north of the clinic on Radziwiłłowska 13 (orthophoto, PZGiK): from the strip w1011367940 to
 * the forecourt's edge, the paths w1011367932 and w1011367937 on their nodes.
 */
const CLINIC_LAWN: AddedArea = t245(
  "trawnik-klinika",
  GRASS,
  [
    { x: -90.91, z: 147.35 },
    { x: -90.51, z: 153.15 },
    { x: -78.75, z: 152.05 },
    { x: -78.04, z: 151.18 },
    { x: -77.35, z: 150.25 },
    { x: -76.34, z: 149.4 },
    { x: -75.35, z: 148.78 },
    { x: -74.1, z: 148.19 },
    { x: -72.73, z: 147.84 },
    { x: -71.64, z: 147.67 },
    { x: -70.39, z: 147.64 },
    { x: -69.14, z: 147.84 },
    { x: -67.68, z: 148.24 },
    { x: -66.3, z: 148.76 },
    { x: -65.04, z: 149.52 },
    { x: -63.76, z: 150.78 },
    { x: -59.84, z: 150.45 },
    { x: -60.41, z: 144.85 },
  ],
  "trawnik między północną ścianą kliniki przy Radziwiłłowskiej 13 a podjazdem na ortofoto PZGiK, w OSM goła ziemia",
  [
    ...Array<null>(2).fill(null),
    "w1011367932",
    "w1011367937",
    "w1011367937",
    "w1011367937",
    "w1011367937",
    "w1011367937",
    "w1011367937",
    "w1011367937",
    "w1011367937",
    "w1011367937",
    "w1011367937",
    "w1011367937",
    "w1011367937",
    "w1011367937",
    "w1011367932",
    null,
  ],
);

/**
 * The clinic's forecourt: the turning loop w1022724910 (`highway=service` with `area=yes`, asphalt,
 * which the import does not draw, G-555) on its nodes, and the paving in the curve of the path
 * w1011367937 east to the service way w1011367931's axis. Setts, as T-243's asphalt yards.
 */
const CLINIC_DRIVE: AddedArea = t245(
  "podjazd-klinika",
  SETTS,
  [
    { x: -78.75, z: 152.05 },
    { x: -78.04, z: 151.18 },
    { x: -77.35, z: 150.25 },
    { x: -76.34, z: 149.4 },
    { x: -75.35, z: 148.78 },
    { x: -74.1, z: 148.19 },
    { x: -72.73, z: 147.84 },
    { x: -71.64, z: 147.67 },
    { x: -70.39, z: 147.64 },
    { x: -69.14, z: 147.84 },
    { x: -67.68, z: 148.24 },
    { x: -66.3, z: 148.76 },
    { x: -65.04, z: 149.52 },
    { x: -63.76, z: 150.78 },
    { x: -59.84, z: 150.45 },
    { x: -47.83, z: 149.44 },
    { x: -47.74, z: 151.5 },
    { x: -63.95, z: 152.96 },
    { x: -63.78, z: 154.94 },
    { x: -64.37, z: 155.71 },
    { x: -64.96, z: 156.4 },
    { x: -65.6, z: 157.0 },
    { x: -66.23, z: 157.55 },
    { x: -67.0, z: 158.08 },
    { x: -67.77, z: 158.52 },
    { x: -68.66, z: 158.96 },
    { x: -69.63, z: 159.35 },
    { x: -70.71, z: 159.38 },
    { x: -72.13, z: 159.44 },
    { x: -72.95, z: 159.35 },
    { x: -73.8, z: 159.07 },
    { x: -74.57, z: 158.77 },
    { x: -75.35, z: 158.38 },
    { x: -76.1, z: 157.98 },
    { x: -76.93, z: 157.36 },
    { x: -77.56, z: 156.83 },
    { x: -78.21, z: 156.14 },
    { x: -78.37, z: 154.2 },
    { x: -78.49, z: 152.57 },
  ],
  "kostka (w rzeczywistości asfalt) podjazdu przed kliniką: pętla w1022724910 (highway=service, area=yes, import jej nie rysuje, G-555) i nawierzchnia w łuku ścieżki w1011367937 do osi drogi serwisowej w1011367931",
  [
    "w1011367937",
    "w1011367937",
    "w1011367937",
    "w1011367937",
    "w1011367937",
    "w1011367937",
    "w1011367937",
    "w1011367937",
    "w1011367937",
    "w1011367937",
    "w1011367937",
    "w1011367937",
    "w1011367937",
    "w1011367937",
    "w1011367937",
    "w1011367937",
    "w1011367937",
    "w1022724910",
    "w1022724910",
    "w1022724910",
    "w1022724910",
    "w1022724910",
    "w1022724910",
    "w1022724910",
    "w1022724910",
    "w1022724910",
    "w1022724910",
    "w1022724910",
    "w1022724910",
    "w1022724910",
    "w1022724910",
    "w1022724910",
    "w1022724910",
    "w1022724910",
    "w1022724910",
    "w1022724910",
    "w1022724910",
    "w1022724910",
    "w1022724910",
  ],
);

/**
 * 3 Maja's east sidewalk by the clinic, from w232674453's axis to the strip w1011367940, on their nodes.
 * Setts: a lawn here lay on the sidewalk's light paving, its bollards and lamps (orthophoto, PZGiK, 2% green,
 * G-667); the green is in the strips west of the sidewalk and along w1011367940.
 */
const SIDEWALK_3MAJA_CLINIC: AddedArea = t245(
  "kostka-3-maja-klinika",
  SETTS,
  [
    { x: -93.32, z: 130.96 },
    { x: -91.75, z: 155.21 },
    { x: -94.08, z: 155.21 },
    { x: -94.5, z: 150.07 },
    { x: -94.6, z: 142.98 },
    { x: -95.13, z: 132.68 },
  ],
  "kostka chodnika 3 Maja od osi w232674453 do pasa trawy w1011367940 (wcześniej trawnik, G-667), w OSM goła ziemia",
  [
    "w1011367940",
    "w1011367940",
    null,
    "w232674453",
    "w232674453",
    "w232674453",
  ],
);

/**
 * North of the Collegium on Radziwiłłowska 11: the yard between its wall and the lawns w1011367930 and
 * w1011367929 (on their nodes), round the bed `COLLEGIUM_NORTH_BED`, and the path between w1011367929
 * and the annex, to the car park w681172446.
 */
const COLLEGIUM_NORTH: AddedArea = t245(
  "kolegium-polnoc",
  SETTS,
  [
    { x: -28.48, z: 149.51 },
    { x: -26.42, z: 150.21 },
    { x: -24.88, z: 151.37 },
    { x: -22.48, z: 152.21 },
    { x: -21.38, z: 150.54 },
    { x: -13.39, z: 149.92 },
    { x: -11.97, z: 151.15 },
    { x: -11.11, z: 166.02 },
    { x: -9.88, z: 165.99 },
    { x: -8.88, z: 159.05 },
    { x: -4.68, z: 158.65 },
    { x: -5.22, z: 142.96 },
    { x: -13.0, z: 143.61 },
    { x: -13.0, z: 147.8 },
    { x: -21.0, z: 147.8 },
    { x: -21.0, z: 144.28 },
    { x: -27.93, z: 144.86 },
  ],
  "kostka dziedzińca na północ od Collegium przy Radziwiłłowskiej 11 i ścieżki między trawnikiem w1011367929 a skrzydłem, w OSM goła ziemia",
  [
    "w1011367930",
    "w1011367930",
    "w1011367930",
    "w1011367929",
    "w1011367929",
    "w1011367929",
    "w1011367929",
    "w1011367929",
    "w681172446",
    ...Array<null>(8).fill(null),
  ],
);

/**
 * The bed against the Collegium's north wall (orthophoto, PZGiK), in the shadow of the building: a lawn.
 */
const COLLEGIUM_NORTH_BED: AddedArea = t245(
  "rabata-kolegium-polnoc",
  GRASS,
  [
    { x: -21.0, z: 144.28 },
    { x: -21.0, z: 147.8 },
    { x: -13.0, z: 147.8 },
    { x: -13.0, z: 143.61 },
  ],
  "rabata przy północnej ścianie Collegium na ortofoto PZGiK, w OSM goła ziemia",
);

/**
 * The Collegium's east yard between its wing, its annex, the church (Niecała 4) and Niecała 4, with the
 * service way w1283047066, up to the chunk's east edge: krakowskie-1-1 beyond keeps its ground.
 */
const COLLEGIUM_EAST: AddedArea = t245(
  "kolegium-wschod",
  SETTS,
  [
    { x: 20.0, z: 139.19 },
    { x: 5.86, z: 140.13 },
    { x: 7.46, z: 161.58 },
    { x: 11.07, z: 159.77 },
    { x: 9.5, z: 152.87 },
    { x: 16.62, z: 151.19 },
    { x: 20.0, z: 150.29 },
  ],
  "utwardzone podwórze między skrzydłami Collegium, kościołem i domem przy Niecałej 4, w OSM goła ziemia",
);

/**
 * The Collegium's south and west: the ramp and the paving along its walls to the sidewalk w232674453's
 * axis, round the beds w1011367948 (on its nodes) and `COLLEGIUM_SOUTH_BED`, and up the west wall to the
 * lawn w1011367930, up to the chunk's east edge.
 */
const COLLEGIUM_SOUTH: AddedArea = t245(
  "kolegium-poludnie",
  SETTS,
  [
    { x: -31.9, z: 136.0 },
    { x: -30.09, z: 143.16 },
    { x: -28.04, z: 143.2 },
    { x: -28.87, z: 130.56 },
    { x: -18.84, z: 129.74 },
    { x: -18.64, z: 131.33 },
    { x: 19.2, z: 128.67 },
    { x: 19.2, z: 127.36 },
    { x: 20.0, z: 127.28 },
    { x: 20.0, z: 126.0 },
    { x: 13.0, z: 126.0 },
    { x: 13.0, z: 123.0 },
    { x: 20.0, z: 123.0 },
    { x: 20.0, z: 121.19 },
    { x: 6.58, z: 122.03 },
    { x: 6.66, z: 124.31 },
    { x: 4.29, z: 125.32 },
    { x: -4.11, z: 126.04 },
    { x: -6.7, z: 125.17 },
    { x: -6.76, z: 122.39 },
    { x: -12.26, z: 122.59 },
    { x: -32.63, z: 123.54 },
    { x: -34.5, z: 123.63 },
    { x: -34.5, z: 136.72 },
  ],
  "kostka i rampa wzdłuż południowej i zachodniej ściany Collegium do osi chodnika w232674453, w OSM goła ziemia",
  [
    "w1011367930",
    "w1011367930",
    ...Array<null>(13).fill(null),
    "w1011367948",
    "w1011367948",
    "w1011367948",
    "w1011367948",
    null,
    "w232674453",
    "w232674453",
    ...Array<null>(2).fill(null),
  ],
);

/**
 * The shrub bed east of the steps south of the Collegium (orthophoto, PZGiK), which OSM lacks.
 */
const COLLEGIUM_SOUTH_BED: AddedArea = t245(
  "rabata-kolegium-poludnie",
  GRASS,
  [
    { x: 13.0, z: 123.0 },
    { x: 20.0, z: 123.0 },
    { x: 20.0, z: 126.0 },
    { x: 13.0, z: 126.0 },
  ],
  "rabata z krzewami na wschód od schodów przed Collegium na ortofoto PZGiK, w OSM goła ziemia",
);

/**
 * Radziwiłłowska from the north (krakowskie-1-1, x 49-104, z 107-150): the sidewalks along the ways
 * w1054482078 and w891744146 and the lawn behind them as the map drew them before the extracts of
 * 17.12. OSM now tags the ways `footway=sidewalk` and maps `landuse=commercial` w1590773148 over the
 * block, so the import lays no paving there and the ground went bare (ADR-0114 E5, G-1326); the rings
 * are the ones the map had on main, the ways' line unchanged.
 */
const t396 = (
  name: string,
  tags: AddedArea["tags"],
  flat: readonly number[],
  reason: string,
): AddedArea => {
  const ring = Array.from({ length: flat.length / 2 }, (_, i) => ({
    x: flat[2 * i]!,
    z: flat[2 * i + 1]!,
  }));
  return {
    id: `T-396/${name}`,
    tags,
    ring,
    nodesOf: ring.map(() => null),
    reason,
    ref: "T-396",
  };
};
const FOOTWAY = {
  "area:highway": "footway",
  surface: "paving_stones",
} as const;
const SIDEWALK_RADZIWILLOWSKA_N = t396(
  "chodnik-radziwillowska-polnoc",
  FOOTWAY,
  [
    100.6, 110.3, 101.03, 112.99, 101, 113, 100.2, 113.1, 100.1, 113.2, 82.9,
    115.8, 82.9, 115.9, 82.8, 115.9, 81.5, 117, 81.5, 117.1, 79, 117.4, 75.7,
    117.9, 75.5, 117.9, 74, 118.1, 73.8, 118, 73.5, 117.1, 61.6, 118.2, 60.1,
    119.7, 59.9, 119.8, 58.4, 119.9, 53.4, 120.4, 53.5, 120.5, 53.3, 120.7,
    50.2, 120.9, 48.9, 115.1, 48.9, 114.8, 58, 114, 70.3, 112.6, 70.4, 112.5,
    80.9, 111.1, 81.1, 111.1, 98.3, 107.4, 99.4, 107.18,
  ],
  "chodnik w1054482078 i w891744146 po północnej stronie Radziwiłłowskiej, jak rysowała go mapa przed wyciągami z 17.12 (footway=sidewalk)",
);
const SIDEWALK_RADZIWILLOWSKA_NE = t396(
  "chodnik-radziwillowska-wschod",
  FOOTWAY,
  [
    100.2, 113.3, 100.3, 113.3, 100.4, 113.4, 100.5, 113.4, 100.9, 113.7, 101,
    113.9, 101.18, 113.9, 102.5, 122.1, 103.7, 131.7, 102.3, 136.8, 101.83,
    137.3, 101.7, 137.3, 99.7, 122.8, 98.9, 116, 98.9, 113.5, 99, 113.4, 100.2,
    113.2,
  ],
  "chodnik w891744146 na wschodnim krańcu, jak rysowała go mapa przed wyciągami z 17.12 (footway=sidewalk)",
);
const LAWN_RADZIWILLOWSKA_N = t396(
  "trawnik-radziwillowska-polnoc",
  GRASS,
  [
    75.6, 118.1, 75.8, 118.1, 76.2, 118.4, 76.3, 118.6, 76.5, 118.6, 77.99,
    129.06, 80.43, 146.77, 80.4, 146.8, 73.23, 148.06, 59.86, 150.36, 59.8,
    150.3, 59.8, 150.2, 59.7, 150.2, 59.3, 149.9, 59.1, 149.7, 58.95, 149.7,
    54.23, 128.59, 52.7, 121.7, 52.7, 121.6, 52.8, 121.6, 52.8, 121.5, 52.9,
    121.3, 52.9, 121.2, 53.2, 120.9, 53.2, 120.71, 53.3, 120.7, 53.4, 120.6,
    53.5, 120.6, 53.5, 120.4, 58.6, 119.9, 60, 119.8, 59.7, 120.2, 58.2, 123.2,
    63, 145.7, 63, 145.8, 78.2, 143.2, 74.3, 119.1, 73.9, 118.2, 74, 118.1,
    75.6, 117.9,
  ],
  "trawnik za chodnikiem po północnej stronie Radziwiłłowskiej, jak rysowała go mapa przed wyciągami z 17.12 (pod landuse=commercial w1590773148)",
);

/**
 * The yard of the oncological surgery clinic (SPSK1, w523488898) south and east of its walls, at the seam of
 * `krakowskie-0-1` and Niecała (G-1430): the disabled bay w1011367925 (`amenity=parking_space`, which the import does
 * not draw), the strip from the car park w1283047033 to the clinic's south wall and the strip by its east wall north to
 * the driveway w681172447. From the service way w1011367931's axis to 0.5 m inside the walls and east to the driveway
 * w232674468's axis, round the car park on its nodes; the ways' bands are drawn over it. The orthophoto (PZGiK) shows
 * paving there, a patch of green in the bay.
 */
const CLINIC_SPSK1_YARD: AddedArea = t245(
  "podworze-klinika-spsk1",
  SETTS,
  [
    { x: -61.0, z: 162.0 },
    { x: -46.95, z: 160.65 },
    { x: -45.8, z: 173.45 },
    { x: -39.47, z: 173.4 },
    { x: -41.59, z: 150.95 },
    { x: -47.74, z: 151.5 },
    { x: -61.6, z: 152.75 },
    { x: -61.46, z: 155.0 },
    { x: -54.2, z: 154.32 },
    { x: -53.71, z: 159.51 },
    { x: -60.98, z: 160.19 },
  ],
  "kostka podwórza kliniki chirurgii onkologicznej SPSK1 (w523488898) na szwie krakowskie-0-1 z Niecałą (G-1430): miejsce dla niepełnosprawnych w1011367925 (import go nie rysuje), pas od parkingu w1283047033 do południowej ściany i pas przy wschodniej ścianie do podjazdu w681172447; na ortofoto PZGiK kostka, w OSM bez obszaru",
  [null, null, null, "w232674468", "w232674468", "w1011367931", null, "w1283047033", "w1283047033", "w1283047033", "w1283047033"],
);

/** T-245's added areas in draw order: `corrections-zn.ts`'s, then this file's. */
export const T245_AREAS: readonly AddedArea[] = [
  ...ZN_AREAS,
  CLINIC_LAWN,
  CLINIC_DRIVE,
  SIDEWALK_3MAJA_CLINIC,
  COLLEGIUM_NORTH,
  COLLEGIUM_NORTH_BED,
  COLLEGIUM_EAST,
  COLLEGIUM_SOUTH,
  COLLEGIUM_SOUTH_BED,
  CLINIC_SPSK1_YARD,
];

/** Krakowskie Przedmieście's added areas in draw order, the tail of `ADDED_AREAS`: T-243's, T-245's, then T-396's. */
export const KRAKOWSKIE_ADDED_AREAS: readonly AddedArea[] = [
  ...T243_AREAS,
  ...T245_AREAS,
  LAWN_RADZIWILLOWSKA_N,
  SIDEWALK_RADZIWILLOWSKA_N,
  SIDEWALK_RADZIWILLOWSKA_NE,
];
