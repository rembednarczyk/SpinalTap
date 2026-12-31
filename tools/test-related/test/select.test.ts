import { execFileSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { OWN_DEFAULTS, SELECT_DEFAULTS, selectRelated } from "../src/select.ts";
import { root, withCheckout } from "./checkout.ts";

describe("the tests near a change in this checkout (test:related)", () => {
  // Decision of the user 31.12: an author runs the change's own tests, CI the rest.
  it("--own takes the changed tests and the quick ones that import or read a changed file themselves, no golden one past a hub", () => {
    const files: Record<string, string> = {
      "packages/p/src/a.ts": "",
      "packages/p/src/b.ts": `import "./a";`,
      "packages/p/data/a.json": "{}",
      "packages/p/test/a.test.ts": `import "../src/a";`,
      "packages/p/test/a-long.test.ts": `import "../src/a";`,
      "packages/p/test/b.test.ts": `import "../src/b";`,
      "packages/p/test/b-golden.test.ts": `import "../src/b";\nexpect(h).toBe("9fb8c152");`,
      "packages/p/test/reads.test.ts": `readFileSync(new URL("../data/a.json", import.meta.url));`,
      "packages/p/test/changed.test.ts": "",
      "tools/test-time/data/file-times.json": JSON.stringify({ files: { "packages/p/test/a.test.ts": 40_000, "packages/p/test/a-long.test.ts": 50_000, "packages/p/test/reads.test.ts": 1000, "packages/p/test/changed.test.ts": 90_000 } }),
    };
    withCheckout(files, (dir) => {
      const own = (...changed: string[]): readonly string[] => selectRelated(dir, changed, OWN_DEFAULTS).chosen;
      expect(own("packages/p/src/a.ts")).toEqual(["packages/p/test/a.test.ts"]);
      // A changed test runs however long it takes, and takes nothing from the 60 s of the others.
      expect(own("packages/p/src/a.ts", "packages/p/data/a.json", "packages/p/test/changed.test.ts")).toEqual(["packages/p/test/changed.test.ts", "packages/p/test/a.test.ts", "packages/p/test/reads.test.ts"]);
      expect(own("docs/x.md")).toEqual([]);
    });
    expect(selectRelated(root, ["packages/sim/src/systems/combat-system.ts"], OWN_DEFAULTS).chosen).not.toContain("packages/sim/test/determinism.test.ts");
  });

  // G-1532: the golden tests import the simulation through its index, a hub the walk stops at, so a
  // change to a system left them to CI (ADR-0116 6c2 changed both files without the Tessen's chase).
  it("runs the simulation's golden tests for a change to any of its systems", () => {
    for (const file of ["packages/sim/src/systems/combat-system.ts", "packages/sim/src/systems/index.ts"]) {
      const { chosen } = selectRelated(root, [file]);
      expect(chosen, file).toEqual(expect.arrayContaining(["packages/sim/test/determinism.test.ts", "packages/sim/test/reinforcement-sidestep.test.ts"]));
    }
  });

  // G-1533: the core's index has over a thousand tests near it, all of rank 1 or more like the golden
  // ones, so the limit cut the golden ones off by their names.
  it("runs every golden test it reaches past the limit, which caps only the rest", () => {
    const files: Record<string, string> = { "packages/p/src/index.ts": "", "packages/p/test/zz-golden.test.ts": `import "../src";\nexpect(h).toBe("9fb8c152");` };
    for (const n of [1, 2, 3, 4]) files[`packages/p/test/a${n}.test.ts`] = `import "../src";`;
    withCheckout(files, (dir) => {
      const { tests, chosen } = selectRelated(dir, ["packages/p/src/index.ts"], { depth: 3, hub: 20, max: 2 });
      expect(tests).toHaveLength(5);
      expect(chosen).toEqual(["packages/p/test/a1.test.ts", "packages/p/test/a2.test.ts", "packages/p/test/zz-golden.test.ts"]);
    });
    const { chosen } = selectRelated(root, ["packages/core/src/index.ts"]);
    expect(chosen).toEqual(expect.arrayContaining(["packages/sim/test/determinism.test.ts", "packages/sim/test/reinforcement-sidestep.test.ts"]));
    expect(chosen.length).toBeGreaterThan(40);
  });

  // G-1556: an asset imports nothing and nothing imports it, so a change to vehicle-props.glb alone
  // ran no test, and car-seat-model.test.ts, which reads it from the disk, failed only in CI.
  it("runs the tests that read a changed asset from the disk, by its name in their text", () => {
    const { code, chosen } = selectRelated(root, ["packages/app/public/city/vehicle-props.glb"]);
    expect(code).toEqual([]);
    expect(chosen).toEqual(expect.arrayContaining(["packages/engine/test/car-seat-model.test.ts", "packages/engine/test/vehicle-props.test.ts", "packages/engine/test/vehicle-wheels.test.ts"]));
    const files: Record<string, string> = {
      "packages/a/public/city/car.glb": "",
      "packages/a/src/models.ts": `export const url = "city/car.glb";`,
      "packages/a/test/models.test.ts": `import "../src/models";`,
      "packages/a/test/reads.test.ts": `const bytes = file("car.glb");`,
      "packages/a/test/path.test.ts": `readFileSync(new URL("../public/city/car.glb", import.meta.url));`,
      "packages/a/test/other-dir.test.ts": `readFileSync("other/car.glb");`,
      "packages/a/test/longer-name.test.ts": `readFileSync("city/old-car.glb");`,
      "packages/a/test/other-file.test.ts": `readFileSync("city/car.glb.import");`,
      "tools/t/test/pieces.ts": "export const glb = `${dir}/car.glb`;",
      "tools/t/test/pieces.test.ts": `import "./pieces";`,
    };
    withCheckout(files, (dir) => {
      expect(selectRelated(dir, ["packages/a/public/city/car.glb"]).chosen).toEqual(["packages/a/test/path.test.ts", "packages/a/test/reads.test.ts", "tools/t/test/pieces.test.ts"]);
      // A change to the code alone chooses as before: the runtime's URL is not a read from the disk.
      expect(selectRelated(dir, ["packages/a/src/models.ts"]).chosen).toEqual(["packages/a/test/models.test.ts"]);
    });
  });

  // G-1566: only the files in a public folder or `data/` and the binary ones were assets, so a change
  // to tools/assets/sources.json ran no test, though credits.test.ts reads it from the disk.
  it("runs the tests that read a changed data file outside public/ and data/, by its path in their text", () => {
    expect(selectRelated(root, ["tools/assets/sources.json"]).chosen).toEqual(expect.arrayContaining(["packages/app/test/credits.test.ts"]));
    const files: Record<string, string> = {
      "tools/assets/sources.json": "{}",
      "tools/assets/seed.json": "{}",
      "seed.json": "{}",
      "docs/register.md": "",
      "packages/a/src/mod.ts": "",
      "packages/a/test/credits.test.ts": `readFileSync(join(import.meta.dirname, "../../../tools/assets/sources.json"));`,
      "packages/a/test/own-sources.test.ts": `readFileSync(join(DIR, "sources.json"));`,
      "packages/a/test/mod.test.ts": `import "../src/mod";`,
      "packages/a/test/reads-mod.test.ts": `readFileSync("../src/mod.ts");`,
      "tools/assets/test/sources.test.ts": `readFileSync(join(HERE, "..", "sources.json"));`,
      "tools/x/test/note.test.ts": "// Like `tools/assets/sources.json`.\n/**\n * See `tools/assets/sources.json`.\n */",
      "tools/x/test/seed.test.ts": `readFileSync(join(ROOT, "seed.json"));`,
      "tools/x/test/register.test.ts": `readFileSync(join(ROOT, "docs/register.md"));`,
    };
    withCheckout(files, (dir) => {
      const sources = selectRelated(dir, ["tools/assets/sources.json"]);
      expect(sources.assets).toEqual(["tools/assets/sources.json"]);
      // Named with its folder anywhere, or by its name alone in its own tool; a bare name elsewhere is
      // another file, and a name in a comment is a note, not a read.
      expect(sources.chosen).toEqual(["packages/a/test/credits.test.ts", "tools/assets/test/sources.test.ts"]);
      // A file at the root is read by its name alone; a tool's own file of that name is not the root's.
      expect(selectRelated(dir, ["seed.json"]).chosen).toEqual(["tools/x/test/seed.test.ts"]);
      expect(selectRelated(dir, ["tools/assets/seed.json"]).chosen).toEqual([]);
      expect(selectRelated(dir, ["docs/register.md"]).chosen).toEqual(["tools/x/test/register.test.ts"]);
      // A reader of a changed file ranks as an importer, behind a changed test, so under the limit it
      // does not push the change's own test out.
      expect(selectRelated(dir, ["packages/a/test/mod.test.ts", "tools/assets/sources.json"], { depth: 3, hub: 20, max: 1 }).chosen).toEqual(["packages/a/test/mod.test.ts"]);
      // A source still goes through the import graph alone: a test that reads its text is not near it.
      const mod = selectRelated(dir, ["packages/a/src/mod.ts"]);
      expect(mod.assets).toEqual([]);
      expect(mod.chosen).toEqual(["packages/a/test/mod.test.ts"]);
    });
  });

  // G-1559: the import was resolved to a source only (`.ts`, `.tsx`), so a module importing a file
  // by its own extension (`./names.json`, `./look.css`, `../changelog.mjs`) left that file out of the
  // graph, and a change to it alone ran no test of the module.
  it("follows an import of a file by its own extension, a .json, .css or .mjs on the disk", () => {
    expect(selectRelated(root, ["tools/changelog/changelog.mjs"]).chosen).toEqual(expect.arrayContaining(["tools/changelog/test/changelog.test.ts"]));
    const files: Record<string, string> = {
      "packages/a/src/names.json": "{}",
      "packages/a/src/names.ts": `import names from "./names.json" with { type: "json" };`,
      "packages/a/src/look.css": "",
      "packages/a/src/panel.tsx": `import "./look.css";`,
      "packages/a/src/util.ts": "",
      "packages/a/src/uses-js.ts": `import { u } from "./util.js";`,
      "packages/a/test/names.test.ts": `import "../src/names";`,
      "packages/a/test/panel.test.ts": `import "../src/panel";`,
      "packages/a/test/uses-js.test.ts": `import "../src/uses-js";`,
    };
    withCheckout(files, (dir) => {
      const json = selectRelated(dir, ["packages/a/src/names.json"]);
      expect(json.code).toEqual(["packages/a/src/names.json"]);
      expect(json.chosen).toEqual(["packages/a/test/names.test.ts"]);
      expect(selectRelated(dir, ["packages/a/src/look.css"]).chosen).toEqual(["packages/a/test/panel.test.ts"]);
      // A `.js` import still means the `.ts` source beside it.
      expect(selectRelated(dir, ["packages/a/src/util.ts"]).chosen).toEqual(["packages/a/test/uses-js.test.ts"]);
    });
  });

  // G-1733: the list of `git ls-files` names the files of the index, so a tracked file removed from
  // the working tree (by the change under `pnpm dowod`) failed the whole choice with ENOENT.
  it("leaves out a tracked file that is gone from the working tree, as a removed one", () => {
    const files: Record<string, string> = {
      "packages/a/src/util.ts": "",
      "packages/a/src/gone.ts": `import "./util";`,
      "packages/a/src/gone.json": "{}",
      "packages/a/src/names.ts": `import names from "./gone.json" with { type: "json" };`,
      "packages/a/test/util.test.ts": `import "../src/util";`,
      "packages/a/test/gone.test.ts": `import "../src/gone";`,
      "packages/a/test/names.test.ts": `import "../src/names";`,
    };
    withCheckout(files, (dir) => {
      for (const f of ["packages/a/src/gone.ts", "packages/a/src/gone.json", "packages/a/test/gone.test.ts"]) rmSync(join(dir, f));
      expect(selectRelated(dir, ["packages/a/src/util.ts"]).chosen).toEqual(["packages/a/test/util.test.ts"]);
      const json = selectRelated(dir, ["packages/a/src/gone.json"]);
      expect(json.code).toEqual([]);
      expect(json.chosen).toEqual([]);
    });
  });
});

describe("the tests of a domain event (test:related, G-1721)", () => {
  // G-1721: police-ram, police-siren and vehicle-wall-crash drive the whole simulation through its index,
  // a hub the walk stops at, and watch for VehicleHit: a change to vehicle-system.ts, which emits it, and
  // to its entry in DomainEvents ran none of them.
  it("runs the tests that watch for an event a changed source emits", () => {
    const { chosen } = selectRelated(root, ["packages/sim/src/systems/vehicle-system.ts"]);
    expect(chosen).toEqual(expect.arrayContaining(["packages/sim/test/police-ram.test.ts", "packages/sim/test/police-siren.test.ts", "packages/sim/test/vehicle-wall-crash.test.ts"]));
  });

  // G-1744: traffic-siren.ts emits nothing, traffic-drive.ts (H5: split off traffic-system.ts), which alone imports it, emits VehicleHorned;
  // vehicle-traffic-struck drives both through the index and listens for the horn of a wreck.
  it("runs the tests of the events a changed helper's importer emits, the helper of a system", () => {
    for (const file of ["packages/sim/src/systems/traffic-drive.ts", "packages/sim/src/systems/traffic-siren.ts", "packages/sim/src/systems/traffic-push.ts"]) {
      const { chosen } = selectRelated(root, [file]);
      expect(chosen, file).toEqual(expect.arrayContaining(["packages/sim/test/traffic.test.ts", "packages/sim/test/vehicle-traffic-struck.test.ts"]));
      expect(chosen.length, file).toBeLessThanOrEqual(SELECT_DEFAULTS.max);
    }
  });

  // H5: traffic-system.ts emits nothing since it was split, and most of its modules are read by more than one of the others:
  // the traces of the whole traffic (traffic-golden) stand for the events of the horn there, its test importing the system by name.
  it("runs the traffic's traces for a change to any of its modules", () => {
    for (const part of ["system", "yield", "spawn", "clock", "drive", "push", "wrecks", "siren"]) {
      const file = `packages/sim/src/systems/traffic-${part}.ts`;
      expect(selectRelated(root, [file]).chosen, file).toContain("packages/sim/test/traffic-golden.test.ts");
    }
  });

  const EVENTS = "packages/core/src/events/domain-events.ts";
  const definitions = (hit: string, kind: string): string =>
    `export interface DomainEvents {\n  /** A car hit something. */\n  Hit: { energy: ${hit} };\n  Broken: {\n    reason: Kind;\n  };\n  Shot: { at: number };\n}\n\nexport type Kind = ${kind};\n`;
  const files: Record<string, string> = {
    [EVENTS]: definitions("number", `"damage"`),
    "packages/core/src/index.ts": `export * from "./events/domain-events";`,
    "packages/sim/src/hits.ts": `ctx.bus.emit("Hit", { energy });\nctx.bus.emit("Shot", { at });\nbus.emit("click");`,
    "packages/sim/src/index.ts": `export * from "./hits";`,
    "packages/sim/test/hits.test.ts": `import "../src/hits";`,
    "packages/sim/test/watches-hit.test.ts": `import "../src";\nrecord(sim, "Hit");`,
    "packages/sim/test/helpers.ts": `export const broken = (sim) => record(sim, "Broken");`,
    "packages/sim/test/via-helper.test.ts": `import "./helpers";`,
    "packages/sim/test/watches-shot.test.ts": `import "../src";\nrecord(sim, 'Shot');`,
    "packages/sim/test/shot-2.test.ts": `on("Shot");`,
    "packages/sim/test/shot-3.test.ts": `on("Shot");`,
    // An audit names the event too, but no suite runs it: "Hit" stays under the hub.
    "packages/sim/test/audit/hits.audit.ts": `record(sim, "Hit");`,
    "packages/sim/test/audit/hit-probe.ts": `record(sim, "Hit");`,
    "packages/ui/test/click.test.ts": `button.on("click");`,
    "packages/sim/test/note.test.ts": `// Not a read of "Hit": a note.\nimport "../src";`,
    "packages/app/src/presenter.ts": `bus.on("Hit", (e) => show(e.energy));`,
    "packages/app/test/presenter.test.ts": `import "../src/presenter";`,
  };

  it("runs them for a changed event of DomainEvents or a type its payload names, against the base", () => {
    withCheckout(files, (dir) => {
      const git = (...a: string[]): string => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", ...a], { cwd: dir, encoding: "utf8" });
      git("commit", "-qm", "base");
      // The index is a hub (three importers), as the simulation's is: the walk stops at it.
      const at = { depth: 3, hub: 2, max: 40, base: "HEAD" };
      // The file alone, unchanged against the base, touches no event.
      expect(selectRelated(dir, [EVENTS], at).chosen).toEqual([]);
      writeFileSync(join(dir, EVENTS), definitions("number; other: number", `"damage"`));
      expect(selectRelated(dir, [EVENTS], at).chosen).toEqual(["packages/sim/test/watches-hit.test.ts", "packages/app/test/presenter.test.ts"]);
      // A changed doc comment changes no event; a changed type changes the events that name it.
      writeFileSync(join(dir, EVENTS), definitions("number", `"damage" | "gone"`).replace("A car hit", "A car ran into"));
      expect(selectRelated(dir, [EVENTS], at).chosen).toEqual(["packages/sim/test/via-helper.test.ts"]);
      // An emitter stands for the events it emits, not for a name outside DomainEvents ("click"), nor
      // for one more tests watch than a hub's importers ("Shot"); the tests behind the bus come last.
      const emitter = selectRelated(dir, ["packages/sim/src/hits.ts"], at);
      expect(emitter.chosen).toEqual(["packages/sim/test/hits.test.ts", "packages/sim/test/watches-hit.test.ts", "packages/app/test/presenter.test.ts"]);
      expect(emitter.hubs).toContain("Shot (event)");
      // A module the emitter alone imports stands for its events, after the walk's tests; one more sources share does not.
      const rule = "packages/sim/src/rules.ts";
      const rules = [rule];
      writeFileSync(join(dir, rule), "export const rule = 1;\n");
      writeFileSync(join(dir, "packages/sim/test/rules.test.ts"), `import "../src/rules";`);
      writeFileSync(join(dir, "packages/sim/src/hits.ts"), `import "./rules";\n${files["packages/sim/src/hits.ts"]}`);
      git("add", ".");
      expect(selectRelated(dir, rules, at).chosen).toEqual(["packages/sim/test/rules.test.ts", "packages/sim/test/hits.test.ts", "packages/sim/test/watches-hit.test.ts"]);
      // So does a part of that part, whose own importer emits nothing (traffic-aside.ts of traffic-wrecks.ts).
      const part = "packages/sim/src/rules-part.ts";
      writeFileSync(join(dir, part), "export const part = 1;\n");
      writeFileSync(join(dir, rule), `import "./rules-part";\nexport const rule = 1;\n`);
      git("add", ".");
      expect(selectRelated(dir, [part], at).chosen).toContain("packages/sim/test/watches-hit.test.ts");
      writeFileSync(join(dir, "packages/app/src/rules-view.ts"), `import "../../sim/src/rules";`);
      git("add", ".");
      expect(selectRelated(dir, rules, at).chosen).not.toContain("packages/sim/test/watches-hit.test.ts");
    });
  });
});

describe("a system split over several modules (test:related, G-2037)", () => {
  // H5 left traffic-system.ts without an event of its own and its steps shared by its other parts, so the horn's tests,
  // which drive the traffic through the simulation's index, stood for traffic-drive.ts alone.
  it("runs the traffic's own tests for a change to the system and to the steps its parts share", () => {
    for (const part of ["system", "yield", "spawn", "clock"]) {
      const file = `packages/sim/src/systems/traffic-${part}.ts`;
      const { chosen } = selectRelated(root, [file]);
      expect(chosen, file).toEqual(expect.arrayContaining(["packages/sim/test/traffic.test.ts", "packages/sim/test/vehicle-traffic-struck.test.ts"]));
      expect(chosen.length, file).toBeLessThanOrEqual(SELECT_DEFAULTS.max);
    }
  });

  const sim = "packages/sim/src";
  const files: Record<string, string> = {
    "packages/core/src/events/domain-events.ts": "export interface DomainEvents {\n  Horned: { at: number };\n}\n",
    [`${sim}/index.ts`]: `export * from "./systems";`,
    [`${sim}/systems/index.ts`]: `import "./cars";\nimport "./calm";\nimport "./bell";`,
    [`${sim}/systems/cars.ts`]: `import "./drive";\nimport "./yield";\nimport "./shared";`,
    [`${sim}/systems/drive.ts`]: `import "./yield";\nbus.emit("Horned", { at });`,
    [`${sim}/systems/yield.ts`]: "",
    [`${sim}/systems/shared.ts`]: "",
    [`${sim}/systems/calm.ts`]: `import "./shared";`,
    [`${sim}/systems/bell.ts`]: `bus.emit("Horned", { at });`,
    "packages/sim/test/horn.test.ts": `import "../src";\non("Horned");`,
    "packages/sim/test/other-1.test.ts": `import "../src";`,
    "packages/sim/test/other-2.test.ts": `import "../src";`,
  };

  it("takes the events of the parts for the system's, and of no neighbour in the list of systems", () => {
    withCheckout(files, (dir) => {
      const chosen = (name: string): readonly string[] => selectRelated(dir, [`${sim}/systems/${name}.ts`], { depth: 3, hub: 2, max: 40 }).chosen;
      const horn = ["packages/sim/test/horn.test.ts"];
      expect(chosen("drive"), "emits it").toEqual(horn);
      expect(chosen("cars"), "emits by its part").toEqual(horn);
      expect(chosen("yield"), "a step the system and its part share").toEqual(horn);
      expect(chosen("shared"), "a library of two systems").toEqual([]);
      expect(chosen("calm"), "beside systems that emit it").toEqual([]);
      expect(chosen("index"), "the list of systems").toEqual([]);
    });
  });
});

describe("the misses of 20.12 in this checkout (test:related, G-1854)", () => {
  // ADR-0125 4b1 (#1974) raised SAVE_SCHEMA_VERSION; tile-ids-save reads saves carrying it, and
  // item-level-session pins the migrations' steps; both through the packages' index, a hub.
  const melee = [
    "packages/core/src/combat/melee.ts",
    "packages/core/src/items/catalog.ts",
    "packages/core/src/save/save-snapshot.ts",
    "packages/persistence/src/migrations.ts",
    "packages/persistence/src/validate-motion.ts",
    "packages/sim/src/index.ts",
    "packages/sim/src/systems/ai/ganger-fight.ts",
    "packages/sim/src/systems/melee-system.ts",
    "packages/sim/src/systems/player-control-system.ts",
    "packages/sim/src/world/bare-fists.ts",
    "packages/sim/src/world/components/body.ts",
    "packages/sim/src/world/components/entity.ts",
    "packages/sim/src/world/stance-snapshot.ts",
  ];

  it("runs the save's frozen fixtures and the app's migration steps for the change of the save's schema", () => {
    expect(selectRelated(root, melee).chosen).toEqual(expect.arrayContaining(["packages/sim/test/tile-ids-save.test.ts", "packages/app/test/item-level-session.test.ts"]));
    expect(selectRelated(root, ["packages/core/src/save/save-snapshot.ts"]).chosen).toContain("packages/sim/test/tile-ids-save.test.ts");
    expect(selectRelated(root, ["packages/persistence/src/migrations.ts"]).chosen).toContain("packages/app/test/item-level-session.test.ts");
  });

  // ADR-0110 3a (#1977) moved the crews of Kaito's sites; m1-loop takes CONTRACT_SITE_SPAWNS from @seki/sim.
  it("runs the app's loop for a change to the contracts' sites", () => {
    expect(selectRelated(root, ["packages/sim/src/content/contract-plans.ts", "packages/sim/src/content/district-m0.ts"]).chosen).toContain("packages/app/test/m1-loop.test.ts");
  });
});

describe("the miss of 20.12 by the map's data (test:related, G-1862)", () => {
  // ADR-0094 E5 (#1984) changed the furniture of eight tiles and the index; the table of the barriers'
  // cuts of baked-terrain went stale and failed only in CI: the test reaches the tiles' modules past hubs.
  it("runs the baked tables' test for the change of the tiles' furniture, past the limit", () => {
    const furniture = ["-1_0", "-2_-1", "0_-1", "0_0", "1_0", "2_0", "2_1", "3_1"].map((t) => `packages/app/public/map/${t}.props.json`);
    const change = [...furniture, "packages/app/public/map/index.json", "tools/osm-import/src/props-zones.ts", "tools/osm-import/src/props-gen.ts"];
    expect(selectRelated(root, change).chosen).toContain("packages/sim/test/baked-terrain.test.ts");
    expect(selectRelated(root, ["packages/app/public/map/0_0.props.json"], { depth: 3, hub: 20, max: 0 }).chosen).toContain("packages/sim/test/baked-terrain.test.ts");
  });
});
