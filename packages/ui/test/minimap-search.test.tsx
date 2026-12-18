// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { type MapVm, type UiIntents, type UiState, createUiStore, patchUi } from "../src";
import { Minimap } from "../src/hud/minimap";
import { UiContext } from "../src/use-ui";

/*
 * Tessen's search circle on the minimap (ADR-0116 stage 6d): 150 m round the last known position in
 * world metres, so it scales with the minimap's zoom; none without a search.
 */

const MAP: MapVm = { bounds: { x: 0, z: 0, w: 2000, d: 2000 }, blocks: [], streets: [] };

const mount = (state: Partial<UiState>) => {
  const store = createUiStore({ screen: "playing", map: MAP, mapPlayer: { x: 0, z: 0, yaw: 0 }, ...state });
  render(
    <UiContext.Provider value={{ store, intents: {} as UiIntents }}>
      <Minimap />
    </UiContext.Provider>,
  );
  return store;
};

afterEach(cleanup);

describe("search circle on the minimap (ADR-0116 stage 6d)", () => {
  it("draws 150 m round the last known position in world metres, and goes with the search", () => {
    const store = mount({ searchArea: { x: 40, z: -12.5, radius: 150 } });
    const circle = screen.getByTestId("minimap-search");
    expect(circle.getAttribute("cx")).toBe("40");
    // Map space: y = -z, north up.
    expect(circle.getAttribute("cy")).toBe("12.5");
    expect(circle.getAttribute("r")).toBe("150");
    // Under the world's zoom: the rim keeps its width on screen.
    act(() => patchUi(store, { mapZoom: 1.6 }));
    expect(Number(screen.getByTestId("minimap-search").getAttribute("stroke-width"))).toBeCloseTo(0.6 * 1.6);
    act(() => patchUi(store, { searchArea: null }));
    expect(screen.queryByTestId("minimap-search")).toBeNull();
  });

  it("draws none without a search", () => {
    mount({ lastKnown: { x: 5, z: 5 } });
    expect(screen.queryByTestId("minimap-search")).toBeNull();
    expect(screen.getByTestId("minimap-last-known")).not.toBeNull();
  });
});
