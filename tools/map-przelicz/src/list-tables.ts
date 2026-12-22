/** Prints `BAKED_TABLES`, an entry a line, for `tools/merge-main.sh` (git takes each as a pathspec). */
import { BAKED_TABLES } from "./tables.ts";

console.log(BAKED_TABLES.join("\n"));
