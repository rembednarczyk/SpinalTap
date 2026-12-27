/** One fresh browser with the preview's page: the figures loaded, the sheets drawn, the reports counted. */
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { chromium } from "@playwright/test";
import type { CharacterModelSpec } from "@seki/engine";
import { glbJson, partLabels } from "./glb.ts";
import type { Ktx2Format } from "./args.ts";
import type { FilmShot } from "./film-shots.ts";
import type { FigureReport } from "./measure/report.ts";
import type {} from "./page/main.ts";
import type { Actor, Sheet } from "./sheets.ts";
import { type Server, serve } from "./site.ts";

/** A figure's file: a path on the disk, or a file of the game with its entry in the manifest. */
export interface Figure {
  readonly path: string;
  readonly spec: Omit<CharacterModelSpec, "url">;
}

export interface Job {
  readonly page: string;
  readonly figures: Readonly<Partial<Record<Actor, Figure>>>;
  readonly pictures: readonly { readonly file: string; readonly sheet: Sheet }[];
  /** Whose numbers to count. */
  readonly reports: readonly Actor[];
  readonly shading: string;
  readonly quality: string;
  readonly captions: boolean;
  readonly ktx2: Ktx2Format | null;
  /** The trial of the torso and the arms from the gait's clips (`?tulow=`, G-2110). */
  readonly bodyTrial?: "klip" | "ugin";
  /** Shots of a film of one figure: every picture goes to `frame` as it comes, a JPEG. */
  readonly film?: { readonly who: Actor; readonly shots: readonly FilmShot[]; readonly frame: (shot: number, picture: number, jpeg: Uint8Array) => void };
}

export interface Outcome {
  readonly pictures: ReadonlyMap<string, Uint8Array>;
  readonly reports: Readonly<Partial<Record<Actor, FigureReport>>>;
  /** Files the engine refused, with its own words. */
  readonly refused: readonly string[];
  /** The engine's other warnings and errors. */
  readonly warnings: readonly string[];
  readonly seconds: Readonly<Record<string, number>>;
}

/** Said by the driver of a machine without a graphics card on every run, and by the loader on every VRoid file. */
const USUAL = /GPU stall due to ReadPixels|Skeleton node is not a common root/;

const bytesOf = (url: string): Uint8Array => Buffer.from(url.slice(url.indexOf(",") + 1), "base64");
/** Pictures of a film asked of the page at once. */
const FILM_PART = 15;

export const runPreview = async (job: Job): Promise<Outcome> => {
  const actors = Object.keys(job.figures) as Actor[];
  const seconds: Record<string, number> = {};
  const timed = async <T>(name: string, work: () => Promise<T>): Promise<T> => {
    const from = performance.now();
    const out = await work();
    seconds[name] = Number(((performance.now() - from) / 1000).toFixed(2));
    return out;
  };
  const server: Server = await serve(job.page, actors.map((a) => job.figures[a]!.path));
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const said: string[] = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on("console", (m) => {
      if ((m.type() === "warning" || m.type() === "error" || m.text().startsWith("[ktx2]")) && !USUAL.test(m.text())) said.push(m.text().slice(0, 400));
    });
    page.on("pageerror", (e) => said.push(`błąd strony: ${e.message}`));
    // The engine takes ASTC when the card has both, and SwiftShader has both.
    if (job.ktx2 === "bc7") {
      await page.addInitScript(() => {
        const own = WebGL2RenderingContext.prototype.getExtension as (this: WebGL2RenderingContext, name: string) => unknown;
        WebGL2RenderingContext.prototype.getExtension = function (this: WebGL2RenderingContext, name: string) {
          return name.includes("astc") ? null : own.call(this, name);
        } as typeof WebGL2RenderingContext.prototype.getExtension;
      });
    }
    await timed("strona", async () => {
      await page.goto(`${server.url}/?quality=${job.quality}&shading=${job.shading}${job.ktx2 ? "&tekstury=ktx2" : ""}${job.bodyTrial ? `&tulow=${job.bodyTrial}` : ""}`);
      await page.waitForFunction(() => window.preview !== undefined, null, { timeout: 60_000 });
    });
    const files = Object.fromEntries(actors.map((a, i) => [a, { ...job.figures[a]!.spec, url: `${server.url}/plik/${i}/${basename(job.figures[a]!.path)}` }]));
    const worn = await timed("modele", () => page.evaluate((f) => window.preview!.load(f), files));
    const missing = actors.filter((a) => !worn[a]);
    const refused = said.filter((s) => s.startsWith("[models]"));
    if (missing.length > 0) {
      const why = refused.length > 0 ? refused : [`bez słowa silnika: ${missing.join(", ")}`];
      return { pictures: new Map(), reports: {}, refused: why, warnings: said.filter((s) => !refused.includes(s)), seconds };
    }
    const pictures = new Map<string, Uint8Array>();
    for (const { file, sheet } of job.pictures) {
      const url = await timed(file, () => page.evaluate(([s, c]) => window.preview!.sheet(s, c), [sheet, job.captions] as const));
      pictures.set(file, bytesOf(url));
    }
    for (const [n, shot] of (job.film?.shots ?? []).entries())
      await timed(shot.name, async () => {
        const all = Math.round(shot.seconds * 30);
        for (let i = 0; i < all; i += FILM_PART) {
          const urls = await page.evaluate(([who, s, from, count]) => window.preview!.film(who, s, from, count), [job.film!.who, shot, i, Math.min(FILM_PART, all - i)] as const);
          urls.forEach((url, k) => job.film!.frame(n, i + k, bytesOf(url)));
        }
      });
    const reports: Partial<Record<Actor, FigureReport>> = {};
    for (const who of job.reports) {
      const json = glbJson(readFileSync(job.figures[who]!.path));
      const report = await timed(`raport ${who}`, () => page.evaluate(([w, l]) => window.preview!.report(w, l), [who, json ? partLabels(json) : {}] as const));
      if (report) reports[who] = report;
    }
    return { pictures, reports, refused: [], warnings: [...new Set(said)], seconds };
  } finally {
    await browser.close();
    server.close();
  }
};
