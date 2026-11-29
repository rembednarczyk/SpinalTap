import type { TagCorrection } from "./corrections.ts";

/**
 * The Castle's gate (G-078, T-040): its passage w652347355 is a `highway=path` with no width or
 * height in OSM, so it was a footpath's 2.4 × 3.4 m under a neo-Gothic carriage gate. The curator's
 * measurement (1.11, a Commons photograph from the Zamkowa viaduct, scaled by the people in it,
 * ±0.7 m): the portal about 3.8 m wide and 5.8 m high.
 */
export const CASTLE_GATE: readonly TagCorrection[] = [
  { id: "w652347355", tags: { width: "3.8", maxheight: "5.8" }, reason: "brama wjazdowa Zamku: portal ok. 3,8 × 5,8 m ze zdjęcia z wiaduktu Zamkowej (skala z osób, ±0,7 m) wobec domyślnych 2,4 × 3,4 m ścieżki", ref: "T-040" },
];
