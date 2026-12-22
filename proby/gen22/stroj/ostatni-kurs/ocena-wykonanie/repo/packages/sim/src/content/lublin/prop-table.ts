import { lublinTables } from "./tile-slot";
import type { LublinPropTable } from "./types";

/**
 * Street furniture per chunk id (ADR-0047), the map tiles' `props` layer (ADR-0114 E1a) written by
 * `pnpm osm:props`. A module of its own: the generator answers it with the run's own table in its
 * module runner (`tools/osm-import/src/props-build.ts`, `tableAs`).
 */
export const LUBLIN_PROP_TABLE: LublinPropTable = lublinTables().props;
