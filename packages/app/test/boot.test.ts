// @vitest-environment jsdom
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { translate } from "@seki/ui";
import { lublinTables, setLublinTables } from "../../sim/src/content/lublin/tile-slot";
import { setTrafficSource, trafficSource } from "../../sim/src/content/lublin/traffic-slot";
import { SETTINGS_KEY } from "../src/settings";
import { type FlakyPort, flakyPort } from "./fixtures/flaky-port";

// The page's boot (`boot.ts`) up to the game's code, which does not load here: the pages' chunks are stubs, the port the test's.
vi.mock("../src/map-tiles-fetch", () => ({ fetchTilePort: () => port }));

/** The pages' chunks loaded, in order. */
const opened: string[] = [];
let port: FlakyPort;
const CITY = lublinTables();
const TRAFFIC = trafficSource();

/** The boot module loaded anew, as a page does; what it set (`bootTiles`) read from the same load. */
const boot = async () => {
  vi.resetModules();
  // Set anew for each boot: a stub is made once, and the test hears of it then.
  vi.doMock("../src/main", () => (opened.push("game"), {}));
  vi.doMock("../src/lublin-preview/preview-main", () => (opened.push("preview"), {}));
  vi.doMock("../src/arena/arena-main", () => (opened.push("arena"), {}));
  const booting = import("../src/boot");
  const { bootTiles } = await import("../src/boot-tiles");
  return { booting, bootTiles };
};
/** Waits till the boot made its `n`th request, then lets its wait of `ms` run out. */
const failedThenWait = async (n: number, ms: number) => {
  await port.request(n);
  expect(port.asked).toBe(n);
  await vi.advanceTimersByTimeAsync(ms);
};
const retryButton = () => document.querySelector<HTMLButtonElement>("[role=alert] button");

afterEach(() => {
  opened.length = 0;
  history.replaceState(null, "", "/");
  setLublinTables(CITY);
  setTrafficSource(TRAFFIC);
  document.body.replaceChildren();
  localStorage.clear();
  vi.useRealTimers();
});

describe("the page's boot when the map's tiles fail (G-1277)", () => {
  it("a request that fails once: the boot asks again after its wait and the game starts, no blank page", async () => {
    port = flakyPort((asked) => asked === 1);
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const { booting, bootTiles } = await boot();
    await failedThenWait(1, 1_000);
    await booting;
    expect([port.asked, bootTiles() !== undefined, retryButton()]).toEqual([2, true, null]);
  });

  it("a port down for good: the screen with a retry in the player's language; pressed once the port is back, the game starts", async () => {
    let up = false;
    port = flakyPort(() => !up);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ locale: "pl" }));
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const { booting, bootTiles } = await boot();
    await failedThenWait(1, 1_000);
    await failedThenWait(2, 4_000);
    await vi.waitFor(() => expect(retryButton()?.textContent).toBe(translate("pl", "boot.retry")));
    expect([port.asked, bootTiles()]).toEqual([3, undefined]);
    up = true;
    retryButton()?.click();
    await booting;
    expect([port.asked, bootTiles() !== undefined, retryButton()]).toEqual([4, true, null]);
  });
});

describe("the pages of the boot (ADR-0144)", () => {
  // The tiles round the boot point for the game; the preview draws every tile, and no session streams them.
  it.each([
    ["/", "game", true],
    ["/?look=kreska", "game", true],
    ["/?lublin-preview", "preview", false],
    ["/?props-gallery=1", "preview", false],
    // The arena's place is off the map: the boot's tiles are enough, none is asked for later.
    ["/?arena=cios", "arena", true],
    ["/?arena", "arena", true],
  ])("%s opens the %s's chunk alone, over its own tiles", async (address, page, streamed) => {
    history.replaceState(null, "", address);
    port = flakyPort(() => false);
    const { booting, bootTiles } = await boot();
    await booting;
    await vi.waitFor(() => expect(opened).toEqual([page]));
    expect(bootTiles() !== undefined).toBe(streamed);
    // The quay's tile, far off the boot point (`MAP_BOOT_AT`).
    const quay = lublinTables().chunks.find((c) => c.id.startsWith("nabrzeze"))!;
    expect(lublinTables().holdsChunk!(quay.id)).toBe(!streamed);
  });
});

it("the arena's code is asked for by the boot alone, on its address (ADR-0144)", () => {
  const src = join(import.meta.dirname, "../src");
  const asking = readdirSync(src, { recursive: true, encoding: "utf8" }).filter((f) => /\.tsx?$/.test(f) && !f.startsWith("arena/") && /["'][^"']*\/arena\//.test(readFileSync(join(src, f), "utf8")));
  expect(asking).toEqual(["boot.ts"]);
  expect(readFileSync(join(src, "boot.ts"), "utf8").match(/.*\/arena\/.*/g)).toEqual([expect.stringContaining('() => import("./arena/arena-main")')]);
});
