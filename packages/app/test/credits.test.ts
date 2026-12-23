import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { CREDITS, type CreditLicense, LICENSES } from "@seki/ui";
import { describe, expect, it } from "vitest";
import { ASSET_FILE, originalOf } from "./asset-licenses";

/**
 * Credits (ADR-0063): the list of the "Credits" screen (`packages/ui/src/credits/credits.ts`), the
 * README of each folder of `public` and `tools/assets/sources.json` say the same. A CC-BY model is
 * found by the `extras.credit` its node carries, so a CC-BY file cannot ship without its credit.
 */

const PUBLIC = join(import.meta.dirname, "../public");
const SOURCES = JSON.parse(readFileSync(join(import.meta.dirname, "../../../tools/assets/sources.json"), "utf8")) as {
  sources: { id: string; title: string; author: string; authorUrl?: string; page: string; license: string; licenseUrl?: string; used?: string[]; sha256?: string; terms?: { date?: string } }[];
};

const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
/** Every model, sound and image under `public`, as `city/city-props.glb`. */
const ASSETS = walk(PUBLIC)
  .map((f) => relative(PUBLIC, f).split("\\").join("/"))
  .filter((f) => ASSET_FILE.test(f));

const readme = (file: string): string => readFileSync(join(PUBLIC, dirname(file), "README.md"), "utf8");

/** The `extras.credit` of every node of a GLB (its JSON chunk). */
const creditsIn = (file: string): string[] => {
  const b = readFileSync(join(PUBLIC, file));
  if (b.readUInt32LE(0) !== 0x46546c67) return [];
  const json = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString("utf8")) as { nodes?: { extras?: { credit?: string } }[] };
  return (json.nodes ?? []).flatMap((n) => (n.extras?.credit ? [n.extras.credit] : []));
};

/** The attribution licences' links as the folders' READMEs give them. */
const BY_LINK: Readonly<Record<string, string>> = {
  "CC-BY-4.0": "[CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/)",
  "CC-BY-SA-4.0": "[CC-BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)",
};

