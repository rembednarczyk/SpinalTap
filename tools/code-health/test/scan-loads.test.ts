import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { expect, it } from "vitest";

const SCAN = fileURLToPath(new URL("../../glitch-scan/test/", import.meta.url));
const TILES = fileURLToPath(new URL("../../osm-import/src/tiles-install.ts", import.meta.url));

/**
 * The scan runs its makers in plain Node (`tools/glitch-scan/test/scan-make.ts`), where Babylon does not load: no module of
 * the engine they read may import `babylon.ts`, however far down. The scan itself runs only in CI, and too far from such an
 * import for the related tests to take it; this loads the makers alone.
 */
it("loads the modules of the scan's makers without Babylon", () => {
  const load = `await import(${JSON.stringify(pathToFileURL(TILES).href)}); const m = await import(${JSON.stringify(pathToFileURL(join(SCAN, "scan-makers.ts")).href)}); console.log(Object.keys(m.SCAN_MAKERS).length);`;
  const out = execFileSync(
    process.execPath,
    ["--experimental-transform-types", "--disable-warning=ExperimentalWarning", "--import", join(SCAN, "node-resolve.ts"), "--input-type=module", "-e", load],
    { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
  );
  expect(Number(out)).toBeGreaterThan(0);
});
