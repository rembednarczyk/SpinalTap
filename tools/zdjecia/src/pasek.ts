/** The strips of the arena (ADR-0144): the page `?arena=<situation>` of a built game, and its pictures side by side in one PNG. */
import { chromium, type Page } from "@playwright/test";
import { LAUNCH_ARGS, serve, START_MS, type Game } from "./game.ts";

/** What an order of strips asks for. */
export interface StripOrder {
  readonly situations: readonly string[];
  readonly params: string;
  readonly hour: number;
  /** The page's window; a situation's picture is as wide of it as its figures need. */
  readonly size: readonly [number, number];
}

/** The part of `window.__arena` (`packages/app/src/arena/arena-main.ts`) used here. */
interface Arena {
  ready: boolean;
  aspect(name: string): number;
  open(name: string, options: { hour: number }): Promise<readonly { seconds: number; act: string }[]>;
  shoot(frame: number, view: string): string;
}
type Win = { __arena?: Arena };

/** The cameras by their names on the page and on the strip. */
export const STRIP_VIEWS = [["bok", "z boku"], ["przod", "z przodu"]] as const;
export const STRIP_SIZE = [480, 480] as const;

/** Opens the arena of the built game in `dist` with the situation `first` at its start. */
export const openArena = async (dist: string, params: string, first: string, [width, height]: readonly [number, number], say: (line: string) => void = console.log): Promise<Game> => {
  const site = await serve(dist);
  const browser = await chromium.launch({ args: LAUNCH_ARGS });
  const stop = async (): Promise<void> => {
    await browser.close();
    site.stop();
  };
  try {
    const page = await browser.newPage({ viewport: { width, height } });
    const from = Date.now();
    // An error before the page is ready ends its start: nothing would come of the wait.
    const broken = new Promise<never>((_, fail) => page.on("pageerror", (e) => (say(`[błąd strony] ${e.message}`), fail(e))));
    broken.catch(() => {});
    await page.goto(`${site.url}?arena=${encodeURIComponent(first)}${params ? `&${params}` : ""}`);
    await Promise.race([page.waitForFunction(() => (window as unknown as Win).__arena?.ready === true, null, { timeout: START_MS }), broken]);
    return { page, seconds: Math.round((Date.now() - from) / 1000), stop };
  } catch (e) {
    await stop();
    throw e;
  }
};

export const captionOf = (f: { readonly seconds: number; readonly act: string }): string => `${f.seconds.toFixed(2).replace(".", ",")} s  ${f.act}`;

/** A situation played from its start at the hour: every moment of it from the side and from the front, one PNG. */
export const strip = async (page: Page, situation: string, hour: number): Promise<Buffer> => {
  const { frames, aspect } = await page.evaluate(async ({ situation, hour }) => {
    const arena = (window as unknown as { __arena: Arena }).__arena;
    return { frames: await arena.open(situation, { hour }), aspect: arena.aspect(situation) };
  }, { situation, hour });
  const rows: string[][] = STRIP_VIEWS.map(() => []);
  for (let i = 0; i < frames.length; i++)
    for (const [r, [view]] of STRIP_VIEWS.entries()) rows[r]!.push(await page.evaluate(({ i, view }) => (window as unknown as { __arena: Arena }).__arena.shoot(i, view), { i, view }));
  const png = await page.evaluate(
    async ({ rows, captions, title, names, aspect }) => {
      const load = async (url: string): Promise<ImageBitmap> => createImageBitmap(await (await fetch(url)).blob());
      const pictures = await Promise.all(rows.map((r) => Promise.all(r.map(load))));
      const [HEAD, LINE, GAP] = [30, 26, 4];
      const { width, height: h } = pictures[0]![0]!;
      const w = Math.min(width, Math.round(h * aspect));
      const canvas = document.createElement("canvas");
      canvas.width = captions.length * (w + GAP) - GAP;
      canvas.height = HEAD + LINE + pictures.length * (h + GAP) - GAP;
      const g = canvas.getContext("2d")!;
      g.fillStyle = "#111";
      g.fillRect(0, 0, canvas.width, canvas.height);
      g.fillStyle = "#fff";
      g.textBaseline = "middle";
      g.font = "bold 18px sans-serif";
      g.fillText(title, 8, HEAD / 2);
      g.font = "16px sans-serif";
      captions.forEach((c, i) => g.fillText(c, i * (w + GAP) + 8, HEAD + LINE / 2, w - 16));
      pictures.forEach((r, y) => {
        const top = HEAD + LINE + y * (h + GAP);
        r.forEach((p, i) => g.drawImage(p, Math.floor((width - w) / 2), 0, w, h, i * (w + GAP), top, w, h));
        g.fillStyle = "#000a";
        g.fillRect(0, top, 84, 24);
        g.fillStyle = "#fff";
        g.fillText(names[y]!, 8, top + 12);
      });
      return canvas.toDataURL("image/png");
    },
    { rows, captions: frames.map(captionOf), aspect, title: `arena: ${situation}, godz. ${hour}`, names: STRIP_VIEWS.map(([, name]) => name) },
  );
  return Buffer.from(png.slice(png.indexOf(",") + 1), "base64");
};
