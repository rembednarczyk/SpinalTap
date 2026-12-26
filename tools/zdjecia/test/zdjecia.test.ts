import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { MACHINES_DEFAULT, MACHINES_MAX, pack, partOf, unpack } from "../../dowod/src/remote.ts";
import { joinRows, parseZdjeciaArgs } from "../src/cli.ts";
import { serve, standOf, type Game } from "../src/game.ts";
import { picturesOf, runUnits, tableOf, type Camerawork, type Dists } from "../src/run.ts";
import { cameraNamed, frameNames, parsePlan, PER_START, planJson, spread, unitsOf, type Unit } from "../src/spec.ts";

/** `pnpm zdjecia` (decision of the user 26.12): the list, its split over the machines, the pictures and their table. No browser here. */

const scratch = mkdtempSync(join(tmpdir(), "seki-zdjecia-"));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));
const OWN = { oko: { x: 0, y: 1, z: 0 }, cel: { x: 0, y: 1, z: 10 } };
const plan = (json: unknown) => parsePlan(json, scratch);
const photosOf = (u: Unit | undefined): string[] => (u?.kind === "photos" ? u.photos.map((p) => p.name) : [u?.script.name ?? ""]);

describe("the list of photos", () => {
  it("takes frames by name, the shared fields, and a photo's own over them", () => {
    const p = plan({ wspolne: { parametry: "weather=rain", godzina: 21 }, kadry: { moj: OWN }, zdjecia: [{ kadry: ["mega", "moj"] }, { nazwa: "dzien", kadr: "mega", godzina: 13, rozmiar: [640, 360] }] });
    expect(p.photos.map((x) => [x.name, x.hour, x.params, x.size])).toEqual([["mega", 21, "weather=rain", [1280, 720]], ["moj", 21, "weather=rain", [1280, 720]], ["dzien", 13, "weather=rain", [640, 360]]]);
    expect(p.photos[0]!.camera).toMatchObject({ fov: 55, shift: 0.2, eye: { x: 340.2, y: 0.7, z: -92.9 } });
    expect(p.photos[1]!.camera).toEqual({ eye: OWN.oko, at: OWN.cel, fov: null, shift: 0, seki: null });
  });

  it("says what is wrong instead of taking a picture of something else", () => {
    const bad: [unknown, string][] = [
      [{ zdjecia: [{ kadr: "megga" }] }, 'nieznany kadr "megga"'],
      [{ zdjecia: [{ kadr: OWN }] }, "brak nazwy"],
      [{ zdjecia: [{ nazwa: "../x", kadr: "mega" }] }, "zły znak"],
      [{ zdjecia: [{ kadr: "mega" }, { kadr: "mega", godzina: 13 }] }, "dwa razy ta sama nazwa: mega"],
      [{ zdjecia: [{ kadr: "mega", godzina: 24 }] }, "od 0 do 24"],
      [{ zdjecia: [{ kadr: "mega", rozmiar: [1280, 2561] }] }, "od 64 do 2560"],
      [{ zdjecia: [{ kadr: "mega", parametry: "?look=full" }] }, "bez znaku zapytania"],
      [{ zdjecia: [{ kadr: "mega", seria: { klatki: 1, krok: { x: 0, y: 0, z: 0 } } }] }, "od 2 do 60"],
      [{ zdjecia: [] }, "pusta lista"],
      [{ skrypty: [{ nazwa: "a" }] }, 'brak "plik"'],
    ];
    for (const [json, why] of bad) expect(() => plan(json), JSON.stringify(json)).toThrow(why);
  });

  it("reaches another machine as it was: the frames by numbers, the scripts by their text", () => {
    writeFileSync(join(scratch, "a.mjs"), "console.log('ó')");
    const p = plan({ zdjecia: [{ kadry: frameNames(), parametry: "look=full" }, { nazwa: "s", kadr: { ...OWN, seki: { x: 1, z: 2 } }, seria: { klatki: 3, krok: { x: 0.03, y: 0, z: 0 } } }], skrypty: [{ nazwa: "miara", plik: "a.mjs", argumenty: [1] }] });
    expect(parsePlan(unpack(pack(planJson(p))), null)).toEqual(p);
    expect(p.scripts).toEqual([{ name: "miara", script: "console.log('ó')", args: ["1"] }]);
  });

  it("starts the game once for photos alike, and at most six pictures a start", () => {
    const many = Array.from({ length: PER_START + 1 }, (_, i) => ({ nazwa: `z${i}`, kadr: "mega" }));
    const units = unitsOf(plan({ zdjecia: [...many, { nazwa: "dzien", kadr: "mega", godzina: 13 }, { nazwa: "seria", kadr: "mega", godzina: 13, seria: { klatki: PER_START, krok: { x: 1, y: 0, z: 0 } } }] }));
    expect(units.map(photosOf)).toEqual([many.slice(0, PER_START).map((m) => m.nazwa), [`z${PER_START}`], ["dzien"], ["seria"]]);
  });

  it("spreads the photos over the machines, a script keeping one, and the split goes with the list", () => {
    const p = plan({ zdjecia: [{ kadry: ["mega", "prog", "dachy", "gora", "dach"] }], skrypty: [{ nazwa: "s", tresc: "" }] });
    expect(unitsOf(p).map(photosOf)).toEqual([["mega", "prog", "dachy", "gora", "dach"], ["s"]]);
    for (const [machines, sizes] of [[8, [1, 1, 1, 1, 1, 1]], [4, [2, 2, 1, 1]], [2, [5, 1]], [1, [5, 1]]] as const) {
      const sent = parsePlan(unpack(pack(planJson(spread(p, machines)))), null);
      expect(unitsOf(sent).map((u) => photosOf(u).length), `${machines} machines`).toEqual(sizes);
    }
    expect(() => plan({ naStart: 7, zdjecia: [{ kadr: "mega" }] })).toThrow("naStart");
  });

  it("stands Seki out of the picture unless the frame has a place for her", () => {
    const c = cameraNamed("mega");
    const s = standOf(c);
    expect(Math.hypot(s.x - c.eye.x, s.z - c.eye.z)).toBeCloseTo(14);
    expect((s.x - c.eye.x) * (c.at.x - c.eye.x) + (s.z - c.eye.z) * (c.at.z - c.eye.z)).toBeLessThan(0);
    expect(standOf({ ...c, seki: { x: 1, z: 2, yaw: 3 } })).toEqual({ x: 1, z: 2, yaw: 3 });
  });

  it("moves the eye and its aim together in a series", () => {
    const [p] = plan({ zdjecia: [{ nazwa: "s", kadr: OWN, seria: { klatki: 3, krok: { x: 0.5, y: 0, z: 0 } } }] }).photos;
    expect(picturesOf(p!).map((x) => [x.name, x.camera.eye.x, x.camera.at.x])).toEqual([["s-0", 0, 0], ["s-1", 0.5, 0.5], ["s-2", 1, 1]]);
  });
});

