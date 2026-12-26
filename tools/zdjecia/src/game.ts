/**
 * The built game in a browser without a graphics card, stopped at an hour, and its pictures from any
 * camera. Agents' own scripts import this file by `process.env.ZDJECIA_LIB`.
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join, normalize } from "node:path";
import { chromium, type Page } from "@playwright/test";
import type { Camera } from "./spec.ts";

export { chromium };
export { cameraNamed } from "./spec.ts";
export { openArena, strip } from "./pasek.ts";

const TYPES: Readonly<Record<string, string>> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json" };

/**
 * The design's cameras have an angle and a lens shift that `__seki.view` does not know. The server
 * puts them into the projection of the built game's „main-camera” on the way to the browser; the
 * file on the disk stays as it is.
 */
const FIND = "getProjectionMatrix(t){if(this._doNotComputeProjectionMatrix";
const PUT = 'getProjectionMatrix(t){const k=this.name==="main-camera";if(k)globalThis.__kamera=this;const g=k?globalThis.__kadr:null;if(!g)return this.__rzut(t);this.fov=g.fov;const m=this.__rzut(t),a=m.m;a[9]=-2*g.przes;m.markAsUpdated&&m.__k!==m.updateFlag&&(m.markAsUpdated(),m.__k=m.updateFlag);return m}__rzut(t){if(this._doNotComputeProjectionMatrix';

export interface Site {
  readonly url: string;
  /** Whether the camera's file was asked for and held the place to change. */
  readonly wired: () => boolean;
  readonly stop: () => void;
}

