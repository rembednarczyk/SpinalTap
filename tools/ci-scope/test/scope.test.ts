import { describe, expect, it } from "vitest";
import { fullScope, isFull, pushScope, scope } from "../src/scope.ts";

/** What a pull request runs (ADR-0046): changed files in, scope out; the test files are a fixed list. */

const TESTS = [
  "packages/app/test/model-manifest.test.ts",
  "packages/engine/test/city-kit.test.ts",
  "packages/sim/test/determinism.test.ts",
  "tools/code-health/test/god-objects.test.ts",
  "tools/glitch-scan/test/glitch-scan.test.ts",
  "tools/glitch-scan/test/cut-on-road.test.ts",
  "tools/i18n-scan/test/i18n-scan.test.ts",
  "tools/osm-import/test/table-inputs.test.ts",
  "tools/mesh-tools/test/python-selftests.test.ts",
];
const PY = "tools/mesh-tools/test/python-selftests.test.ts";
const SCANS = ["tools/code-health/test/god-objects.test.ts", "tools/i18n-scan/test/i18n-scan.test.ts"];

describe("CI scope of a pull request (ADR-0046)", () => {
  it("a change of the renderer runs its related unit tests and e2e, not the map tables", () => {
    const s = scope(["packages/engine/src/renderer/arm-mesh.ts"], TESTS);
    expect(s).toMatchObject({ code: true, tables: false, e2e: true, unit: "related" });
    expect(s.unitFiles).toEqual(["packages/engine/src/renderer/arm-mesh.ts", ...SCANS]);
  });

  it("a change of the simulation runs its related unit tests, no e2e", () => {
    const s = scope(["packages/sim/src/systems/body-system.ts", "packages/sim/test/body-system.test.ts"], TESTS);
    expect(s).toMatchObject({ code: true, tables: false, e2e: false, unit: "related" });
    expect(s.unitFiles).toEqual(["packages/sim/src/systems/body-system.ts", "packages/sim/test/body-system.test.ts", ...SCANS]);
  });

  it("a change of code runs the System maps' citation test, which reads the cited files past the import graph (ADR-0121 (d))", () => {
    const map = "tools/mapa/test/mapa.test.ts";
    expect(scope(["packages/sim/src/world/vehicle/contact.ts"], [...TESTS, map]).unitFiles).toContain(map);
    expect(scope(["docs/mapa/auta/push-out.md"], [...TESTS, map]).unit).toBe("none");
  });

  it("a kerb rule of the OSM import without new tables runs the tables' job and its unit tests, no e2e", () => {
    const s = scope(["tools/osm-import/src/kerbside.ts"], TESTS);
    expect(s).toMatchObject({ code: true, tables: true, e2e: false, unit: "related" });
    expect(s.unitFiles).toEqual([...SCANS, "tools/osm-import/src/kerbside.ts"].sort());
  });

  it("a kerb rule with the building sites' table it generates runs e2e too", () => {
    const s = scope(["tools/osm-import/src/kerbside.ts", "packages/sim/src/content/lublin/construction.generated.ts"], TESTS);
    expect(s).toMatchObject({ code: true, tables: true, e2e: true, unit: "related" });
    expect(s.unitFiles).toContain("packages/sim/src/content/lublin/construction.generated.ts");
    expect(s.reasons.join("\n")).toContain("e2e: packages/sim/src/content/lublin/construction.generated.ts");
  });

  it("a map tile runs the tables' job, every unit test (the city's tests read the tiles past the import graph) and e2e (ADR-0114 E1a)", () => {
    for (const f of ["packages/app/public/map/2_1.chunks.json", "packages/app/public/map/2_1.props.json", "packages/app/public/map/index.json"]) {
      expect(scope(["tools/osm-import/src/kerbside.ts", f], TESTS), f).toMatchObject({ code: true, tables: true, e2e: true, unit: "full" });
      expect(scope([f], TESTS), f).toMatchObject({ tables: true, e2e: true, unit: "full" });
    }
  });

  it("a hand-written file of the map's content runs the tables' job, its unit tests and e2e (G-1491)", () => {
    expect(scope(["packages/sim/src/content/lublin/roads.ts"], TESTS)).toMatchObject({ tables: true, e2e: true, unit: "related" });
  });

  it("a change of the simulation's content alone (scenes, props, stalls) runs e2e: the browser draws it (G-1491)", () => {
    // #1827: the drawn litter's height in three scenes; #1821: the stall on Plac Litewski.
    const litter = ["packages/sim/src/content/brama-detail.ts", "packages/sim/src/content/car-wash-detail.ts", "packages/sim/test/scene-litter-paving.test.ts", "changelog.d/x.md"];
    const stall = ["packages/sim/src/content/plac-litewski-detail.ts", "packages/sim/src/content/world-map.ts", "docs/topografia.md"];
    for (const files of [litter, stall]) {
      const s = scope(files, TESTS);
      expect(s, files[0]).toMatchObject({ code: true, tables: false, e2e: true, unit: "related" });
      expect(s.reasons.join("\n"), files[0]).toContain(`e2e: ${files[0]}`);
    }
    expect(scope(["packages/sim/src/systems/body-system.ts", "packages/sim/test/brama-scene.test.ts"], TESTS).e2e).toBe(false);
  });

  it("a change of a workflow, a package.json, the lockfile or a tsconfig runs everything", () => {
    for (const f of [".github/workflows/ci.yml", "package.json", "packages/sim/package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml", "tsconfig.base.json", "packages/ui/tsconfig.json"]) {
      const s = scope(["packages/sim/src/systems/body-system.ts", f], TESTS);
      expect(s, f).toMatchObject({ code: true, e2e: true, unit: "full", unitFiles: [] });
      expect(s.reasons[0], f).toContain(f);
    }
    expect(scope([".github/workflows/ci.yml"], TESTS).tables).toBe(false);
  });

  it("the test runner's settings, the CI's own tools and data/ run every unit test, e2e only when drawn", () => {
    expect(scope(["vitest.config.ts"], TESTS)).toMatchObject({ unit: "full", e2e: false, tables: false });
    expect(scope(["tools/test-time/src/reporter.ts"], TESTS)).toMatchObject({ unit: "full", e2e: false });
    expect(scope(["tools/ci-scope/src/scope.ts"], TESTS)).toMatchObject({ unit: "full", e2e: false });
    expect(scope(["data/osm/lublin.json"], TESTS)).toMatchObject({ unit: "full", e2e: false, tables: true });
    expect(scope(["data/osm/lublin.json", "packages/ui/src/hud.tsx"], TESTS)).toMatchObject({ unit: "full", e2e: true });
  });

  it("a change of docs alone runs nothing", () => {
    expect(scope(["docs/adr/0046-strategia-testow-e2e.md", "changelog.d/x.md", "packages/ui/src/icons/README.md"], TESTS)).toMatchObject({ code: false, tables: false, e2e: false, unit: "none" });
  });

  it("an e2e spec or the Playwright settings run e2e and the checks, no unit test", () => {
    const s = scope(["e2e/smoke.spec.ts", "playwright.config.ts", "packages/sim/src/systems/notes.md"], TESTS);
    expect(s).toMatchObject({ code: true, tables: false, e2e: true, unit: "none", unitFiles: [] });
  });

  it("a file tests read from disk runs the tests of its package; a model runs the app's and the engine's", () => {
    expect(scope(["tools/glitch-scan/test/baseline/cut-on-road.txt"], TESTS).unitFiles).toEqual([...SCANS, "tools/glitch-scan/test/cut-on-road.test.ts", "tools/glitch-scan/test/glitch-scan.test.ts"].sort());
    const model = scope(["packages/app/public/city/city-kit.glb"], TESTS);
    expect(model).toMatchObject({ e2e: true, unit: "related" });
    expect(model.unitFiles).toEqual(["packages/app/test/model-manifest.test.ts", "packages/engine/test/city-kit.test.ts", ...SCANS, PY].sort());
    expect(scope(["tools/assets/sources.json"], TESTS)).toMatchObject({ e2e: true, unitFiles: ["packages/app/test/model-manifest.test.ts", "packages/engine/test/city-kit.test.ts", ...SCANS] });
    expect(scope(["tools/city_kit.py"], TESTS)).toMatchObject({ e2e: false, unitFiles: ["packages/app/test/model-manifest.test.ts", "packages/engine/test/city-kit.test.ts", PY] });
  });

  it("a bake's Python tool, a garment's script or meshoptimizer's wrapper runs the tools' self-tests (G-1832)", () => {
    expect(scope(["tools/city_vehicle_glass.py"], TESTS).unitFiles).toContain(PY);
    expect(scope(["tools/garments/garment_extract.py"], TESTS).unitFiles).toContain(PY);
    expect(scope(["tools/mesh-tools/src/simplify.ts"], TESTS).unitFiles).toContain(PY);
    expect(scope(["packages/app/public/audio/shot.ogg"], TESTS).unitFiles).not.toContain(PY);
  });

  it("the models' Python runs for its own files, the clips, the models and the workflow, and for nothing else (G-2397)", () => {
    const own = ["tools/blender/characters/seki/wardrobe.py", "tools/blender/test/wardrobe.test.ts", "tools/blender/python-requirements.txt", "tools/animations/src/clips.ts", "packages/app/public/models/seki.vrm", ".github/workflows/ci.yml"];
    for (const f of own) {
      expect(scope([f], TESTS), f).toMatchObject({ code: true, models: true });
      expect(pushScope([f]), f).toMatchObject({ unit: "full", models: true });
    }
    for (const f of ["package.json", "Dockerfile", "vitest.config.ts", "e2e/smoke.spec.ts", "packages/engine/src/renderer/arm-mesh.ts", "packages/app/public/city/city-kit.glb", "tools/city_kit.py", ".github/workflows/zdjecia.yml"]) {
      expect(scope([f], TESTS), f).toMatchObject({ code: true, models: false });
      expect(pushScope([f]), f).toMatchObject({ unit: "full", models: false });
    }
    for (const f of ["tools/blender/README.md", "packages/app/public/models/LICENCJE.md"]) {
      expect(scope([f], TESTS), f).toMatchObject({ code: false, models: false });
      expect(scope([f, "packages/engine/src/renderer/arm-mesh.ts"], TESTS), f).toMatchObject({ code: true, models: false });
      expect(pushScope([f]), f).toMatchObject({ code: false, models: false });
      expect(pushScope([f, "packages/engine/src/renderer/arm-mesh.ts"]), f).toMatchObject({ code: true, models: false });
    }
  });

  it("a file of no known area runs everything", () => {
    expect(scope(["Dockerfile"], TESTS)).toMatchObject({ code: true, e2e: true, unit: "full" });
  });

  it("main, the nightly run and a run by hand run everything; a push of docs alone runs nothing", () => {
    expect(fullScope("nightly")).toEqual({ code: true, tables: true, models: true, e2e: true, unit: "full", unitFiles: [], reasons: ["nightly"] });
    expect(pushScope(["packages/sim/src/systems/body-system.ts", "docs/backlog.md"])).toMatchObject({ code: true, tables: true, e2e: true, unit: "full" });
    expect(pushScope(["docs/backlog.md"])).toMatchObject({ code: false, e2e: false, unit: "none" });
    // The JSON in docs/ is data the tests and the generators read: it runs them.
    expect(pushScope(["docs/mapa-pokrycie.json"])).toMatchObject({ code: true, unit: "full" });
  });

  it("only a pull request's run with every unit test and every e2e group stands for main's", () => {
    expect(isFull(scope([".github/workflows/ci.yml"], TESTS))).toBe(true);
    expect(isFull(scope(["vitest.config.ts"], TESTS))).toBe(false); // every unit test, no e2e
    expect(isFull(scope(["packages/engine/src/renderer/arm-mesh.ts"], TESTS))).toBe(false); // e2e, related unit tests
    expect(isFull(pushScope(["packages/sim/src/systems/body-system.ts"]))).toBe(true);
  });
});
