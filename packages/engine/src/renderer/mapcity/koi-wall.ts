import { POND } from "../../npr/koi-pond";
import type { FacadeFrame, Wall } from "./facade-frame";

/** Neon Koi's front on Krakowskie (w66330644, ADR-0143 P4): the wall whose first shop windows are its aquarium. */

/** The building's `look`, the hash of its OSM id (`lookOfId`); no two buildings of the city share one. */
const KOI_LOOK = 3862174978;

/** Is this the wall with the aquarium? The building's long front, looking north over the deptak. */
export const pondWall = (f: Pick<FacadeFrame, "b">, w: Pick<Wall, "nz" | "length">): boolean => f.b.look >>> 0 === KOI_LOOK && w.nz > 0.9 && w.length > 20;

/** How far along the wall the aquarium's panes reach (m) with shop fronts so \`wide\`, or null on a wall without one: no other venue's board hangs over them. */
export const pondReach = (f: Pick<FacadeFrame, "b">, w: Pick<Wall, "nz" | "length">, wide: number): number | null => (pondWall(f, w) ? (POND.panes - 0.1) * wide : null);
