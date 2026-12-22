import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { DOCS } from "../../ci-scope/src/scope.ts";
import { filesOf } from "../../map-przelicz/src/tables.ts";
import { REPO } from "../src/paths.ts";
import { TABLES, type TableInputs, type TableName, importsOf, inputFiles, missingInputs, moduleClosure, unwatchedInputs } from "../src/table-inputs.ts";

const NAMES = Object.keys(TABLES) as TableName[];

describe("the map tables' inputs (ADR-0083)", () => {
  // The freshness of the tables themselves: CI's "Map tables" job and `pnpm tables:check` generate them again.
  it.each(NAMES)("%s: a change of any input but docs runs the Map tables job", (name) => {
    const inputs = inputFiles(TABLES[name]);
    expect(inputs.length).toBeGreaterThan(100);
    expect(unwatchedInputs(inputs.filter((f) => !DOCS.test(f)))).toEqual([]);
    // Docs next to the data are not read (CI checks the files actually read: `tables:check --trace`).
    expect(unwatchedInputs(["data/osm/ATTRIBUTION.md"])).toEqual(["data/osm/ATTRIBUTION.md"]);
  });

  it("loads by path no module of `props-build.ts` the inputs of `pnpm osm:props` leave out", () => {
    const source = readFileSync(join(REPO, "tools/osm-import/src/props-build.ts"), "utf8");
    const loaded = [...source.matchAll(/runWith<[^>]+>\(\s*"([^"]+)"/g)].map((m) => m[1]!);
    expect(loaded.length).toBeGreaterThan(0);
    for (const f of loaded) expect(TABLES.props.entries).toContain(f);
  });

  // A new data file read by its path in a module of the closure, out of the list, would change the tables unseen.
  it.each(NAMES)("%s: every data path its modules name lies in its data", (name) => {
    const t = TABLES[name];
    // Not the list itself.
    const modules = moduleClosure(t.entries).filter((f) => f !== "tools/osm-import/src/table-inputs.ts");
    const named = modules.flatMap((f) => {
      const code = readFileSync(join(REPO, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
      return [...code.matchAll(/["'`]((?:data|docs\/world)\/[^"'`$]+)["'`]/g)].map((m) => ({ f, path: m[1]! }));
    });
    expect(named.length).toBeGreaterThan(0);
    const outside = named.filter(({ path }) => !t.data.some((d) => path === d || path.startsWith(`${d}/`) || d.startsWith(`${path}/`)));
    expect(outside).toEqual([]);
  });

  it("follows every import of the generators into the workspace's packages, and reads the city's tiles", () => {
    const props = inputFiles(TABLES.props);
    // The chunks come from the tiles (ADR-0114 E1a); the furniture's own tiles are its outputs.
    expect(props.filter((f) => f.endsWith(".chunks.json")).length).toBeGreaterThan(10);
    expect(props.filter((f) => f.endsWith(".props.json"))).toEqual([]);
    expect(props).toContain("packages/sim/src/content/lublin/tables.ts");
    expect(props).toContain("packages/core/src/index.ts");
    expect(props).toContain("docs/world/lublin-props.todo.json");
    expect(props).not.toContain(TABLES.props.outputs[0]);
    const build = inputFiles(TABLES.build);
    expect(build).toContain("tools/orto/src/cover.ts");
    expect(build).toContain("data/osm/stare-miasto.json");
    for (const out of TABLES.build.outputs) expect(build).not.toContain(out);
    expect(build.filter((f) => f.endsWith(".props.json")).length).toBeGreaterThan(10);
  });
});

describe("inputFiles over a repository", () => {
  let root = "";
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  const write = (files: Record<string, string>) => {
    for (const [f, text] of Object.entries(files)) {
      mkdirSync(dirname(join(root, f)), { recursive: true });
      writeFileSync(join(root, f), text);
    }
  };
  const TABLE: TableInputs = { command: "pnpm gen", outputs: ["out/table.generated.ts"], entries: ["tool/gen.ts"], data: ["data/in"] };
  const files = () => inputFiles(TABLE, root);

  const repo = () => {
    root = mkdtempSync(join(tmpdir(), "seki-table-inputs-"));
    write({
      "tool/gen.ts": 'import { a } from "./a.ts";\nimport type { T } from "./types.ts";\nimport { b } from "./b";\nimport { c } from "@seki/lib";\nexport const run = () => a + b + c;\n',
      "tool/a.ts": "export const a = 1;\n",
      "tool/b.ts": "export const b = 2;\n",
      "tool/types.ts": "export type T = number;\n",
      "tool/unused.ts": "export const u = 3;\n",
      "packages/lib/package.json": JSON.stringify({ name: "@seki/lib", exports: { ".": "./src/index.ts" } }),
      "packages/lib/src/index.ts": "export const c = 3;\n",
      "data/in/x.json": "[1]\n",
      "data/other.json": "[2]\n",
      "out/table.generated.ts": "// table\n",
    });
  };

  it("takes every module the generator runs, directly, by an extensionless path or from a package, and its data", () => {
    repo();
    expect(files()).toEqual(["data/in/x.json", "packages/lib/src/index.ts", "tool/a.ts", "tool/b.ts", "tool/gen.ts"]);
  });

  it("leaves out what the generator does not read: a module no one imports, a type-only import, other data, its own table", () => {
    repo();
    for (const f of ["tool/unused.ts", "tool/types.ts", "data/other.json", "out/table.generated.ts"]) expect(files()).not.toContain(f);
  });

  it("names the files a run read that its inputs leave out, not the packages' manifests", () => {
    repo();
    const traced = ["tool/gen.ts", "tool/a.ts", "data/in/x.json", "data/other.json", "tool/unused.ts", "packages/lib/package.json", ""];
    expect(missingInputs(TABLE, traced, root)).toEqual(["data/other.json", "tool/unused.ts"]);
  });

  it("takes a file that comes in under the data", () => {
    repo();
    write({ "data/in/y.json": "[]\n" });
    expect(files()).toContain("data/in/y.json");
  });
});

describe("importsOf", () => {
  it("reads the imports a module runs, not those of types or of comments", () => {
    const source = [
      'import { a, type B } from "./a.ts";',
      'import type { C } from "./c.ts";',
      'export type { D } from "./d.ts";',
      'export { e } from "./e.ts";',
      'export * from "./f.ts";',
      'import "./g.ts";',
      "import {",
      "  h,",
      '} from "./h.ts";',
      'const i = await import("./i.ts");',
      '/** `import x from "./j.ts"` */',
      '// import { k } from "./k.ts";',
    ].join("\n");
    expect(importsOf(source)).toEqual(["./a.ts", "./e.ts", "./f.ts", "./g.ts", "./h.ts", "./i.ts"]);
  });
});

/**
 * The tables baked to a fixed point (ADR-0115 B3c6d1e step 2, the curator's Z8): `osm:props` writes the building sites the
 * terrain levels, `map:bake` bakes the terrain the furniture stands on, round by round until neither file changes, two
 * rounds at most, then an error naming the file. Over a repository of the two files and generators that stand for them.
 */
describe("tools/bake-fixpoint.sh", () => {
  const LUBLIN = "packages/sim/src/content/lublin";
  const [SITES, TERRAIN] = [`${LUBLIN}/construction.generated.ts`, `${LUBLIN}/terrain-bake.generated.ts`];
  /** The script over a repository whose `osm:props` adds a site in its first `sites` runs and whose `map:bake` bakes the sites into the terrain (`wobbly`: and a line of its own every time). */
  const run = (sites: number, wobbly = false) => {
    const root = mkdtempSync(join(tmpdir(), "bake-fixpoint-"));
    try {
      mkdirSync(join(root, LUBLIN), { recursive: true });
      writeFileSync(join(root, SITES), "sites\n");
      writeFileSync(join(root, TERRAIN), "sites\n");
      writeFileSync(join(root, "runs"), "");
      const props = `echo run >> runs; if [ "$(wc -l < runs)" -le ${sites} ]; then echo "site $(wc -l < runs)" >> ${SITES}; fi`;
      const bake = `cat ${SITES} > ${TERRAIN}${wobbly ? `; wc -l < runs >> ${TERRAIN}` : ""}`;
      const out = spawnSync("bash", [join(REPO, "tools/bake-fixpoint.sh")], { encoding: "utf8", env: { ...process.env, BAKE_ROOT: root, BAKE_PROPS: props, BAKE_MAP: bake } });
      return { status: out.status, err: out.stderr, rounds: readFileSync(join(root, "runs"), "utf8").split("\n").filter(Boolean).length, terrain: readFileSync(join(root, TERRAIN), "utf8") };
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  };

  it("stops after the first round that changes neither table, and fails by name after a second that changes one", () => {
    expect(run(0)).toMatchObject({ status: 0, rounds: 1, terrain: "sites\n" });
    // A new site: the terrain is baked again over it, then the furniture placed again on that terrain.
    expect(run(1)).toMatchObject({ status: 0, rounds: 2, terrain: "sites\nsite 1\n" });
    const sites = run(2);
    expect(sites).toMatchObject({ status: 1, rounds: 2 });
    expect(sites.err).toContain(SITES);
    expect(sites.err).toContain(TERRAIN);
    const terrain = run(0, true);
    expect(terrain).toMatchObject({ status: 1, rounds: 2 });
    expect(terrain.err).toContain(TERRAIN);
    expect(terrain.err).not.toContain(SITES);
  });

  it("is what `pnpm merge:main` bakes with, after the chunks and their terrain", () => {
    const steps = readFileSync(join(REPO, "tools/merge-main.sh"), "utf8")
      .split("\n")
      .filter((l) => !l.trimStart().startsWith("#"))
      .flatMap((l) => [...l.matchAll(/osm:build|map:bake:terrain|osm:props|map:bake\b|bake-fixpoint\.sh/g)].map((m) => m[0]));
    expect(steps).toEqual(["osm:build", "map:bake:terrain", "bake-fixpoint.sh"]);
  });

  // Every table `pnpm map:bake` writes enters the merge commit (v1632: the scene blocks did not, so a branch merged with
  // main kept the old blocks and went red in CI). The tables are the generated files its tests name.
  it("leaves no table `pnpm map:bake` writes out of the merge commit", () => {
    const bakeScript = (JSON.parse(readFileSync(join(REPO, "package.json"), "utf8")) as { scripts: Record<string, string> }).scripts["map:bake"] ?? "";
    const names = [...bakeScript.matchAll(/\S+\.test\.ts/g)].flatMap((m) => [...readFileSync(join(REPO, m[0]), "utf8").matchAll(/[\w-]+\.generated\.ts/g)].map((n) => n[0]));
    const tracked = spawnSync("git", ["ls-files", "*.generated.ts"], { cwd: REPO, encoding: "utf8" }).stdout.split("\n").filter(Boolean);
    const written = [...new Set(names)].flatMap((n) => tracked.filter((f) => f.endsWith(`/${n}`)));
    // The script's own lines that read the list, run by bash as there (G-1906: one list for the merge and the refresh).
    const lines = readFileSync(join(REPO, "tools/merge-main.sh"), "utf8").split("\n");
    const read = lines.slice(lines.findIndex((l) => l.startsWith("tables=")), lines.findIndex((l) => l.startsWith("mapfile -t baked")) + 1).join("\n");
    const listed = spawnSync("bash", ["-euo", "pipefail", "-c", `${read.replaceAll("${BASH_SOURCE[0]}", join(REPO, "tools/merge-main.sh"))}; printf '%s\\n' "\${baked[@]}"`], { cwd: REPO, encoding: "utf8" });
    const baked = filesOf(REPO, listed.stdout.split("\n").filter(Boolean));
    expect(lines).toContain('git add -A -- "${baked[@]}"');
    expect(written.length).toBeGreaterThan(5);
    expect(written.filter((f) => !baked.includes(f))).toEqual([]);
  });

  it("bakes again when a round rewrote the scene blocks the crowd reach is counted from", () => {
    const watched = readFileSync(join(REPO, "tools/bake-fixpoint.sh"), "utf8").split("\n").find((l) => l.startsWith("watched=(")) ?? "";
    expect(watched).toContain("packages/sim/src/content/scene-blocks.generated.ts");
  });

  it("bakes again when a round rewrote the barriers' cuts the content's reach is counted with (ADR-0115 B3c6d1e step 4)", () => {
    const watched = readFileSync(join(REPO, "tools/bake-fixpoint.sh"), "utf8").split("\n").find((l) => l.startsWith("watched=(")) ?? "";
    expect(watched).toContain("packages/sim/src/content/lublin/barrier-cuts.generated.ts");
  });
});
