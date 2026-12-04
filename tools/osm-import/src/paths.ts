import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Repository root, with a trailing slash: the importer lives in `tools/osm-import/src`. From the
 * path, not `new URL(…, import.meta.url)`: a jsdom test's global `URL` is jsdom's, which node's
 * `fileURLToPath` refuses (the tests' setup reads the map tiles through here, ADR-0114 E1a).
 */
export const REPO = join(dirname(fileURLToPath(import.meta.url)), "../../..", "/");
