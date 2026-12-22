/** Prints `WATCHED`, an entry a line, for `.github/workflows/map-refresh.yml` (git takes each as a pathspec). */
import { WATCHED } from "./config.ts";

console.log(WATCHED.join("\n"));
