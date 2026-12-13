import { DEFAULT_LOCALE, type Locale, isLocale } from "@seki/core";
import { BOOT_TEXT } from "@seki/ui/boot-text";
import { SETTINGS_KEY } from "./settings-key";

/**
 * The boot's own waits before it asks for the map's tiles again (ms, G-1277): one request that failed (a dropped
 * connection, a server's 503, the port's silence of `TILE_IDLE_MS`) is asked for again, as the game's stream does
 * after the start (`TILE_RETRY_FRAMES`), and only after the last the page says so.
 */
export const BOOT_RETRY_MS: readonly number[] = [1_000, 4_000];

/** The page's word when the tiles did not come: the screen with its retry. */
export interface BootFailScreen {
  /** The tiles did not come (`error`): the screen with the retry, resolved when the player asks again. */
  failed(error: unknown): Promise<void>;
  /** The tiles came: the screen goes, if it was shown. */
  close(): void;
}

/**
 * `open` (the tiles round the boot point, ADR-0115 B3c6d3b) with the boot's tries (G-1277): asked again after each wait
 * of `BOOT_RETRY_MS`, then the screen with a retry, asked once more for each press, until they come. Before, the first
 * failure stopped the page's module, so the game never loaded and the page stayed blank, without a word.
 */
export const openAtBoot = async <T>(open: () => Promise<T>, screen: BootFailScreen, wait: (ms: number) => Promise<void>): Promise<T> => {
  let error: unknown;
  for (const ms of [...BOOT_RETRY_MS, undefined]) {
    try {
      return await open();
    } catch (e) {
      error = e;
    }
    if (ms !== undefined) await wait(ms);
  }
  for (;;) {
    await screen.failed(error);
    try {
      const got = await open();
      screen.close();
      return got;
    } catch (e) {
      error = e;
    }
  }
};

/** The language the player chose (the saved settings'), else the game's default; storage that throws counts as none. */
export const bootLocale = (storage: { getItem(key: string): string | null } | null): Locale => {
  try {
    const saved = (JSON.parse(storage?.getItem(SETTINGS_KEY) ?? "null") as { locale?: unknown } | null)?.locale;
    return isLocale(saved) ? saved : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
};

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/**
 * The screen of the boot whose tiles did not come, on the page itself: the game's interface is not loaded yet. The
 * message, what failed (for a report) and the retry, which waits for the try it asked for.
 */
export const bootFailScreen = (doc: Document, locale: Locale): BootFailScreen => {
  const text = BOOT_TEXT[locale];
  let shown: { root: HTMLElement; detail: HTMLElement; retry: HTMLButtonElement } | undefined;
  const build = () => {
    const root = doc.createElement("div");
    root.setAttribute("role", "alert");
    root.dataset.boot = "failed";
    root.style.cssText =
      "position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1em;padding:2em;" +
      "background:#05080c;color:#d8e4ea;font:16px system-ui,sans-serif;text-align:center";
    const said = doc.createElement("p");
    said.textContent = text["boot.failed"];
    const detail = doc.createElement("small");
    detail.style.opacity = "0.6";
    const retry = doc.createElement("button");
    retry.type = "button";
    retry.textContent = text["boot.retry"];
    retry.style.cssText = "font:inherit;padding:0.5em 1.5em;color:inherit;background:#13202a;border:1px solid #3a5566;border-radius:4px";
    root.append(said, detail, retry);
    doc.body.append(root);
    return { root, detail, retry };
  };
  return {
    failed: (error) => {
      shown ??= build();
      const { detail, retry } = shown;
      detail.textContent = messageOf(error);
      retry.disabled = false;
      retry.focus();
      return new Promise((resolve) => {
        retry.onclick = () => {
          retry.disabled = true;
          resolve();
        };
      });
    },
    close: () => {
      shown?.root.remove();
      shown = undefined;
    },
  };
};
