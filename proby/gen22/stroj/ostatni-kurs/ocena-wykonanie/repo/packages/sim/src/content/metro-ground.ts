import { type EntranceGround, METRO_ENTRANCE_SITES, type MetroEntranceSite, metroGroundKey } from "./metro";
import { roundPoints } from "./metro-nav";
import { pavilionGround } from "./metro-pavilion";
import { platformGround } from "./metro-platform";
import { groundY } from "./lublin/terrain";

/**
 * The terrain under the metro's entrances read off the map (ADR-0115 B3c6a): what `pnpm map:bake` writes into
 * `metro-ground.generated.ts` and the bake's test compares with the table. Not read in the game, which builds the
 * entrances from the table (`metroGround`), so this module is the only one that reads the terrain for them.
 */

/** The terrain under an entrance, as the bake writes it. */
export const entranceGroundOf = (e: MetroEntranceSite): EntranceGround => ({
  ...pavilionGround(e.spot),
  round: roundPoints(e.spot).map((c) => groundY(c.x, c.z)),
  ...(e.platform ? { over: platformGround(e.spot).over } : {}),
});

/** Every entrance's terrain by its key, in the stations' order: the bake's table. */
export const metroGroundOfMap = (): Readonly<Record<string, EntranceGround>> => Object.fromEntries(METRO_ENTRANCE_SITES.map((e) => [metroGroundKey(e), entranceGroundOf(e)]));