/** Serves a built game's folder on a free port of this machine. */
export const serve = async (dist: string): Promise<Site> => {
  let wired = false;
  const server = createServer((rq, rs) => {
    const path = normalize(decodeURIComponent(new URL(rq.url ?? "/", "http://x").pathname));
    const file = join(dist, path === "/" ? "index.html" : path);
    if (!file.startsWith(join(dist, "/")) || !existsSync(file) || !statSync(file).isFile()) {
      rs.writeHead(404).end();
      return;
    }
    let data = readFileSync(file);
    if (file.endsWith(".js") && data.includes(FIND)) {
      data = Buffer.from(data.toString().replace(FIND, PUT));
      wired = true;
    }
    rs.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" }).end(data);
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  return { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/`, wired: () => wired, stop: () => server.close() };
};

/** The part of `window.__seki` (`packages/app/src/debug-api.ts`) used here. */
interface Hooks {
  state(): { screen: string };
  setPaused(on: boolean): void;
  simClock(on: boolean): void;
  step(n: number, input?: { toggleCamera: boolean }): void;
  jump(to: { clock?: { seconds: number } }): void;
  tilesAt(x: number, z: number): Promise<void>;
  teleport(x: number, z: number, yaw: number): void;
  view(eye: unknown, at: unknown): void;
  frames(): number;
  citySettled(): boolean;
  modelsLoading(): number;
  capture(): Promise<string>;
}
export type Win = { __seki: Hooks; __kadr: { fov: number; przes: number } | null; __stand?: { x: number; z: number } };

export const LAUNCH_ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required", "--disable-gpu-watchdog"];
export const START_MS = 300_000;
/** The city around a new place loads in seconds; past this it never will. */
const SETTLE_MS = 240_000;

export interface Game {
  readonly page: Page;
  readonly seconds: number;
  readonly stop: () => Promise<void>;
}

/** The jump goes through the loading screen, which also lets a fixed camera go. */
export const setHour = async (page: Page, hour: number): Promise<void> => {
  await page.evaluate((seconds) => (window as unknown as Win).__seki.jump({ clock: { seconds } }), hour * 3600);
  await page.waitForFunction(() => (window as unknown as Win).__seki.state().screen === "playing", null, { timeout: START_MS });
};

/** A new game in TPP, stopped at the hour. */
export const openGame = async (dist: string, params: string, hour: number, [width, height]: readonly [number, number], say: (line: string) => void = console.log): Promise<Game> => {
  const site = await serve(dist);
  const browser = await chromium.launch({ args: LAUNCH_ARGS });
  const stop = async (): Promise<void> => {
    await browser.close();
    site.stop();
  };
  try {
    const page = await browser.newPage({ viewport: { width, height } });
    page.on("pageerror", (e) => say(`[błąd strony] ${e.message}`));
    const from = Date.now();
    await page.goto(`${site.url}?seed=3${params ? `&${params}` : ""}`);
    await page.evaluate(async (limit) => {
      const end = performance.now() + limit;
      for (const name of ["New Game", "Start"])
        for (;;) {
          const b = [...document.querySelectorAll<HTMLButtonElement>('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === name && !x.disabled);
          if (b) {
            b.click();
            break;
          }
          if (performance.now() > end) throw new Error(`brak przycisku ${name}`);
          await new Promise((r) => setTimeout(r, 50));
        }
    }, START_MS);
    await page.waitForFunction(() => (window as unknown as Partial<Win>).__seki?.state().screen === "playing", null, { timeout: START_MS });
    await page.evaluate(() => {
      const s = (window as unknown as Win).__seki;
      s.setPaused(true);
      s.simClock(true);
      s.step(1, { toggleCamera: true });
    });
    await setHour(page, hour);
    if (!site.wired()) throw new Error("kamera nie jest wpięta: wzorzec getProjectionMatrix nie pasuje do tego wydania Babylona (tools/zdjecia/src/game.ts)");
    return { page, seconds: Math.round((Date.now() - from) / 1000), stop };
  } catch (e) {
    await stop();
    throw e;
  }
};

/** Where Seki stands for a camera: her own place, or 14 m behind the eye. */
export const standOf = (c: Camera): { x: number; z: number; yaw: number } => {
  if (c.seki) return c.seki;
  const [dx, dz] = [c.at.x - c.eye.x, c.at.z - c.eye.z];
  const d = Math.hypot(dx, dz) || 1;
  return { x: c.eye.x - (dx / d) * 14, z: c.eye.z - (dz / d) * 14, yaw: 0 };
};

/**
 * Farther than this from the last stand, metres, the city round the new one is loaded as after a save:
 * all of it at once. A walk brings it in two pieces a frame, and `citySettled` counts only those already in.
 */
const RELOAD_M = 100;

/** One picture, a PNG, once the city and the models around the camera are there. */
export const shoot = async (page: Page, camera: Camera): Promise<Buffer> => {
  const png = await page.evaluate(
    async ({ c, stand, limit, reload }) => {
      const w = window as unknown as Win;
      const s = w.__seki;
      const last = w.__stand;
      const far = !last || Math.hypot(last.x - stand.x, last.z - stand.z) > reload;
      if (far) await s.tilesAt(stand.x, stand.z);
      s.teleport(stand.x, stand.z, stand.yaw);
      s.step(1);
      const end = performance.now() + limit;
      if (far) {
        s.jump({});
        // The tiles not in yet come behind the loading screen, and the screen's change lets the fixed camera go.
        while (s.state().screen !== "playing") {
          if (performance.now() > end) throw new Error(`kafle miasta nie doszły w ${limit / 1000} s`);
          await new Promise((r) => requestAnimationFrame(r));
        }
      }
      w.__stand = { x: stand.x, z: stand.z };
      w.__kadr = c.fov === null ? null : { fov: (c.fov * Math.PI) / 180, przes: c.shift };
      s.view(c.eye, c.at);
      const from = s.frames();
      while (!(s.frames() > from + 1 && s.citySettled() && s.modelsLoading() === 0)) {
        if (performance.now() > end) throw new Error(`miasto nie doczytało się w ${limit / 1000} s (modele w drodze: ${s.modelsLoading()})`);
        await new Promise((r) => requestAnimationFrame(r));
      }
      return s.capture();
    },
    { c: camera, stand: standOf(camera), limit: SETTLE_MS, reload: RELOAD_M },
  );
  return Buffer.from(png.slice(png.indexOf(",") + 1), "base64");
};