describe("the photographer", () => {
  const units = unitsOf(plan({ zdjecia: [{ kadry: ["mega", "prog"] }] }));
  const dists: Dists = new Map([["po", "A"], ["przed", "B"]]);
  const log: string[] = [];
  /** Draws the built game's name and the frame; „prog” is the same in both. */
  const camera = (over: Partial<Camerawork> = {}): Camerawork => ({
    open: async (dist) => ({ page: dist, seconds: 1, stop: async () => void log.push(`stop ${dist}`) }) as unknown as Game,
    shoot: async (g, c) => Buffer.from(c.fov === 62 ? "prog" : `mega ${String(g.page)}`),
    ...over,
  });

  it("takes each photo from both games and says which are the same to the pixel", async () => {
    const out = join(scratch, "a");
    const rows = await runUnits(units, dists, out, () => undefined, camera());
    expect(readFileSync(join(out, "przed/mega.png"), "utf8")).toBe("mega B");
    expect(log).toEqual(["stop A", "stop B"]);
    expect(tableOf(rows).filter((l) => /^\| (mega|prog)/.test(l))).toEqual(["| mega | 0 s | 0 s | różne |", "| prog | 0 s | 0 s | co do piksela |"]);
    expect(tableOf(rows).at(-1)).toBe("zdjęcia: 4/4");
  });

  it("goes on after a photo that failed, and names every photo of a game that did not start", async () => {
    const one = await runUnits(units, new Map([["po", "A"]]), join(scratch, "b"), () => undefined, camera({ shoot: async (_g, c) => (c.fov === 62 ? Buffer.from("x") : Promise.reject(new Error("miasto nie doczytało się"))) }));
    expect(one.map((r) => [r.name, r.file, r.error])).toEqual([["mega", null, "miasto nie doczytało się"], ["prog", "po/prog.png", null]]);
    const none = await runUnits(units, new Map([["po", "A"]]), join(scratch, "c"), () => undefined, camera({ open: () => Promise.reject(new Error("brak przycisku Start")) }));
    expect(none.map((r) => r.error)).toEqual(Array(2).fill("gra nie ruszyła: brak przycisku Start"));
    expect(tableOf(none)).toContain("BRAK po/mega: gra nie ruszyła: brak przycisku Start");
  });

  it("runs an agent's script with the games' folders and keeps its files, its words and its failure", async () => {
    const script = 'import { writeFileSync } from "node:fs"; const { cameraNamed } = await import(process.env.ZDJECIA_LIB); writeFileSync("w.txt", [process.env.DIST_PO, process.env.DIST_PRZED, process.argv[2], cameraNamed("mega").fov].join()); console.log("mowi"); process.exit(Number(process.argv[2]));';
    const out = join(scratch, "d");
    const rows = await runUnits([0, 3].map((n): Unit => ({ kind: "script", script: { name: `s${n}`, script, args: [String(n)] } })), dists, out, () => undefined);
    expect(rows.map((r) => r.error)).toEqual([null, expect.stringMatching(/^kod 3/)]);
    expect(readFileSync(join(out, "skrypty/s0/w.txt"), "utf8")).toBe("A,B,0,55");
    expect(readFileSync(join(out, "skrypty/s3/log.txt"), "utf8")).toContain("mowi");
  });

  it("serves only the built game's own files", async () => {
    const dist = join(scratch, "gra", "dist");
    mkdirSync(dist, { recursive: true });
    writeFileSync(join(dist, "index.html"), "gra");
    writeFileSync(join(scratch, "gra", "obok.txt"), "obok");
    const site = await serve(dist);
    try {
      expect(await (await fetch(site.url)).text()).toBe("gra");
      expect((await fetch(`${site.url}..%2fobok.txt`)).status).toBe(404);
      expect(site.wired()).toBe(false);
    } finally {
      site.stop();
    }
  });
});

