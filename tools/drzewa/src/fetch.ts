import { chromium } from "@playwright/test";
import { existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

/** What to fetch: the page's own link parameters and where the model goes. */
export interface Fetch {
  readonly query: string;
  readonly file: string;
}

const SITE = "https://freetreegenerator.com/?";

/**
 * Exports trees from Free Tree with its own download button, one after another in one browser. Its
 * terms let the exported models into games and ask not to copy the page, its code or its textures:
 * the models stay in the cache, out of the repository, and the game gets only what `shape.ts` measures.
 */
export const fetchTrees = async (wanted: readonly Fetch[], log: (line: string) => void): Promise<void> => {
  const missing = wanted.filter((f) => !existsSync(f.file));
  if (!missing.length) return;
  const proxy = process.env.HTTPS_PROXY;
  const browser = await chromium.launch({
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
    ...(proxy ? { proxy: { server: proxy } } : {}),
  });
  try {
    for (const { query, file } of missing) {
      const from = Date.now();
      // A small window: the page draws its preview without a graphics card, and a large one takes a minute a tree.
      const page = await browser.newPage({ acceptDownloads: true, viewport: { width: 320, height: 240 } });
      await page.goto(SITE + query, { waitUntil: "domcontentloaded", timeout: 60_000 });
      await page.waitForFunction(() => (window as unknown as { floraState?: string }).floraState === "ready", null, { timeout: 120_000 });
      await page.waitForFunction(() => document.querySelector<HTMLButtonElement>("#download")?.disabled === false, null, { timeout: 60_000 });
      const [download] = await Promise.all([page.waitForEvent("download", { timeout: 90_000 }), page.evaluate(() => document.querySelector<HTMLButtonElement>("#download")?.click())]);
      mkdirSync(dirname(file), { recursive: true });
      await download.saveAs(file);
      await page.close();
      log(`${file}  ${((Date.now() - from) / 1000).toFixed(0)} s`);
    }
  } finally {
    await browser.close();
  }
};
