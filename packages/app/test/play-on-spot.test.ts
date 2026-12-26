// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { type CrowdTrialHost, playOnSpot } from "../src/crowd-trial";

/** Where the measurements put the player: their own spot of the Rynek, or the one a run names (`?koszt=karta,ulica`). */

const RYNEK = { x: 531, z: -53, yaw: 1 };
vi.mock("@seki/engine", async (whole) => ({ ...(await whole<object>()), readLibrary: () => ({ places: { spot: RYNEK } }) }));

afterEach(() => vi.unstubAllGlobals());

const placed = async (spot?: typeof RYNEK) => {
  vi.stubGlobal("fetch", async () => ({ arrayBuffer: async () => new ArrayBuffer(0) }));
  const [tilesAt, teleport] = [vi.fn(async () => {}), vi.fn()];
  const debug = { state: () => ({ screen: "playing", clock: "20:00" }), wait: () => {}, tilesAt, teleport, step: () => {} };
  await playOnSpot({ debug, session: { sim: { domain: { preferences: { cameraMode: "TPP" } } } } } as unknown as CrowdTrialHost, spot);
  return [tilesAt.mock.calls, teleport.mock.calls];
};

describe("the measurements' spot", () => {
  it("is the trial's own of the Rynek, or the one named, with the city there loaded first", async () => {
    expect(await placed()).toEqual([[[531, -53]], [[531, -53, 1]]]);
    expect(await placed({ x: 274, z: -81, yaw: 2 })).toEqual([[[274, -81]], [[274, -81, 2]]]);
  });
});
