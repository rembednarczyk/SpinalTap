import type { VanStretch } from "../van-line";
import type { Pt } from "./road-chains";

/**
 * The delivery vans' lines as `pnpm osm:props` laid them (`van-lines.generated.ts`, G-2224), a slot beside the traffic's
 * net (`traffic-slot.ts`): laying them takes seconds, and every test that makes the net from the whole city would pay for
 * it again. Filled by the tests' setup and the tools (`tools/osm-import/src/tiles-install.ts`). The game reads its routes
 * off the tiles and lays no line, so it carries no table; `osm:props` writes the table and never reads it (G-745). No
 * runtime import: the tools' native node processes set it as well.
 */
export interface VanRow {
  /** The street's axis the lines were laid along. */
  readonly axis: readonly Pt[];
  /** The stretches of it a van drives (`vanLines`). */
  readonly ways: readonly VanStretch[];
}
/** By the id of the street's lane. */
export type VanTable = Readonly<Record<string, VanRow>>;

const SLOT = Symbol.for("seki.lublin-van-lines");
type Holder = { [SLOT]?: VanTable | undefined };

export const vanTable = (): VanTable | undefined => (globalThis as Holder)[SLOT];

/** Puts the lines in; none has every line laid when it is asked for. */
export const setVanTable = (table: VanTable | undefined): void => {
  (globalThis as Holder)[SLOT] = table;
};

/** The table's row of a lane, if it was laid along the axis the lane has now (a city of some tiles cuts its streets short). */
export const heldVanRow = (id: string, axis: readonly Pt[]): VanRow | undefined => {
  const row = vanTable()?.[id];
  return row && row.axis.length === axis.length && row.axis.every((p, i) => p[0] === axis[i]![0] && p[1] === axis[i]![1]) ? row : undefined;
};