describe("the photos from GitHub's machines", () => {
  it("joins the parts in the list's order and counts a broken machine's photos as missing", () => {
    const units = unitsOf(plan({ zdjecia: [{ kadr: "mega" }, { nazwa: "dzien", kadr: "mega", godzina: 13 }] }));
    const row = { name: "mega", version: "po" as const, file: "po/mega.png", seconds: 9, hash: "h", error: null };
    expect(joinRows(units, [[row], null], ["po"])).toEqual([row, expect.objectContaining({ name: "dzien", file: null, error: expect.stringContaining("maszyna 2/2") })]);
    expect(partOf(units, 2, 2).map(photosOf)).toEqual([["dzien"]]);
  });

  it("reads its arguments and refuses a mix of the two machines", () => {
    expect(parseZdjeciaArgs(["l.json", "--ci", "--przed", "origin/main"])).toMatchObject({ ci: true, machines: MACHINES_DEFAULT, ref: "HEAD", before: "origin/main", part: null });
    expect(parseZdjeciaArgs(["l.json", "--dist", "po=/a", "--dist", "przed=/b", "--czesc", "2/3"])).toMatchObject({ dists: new Map([["po", "/a"], ["przed", "/b"]]), part: { k: 2, n: 3 } });
    expect(parseZdjeciaArgs(["l.json", "--ci", "--maszyny", String(MACHINES_MAX)]).machines).toBe(MACHINES_MAX);
    const bad: [string[], string][] = [[["l.json"], "--ci albo --dist"], [["--ci"], "jeden plik"], [["l.json", "--ci", "--dist", "po=/a"], "nie z --ci"], [["l.json", "--dist", "po=/a", "--przed", "x"], "tylko z --ci"], [["l.json", "--dist", "inne=/a"], "po=<katalog>"], [["l.json", "--dist", "po=/a", "--czesc", "3/2"], "--czesc"], [["l.json", "--dist", "po=/a", "--czesc", "0/2"], "--czesc"], [["l.json", "--ci", "--maszyny", String(MACHINES_MAX + 1)], "--maszyny"]];
    for (const [argv, why] of bad) expect(() => parseZdjeciaArgs(argv), argv.join(" ")).toThrow(why);
  });

  it("matches the workflow: its inputs, the run's name and the artifacts, with read access only", () => {
    const yml = readFileSync(new URL("../../../.github/workflows/zdjecia.yml", import.meta.url), "utf8");
    for (const part of ["run-name: Zdjęcia ${{ inputs.znak }}", "name: zdjecia-${{ matrix.czesc }}", "key: zdjecia-gra-${{ matrix.sha }}", "key: zdjecia-gra-${{ inputs.sha }}", "key: zdjecia-gra-${{ inputs.przed }}", '--czesc "$CZESC/$n"']) expect(yml).toContain(part);
    expect([...yml.slice(0, yml.indexOf("permissions:")).matchAll(/^ {6}(\w+):$/gm)].map((m) => m[1])).toEqual(["sha", "przed", "budowy", "znak", "czesci", "lista"]);
    expect(yml).toMatch(/^permissions:\n {2}contents: read\n\n/m);
    // An input inside a script's text would run as code.
    const lines = yml.split("\n").filter((l) => /\$\{\{.*inputs\./.test(l)).map((l) => l.trim().replace(/^- /, "").split(":")[0]);
    expect(lines).toEqual(["run-name", "sha", "czesc", "key", "key", "LISTA", "CZESCI"]);
    expect(existsSync(new URL("../src/cli.ts", import.meta.url))).toBe(true);
  });
});
