/**
 * Installs Lublin's map tiles from the disk (ADR-0114 E1a) before the city's modules load: the
 * tests' `setupFiles`, and first import of a tool or a process of its own that loads the
 * simulation's city (`scan-make.ts`, `props-build.ts`). Native node, no `@seki/*` import. Once a
 * process: a tool's own city (`setLublinTables`) stays.
 */
import { hasLublinTables, setLublinTables } from "../../../packages/sim/src/content/lublin/tile-slot.ts";
import { readCity } from "./tile-files.ts";

if (!hasLublinTables()) setLublinTables(readCity());
