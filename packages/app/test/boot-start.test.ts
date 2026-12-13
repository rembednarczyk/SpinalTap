// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { BOOT_TEXT } from "@seki/ui/boot-text";
import { MAP_BOOT_AT, openMapTiles } from "@seki/sim/map-tiles";
import { lublinTables, setLublinTables } from "../../sim/src/content/lublin/tile-slot";
import { setTrafficSource, trafficSource } from "../../sim/src/content/lublin/traffic-slot";
import { BOOT_RETRY_MS, bootFailScreen, bootLocale, openAtBoot } from "../src/boot-start";
import { SETTINGS_KEY } from "../src/settings-key";
import { flakyPort } from "./fixtures/flaky-port";

const CITY = lublinTables();
const TRAFFIC = trafficSource();

const screenNode = () => document.querySelector<HTMLElement>("[data-boot=failed]");
const retryButton = () => screenNode()?.querySelector("button") ?? null;

afterEach(() => {
  setLublinTables(CITY);
  setTrafficSource(TRAFFIC);
  document.body.replaceChildren();
  vi.useRealTimers();
});

describe("the boot's tries and its screen (G-1277)", () => {
  it("a port that fails once: asked again after the first wait, the tiles in, no screen", async () => {
    const port = flakyPort((asked) => asked === 1);
    const waits: number[] = [];
    const held = await openAtBoot(() => openMapTiles(port, MAP_BOOT_AT), bootFailScreen(document, "en"), async (ms) => void waits.push(ms));
    expect([port.asked, waits, lublinTables() === held.registry.tables, screenNode()]).toEqual([
      2,
      [BOOT_RETRY_MS[0]],
      true,
      null,
    ]);
  });

  it("a port down for good: the screen in the player's language with its retry, each press one try, the game on once it is back", async () => {
    let up = false;
    const port = flakyPort(() => !up);
    const waits: number[] = [];
    let done = false;
    const opening = openAtBoot(() => openMapTiles(port, MAP_BOOT_AT), bootFailScreen(document, "pl"), async (ms) => void waits.push(ms)).then((held) => {
      done = true;
      return held;
    });
    await vi.waitFor(() => expect(retryButton()?.disabled).toBe(false));
    expect([port.asked, waits, screenNode()?.getAttribute("role"), screenNode()?.textContent]).toEqual([
      BOOT_RETRY_MS.length + 1,
      [...BOOT_RETRY_MS],
      "alert",
      `${BOOT_TEXT.pl["boot.failed"]}map/index.json: HTTP 503${BOOT_TEXT.pl["boot.retry"]}`,
    ]);
    retryButton()?.click();
    await vi.waitFor(() => expect([port.asked, retryButton()?.disabled]).toEqual([BOOT_RETRY_MS.length + 2, false]));
    expect(done).toBe(false);
    up = true;
    retryButton()?.click();
    expect(retryButton()?.disabled).toBe(true);
    const held = await opening;
    expect([port.asked, lublinTables() === held.registry.tables, screenNode()]).toEqual([BOOT_RETRY_MS.length + 3, true, null]);
  });

  it("speaks the saved settings' language, else the game's default", () => {
    const saved = (raw: string | null) => ({ getItem: (k: string) => (k === SETTINGS_KEY ? raw : null) });
    const throwing = {
      getItem: () => {
        throw new Error("blocked");
      },
    };
    expect([bootLocale(saved(JSON.stringify({ locale: "pl" }))), bootLocale(saved("{not json")), bootLocale(saved(null)), bootLocale(throwing), bootLocale(null)]).toEqual([
      "pl",
      "en",
      "en",
      "en",
      "en",
    ]);
    expect(BOOT_TEXT.en["boot.retry"]).not.toBe(BOOT_TEXT.pl["boot.retry"]);
  });
});
