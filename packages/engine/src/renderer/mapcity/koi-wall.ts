import { POND } from "../../npr/koi-pond";

/** Neon Koi's front on Krakowskie (w66330644, ADR-0143 P4): the wall whose first shop windows are its aquarium. */

/** The building's `look`, the hash of its OSM id (`lookOfId`); no two buildings of the city share one. */
const KOI_LOOK = 3862174978;

/** What it reads of a building's frame and of a wall (`facade-frame.ts` asks it, so it imports nothing from there). */
interface Framed {
  readonly b: { readonly look: number };
}
interface Faced {
  readonly nz: number;
  readonly length: number;
}

/** Is this the building with the aquarium? Where the windows show it (`?look=okna`), its shop fronts count on past the bar's door from the wall's start, or the water would begin anew behind the door. */
export const pondHouse = (f: Framed): boolean => f.b.look >>> 0 === KOI_LOOK;

/** Is this the wall with the aquarium? The building's long front, looking north over the deptak. */
export const pondWall = (f: Framed, w: Faced): boolean => pondHouse(f) && w.nz > 0.9 && w.length > 20;

/** How far along the wall the aquarium's panes reach (m) with shop fronts so `wide`, or null on a wall without one: no other venue's board hangs over them. */
export const pondReach = (f: Framed, w: Faced, wide: number): number | null => (pondWall(f, w) ? (POND.panes - 0.1) * wide : null);
