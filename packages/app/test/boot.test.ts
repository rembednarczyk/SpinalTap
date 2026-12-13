// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { translate } from "@seki/ui";
import { lublinTables, setLublinTables } from "../../sim/src/content/lublin/tile-slot";
import { setTrafficSource, trafficSource } from "../../sim/src/content/lublin/traffic-slot";
import { SETTINGS_KEY } from "../src/settings";
import { type FlakyPort, flakyPort } from "./fixtures/flaky-port";

// The page's boot (`boot.ts`) up to the game's code, which does not load here: `main` is a stub, the port the test's.
vi.mock("../src/main", () => ({}));
vi.mock("../src/map-tiles-fetch", () => ({ fetchTilePort: () => port }));

let port: FlakyPort;
const CITY = lublinTables();
const TRAFFIC = trafficSource();

/** The boot module loaded anew, as a page does; what it set (`bootTiles`) read from the same load. */
const boot = async () => {
  vi.resetModules();
  const booting = import("../src/boot");
  const { bootTiles } = await import("../src/boot-tiles");
  return { booting, bootTiles };
};
/** Waits till the boot made its `n`th request, then lets its wait of `ms` run out. */
const failedThenWait = async (n: number, ms: number) => {
  await vi.waitFor(() => expect(port.asked).toBe(n));
  await vi.advanceTimersByTimeAsync(ms);
};
const retryButton = () => document.querySelector<HTMLButtonElement>("[role=alert] button");

afterEach(() => {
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
