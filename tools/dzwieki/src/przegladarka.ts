/** The generator run in Chromium: the same sounds as Node's, to compare bit by bit (ADR-0146). */
import { createHash } from "node:crypto";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import { build } from "vite";
import { type Revs, SOUNDS } from "./zestaw";

export const hashOf = (x: Float32Array): string => createHash("sha256").update(new Uint8Array(x.buffer, x.byteOffset, x.byteLength)).digest("hex");

interface Page {
  readonly Dzwieki: { make(name: string, revs: Revs): Float32Array; bytesOf(x: Float32Array): string };
}

/** The sounds' module as one script with a global `Dzwieki`. */
const bundle = async (): Promise<string> => {
  const made = await build({
    configFile: false,
    logLevel: "error",
    publicDir: false,
    build: { write: false, minify: false, target: "es2022", lib: { entry: join(import.meta.dirname, "zestaw.ts"), formats: ["iife"], name: "Dzwieki" } },
  });
  const first = Array.isArray(made) ? made[0] : made;
  if (!first || !("output" in first)) throw new Error("vite nie zbudował generatora");
  return first.output[0].code;
};

/** SHA-256 of every sound as Chromium makes it, and the browser's version. */
export const browserHashes = async (revs: Revs): Promise<{ version: string; hashes: Record<string, string> }> => {
  const code = await bundle();
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.addScriptTag({ content: code });
    const hashes: Record<string, string> = {};
    for (const name of SOUNDS) {
      const text = await page.evaluate(([n, r]) => {
        const { make, bytesOf } = (globalThis as unknown as Page).Dzwieki;
        return bytesOf(make(n, r));
      }, [name, revs] as const);
      hashes[name] = createHash("sha256").update(Buffer.from(text, "base64")).digest("hex");
    }
    return { version: browser.version(), hashes };
  } finally {
    await browser.close();
  }
};