describe("credits (ADR-0063)", () => {
  it("credits every model, sound and image that ships, and names only files that do", () => {
    const credited = new Set(CREDITS.flatMap((c) => c.files));
    for (const f of ASSETS) expect(credited.has(originalOf(f)), `${f} has no entry in credits.ts`).toBe(true);
    for (const f of credited) expect(ASSETS.includes(f), `${f} of credits.ts is not in public`).toBe(true);
    expect(new Set(CREDITS.map((c) => c.id)).size).toBe(CREDITS.length);
  });

  it("gives every CC-BY and CC-BY-SA model in public its credit and a row in its folder's README", () => {
    const glbs = ASSETS.filter((f) => f.endsWith(".glb"));
    const found = glbs.flatMap((f) => creditsIn(f).map((id) => ({ f, id })));
    expect([...new Set(found.map((x) => x.id))].sort()).toEqual([
      "sketchfab-asian-shop-pack",
      "sketchfab-avika-street-food-cart",
      "sketchfab-cctv-camera",
      "sketchfab-city-bus-5236",
      "sketchfab-cyberpunk-car",
      "sketchfab-cyberpunk-doors-and-windows",
      "sketchfab-cyberpunk-drone",
      "sketchfab-cyberpunk-hovercar",
      "sketchfab-cyberpunk-led-neon-sign",
      "sketchfab-cyberpunk-scifi-door-3",
      "sketchfab-datsun-240k-gt",
      "sketchfab-dirty-car",
      "sketchfab-electric-pole",
      "sketchfab-fire-escape-doors",
      "sketchfab-futuristic-compact-room",
      "sketchfab-megacity-cluster",
      "sketchfab-merc-hovercar",
      "sketchfab-mini-atm",
      "sketchfab-paper-lantern-chochin",
      "sketchfab-porsche-911-930-turbo",
      "sketchfab-psx-garage-doors",
      "sketchfab-ramen-vending-machine",
      "sketchfab-reston-b2-terminal",
      "sketchfab-robotic-animal",
      "sketchfab-satellite-comms",
      "sketchfab-scifi-kiosk",
      "sketchfab-shipping-container",
      "sketchfab-street-asset-pack",
      "sketchfab-taiwan-signboard",
      "sketchfab-vending-machine",
    ]);
    for (const { f, id } of found) {
      const c = CREDITS.find((x) => x.id === id);
      expect(c, `${f}: ${id} not in credits.ts`).toBeDefined();
      expect(Object.keys(BY_LINK)).toContain(c!.license);
      expect(c!.files).toContain(f);
    }
    // Every CC-BY and CC-BY-SA entry: the README row (title, author with link, source, licence) and the same source in sources.json.
    for (const c of CREDITS.filter((x) => x.license in BY_LINK)) {
      expect(c.changed, c.id).toBe(true);
      for (const f of c.files) {
        // A "|" of a title is escaped in its table cell ("City Bus - rigged \| РоАЗ-5236").
        const row = readme(f).split("\n").find((l) => l.startsWith("|") && l.includes(`| ${c.title.split("|").join("\\|")} |`));
        expect(row, `${dirname(f)}/README.md has no row for ${c.title}`).toBeDefined();
        expect(row).toContain(`[${c.author}](${c.authorUrl})`);
        expect(row).toContain(`(${c.url})`);
        expect(row).toContain(BY_LINK[c.license]);
      }
      const s = SOURCES.sources.find((x) => x.id === c.id);
      expect(s, `${c.id} not in sources.json`).toBeDefined();
      expect({ title: s!.title, author: s!.author, authorUrl: s!.authorUrl, page: s!.page, license: s!.license }).toEqual({ title: c.title, author: c.author, authorUrl: c.authorUrl, page: c.url, license: c.license });
    }
  });

  it("credits the icons of game-icons.net (CC BY 3.0, ADR-0073) with their source and a row per icon in the icons' README", () => {
    const icons = CREDITS.filter((c) => c.license === "CC-BY-3.0");
    expect(icons.map((c) => c.id).sort()).toEqual(["game-icons-delapouite", "game-icons-lorc"]);
    const rows = readFileSync(join(import.meta.dirname, "../../ui/src/icons/README.md"), "utf8").split("\n").filter((l) => l.startsWith("| `"));
    for (const c of icons) {
      expect({ section: c.section, changed: c.changed, files: c.files }).toEqual({ section: "icons", changed: true, files: [] });
      const s = SOURCES.sources.find((x) => x.id === c.id)!;
      expect({ title: s.title, author: s.author, authorUrl: s.authorUrl, page: s.page, license: s.license, licenseUrl: s.licenseUrl }).toEqual({
        title: c.title,
        author: c.author,
        authorUrl: c.authorUrl,
        page: c.url,
        license: "CC-BY-3.0",
        licenseUrl: "https://creativecommons.org/licenses/by/3.0/",
      });
      // Every icon the source gives has its README row: author with link, its page, the licence.
      for (const key of s.used ?? []) {
        const row = rows.find((l) => l.startsWith(`| \`${key}\` |`));
        expect(row, `README.md has no row for ${key}`).toBeDefined();
        expect(row).toContain(`[${c.author}](${c.authorUrl})`);
        expect(row).toContain("(https://game-icons.net/1x1/");
        expect(row).toContain("[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)");
      }
    }
  });

  it("credits every source of sources.json the game uses; all of them CC0, CC-BY 4.0, CC BY-NC(-SA) 4.0, (models) CC BY-SA 4.0, VRoid Hub terms or (game-icons.net) CC BY 3.0", () => {
    for (const s of SOURCES.sources) {
      expect(["CC0", "CC-BY-4.0", "CC-BY-SA-4.0", "CC-BY-3.0", "CC-BY-NC-4.0", "CC-BY-NC-SA-4.0", "VRoid-Hub-NC"], s.id).toContain(s.license);
      // CC BY-SA 4.0 for models only (ADR-0063, change of 4.12): a Sketchfab model, one GLB.
      if (s.license === "CC-BY-SA-4.0") {
        expect(s.licenseUrl, s.id).toBe(LICENSES["CC-BY-SA-4.0"].url);
        expect(s.page, s.id).toMatch(/^https:\/\/sketchfab\.com\/3d-models\//);
      }
      if (s.license === "VRoid-Hub-NC") {
        // The author's terms of the day of the download (ADR-0063, 15.11): modification, redistribution and violence allowed, the file by its sha256.
        for (const term of ["modification=allow", "redistribution=allow", "violent_expression=allow"]) expect(s.licenseUrl, s.id).toContain(term);
        expect(s.licenseUrl, s.id).toMatch(/^https:\/\/hub\.vroid\.com\/license\?/);
        expect(s.terms?.date, s.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(s.sha256, s.id).toMatch(/^[0-9a-f]{64}$/);
        expect(CREDITS.find((c) => c.id === s.id)?.licenseUrl, s.id).toBe(s.licenseUrl);
      }
      if (s.license.startsWith("CC-BY-NC")) expect(s.licenseUrl, s.id).toBe(LICENSES[s.license as CreditLicense].url);
      if (s.license === "CC-BY-4.0") expect(s.licenseUrl).toBe("https://creativecommons.org/licenses/by/4.0/");
      if (s.license === "CC-BY-3.0") expect(s.id, "CC BY 3.0 only for game-icons.net").toMatch(/^game-icons-/);
      // A source marked unused (`"used": []`) waits for a later stage of ADR-0063.
      if (s.used && s.used.length === 0) {
        expect(CREDITS.some((c) => c.id === s.id), `${s.id} is unused but credited`).toBe(false);
        continue;
      }
      expect(CREDITS.some((c) => c.id === s.id), `${s.id} is used but not credited`).toBe(true);
    }
  });
});
