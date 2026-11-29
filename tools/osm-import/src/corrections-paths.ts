import type { TagCorrection } from "./corrections.ts";

/**
 * The paths under the castle hill closed for works since 11.05.2026 (changeset 182499298, "teren
 * ogrodzony, dłuższy remont"): `highway=construction` with no `construction=*` laid no band. In
 * 2077 the works are long done: back to the `highway=path` of their previous versions (G-085, T-050).
 */
export const PATHS_UNDER_WORKS: readonly TagCorrection[] = [
  { id: "w65351909", tags: { highway: "path", lit: "yes" }, reason: "ścieżka pod wzgórzem zamkowym w remoncie od 05.2026: highway=path z poprzedniej wersji OSM (oświetlona)", ref: "T-050" },
  { id: "w56965507", tags: { highway: "path" }, reason: "ścieżka pod wzgórzem zamkowym w remoncie od 05.2026: highway=path z poprzedniej wersji OSM", ref: "T-050" },
  { id: "w65351903", tags: { highway: "path" }, reason: "ścieżka pod wzgórzem zamkowym w remoncie od 05.2026: highway=path z poprzedniej wersji OSM", ref: "T-050" },
];
