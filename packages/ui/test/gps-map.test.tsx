// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GameUi, type MapVm, type UiIntents, type UiState, createUiStore, patchUi } from "../src";
import { pointAt } from "../src/citymap/use-map-view";

/** The GPS on the maps (ADR-0106): the route and the waypoint on the minimap, a tap on the map tab puts the waypoint or takes it away. */

afterEach(cleanup);

const map: MapVm = { bounds: { x: 0, z: 0, w: 400, d: 400 }, blocks: [], streets: [] };

const mount = (state: Partial<UiState>) => {
  const intents = { setWaypoint: vi.fn(), clearWaypoint: vi.fn() };
  const all = new Proxy(intents, { get: (t, k) => (k in t ? t[k as keyof typeof t] : vi.fn()) }) as unknown as UiIntents;
  const store = createUiStore({ map, mapPlayer: { x: 0, z: 0, yaw: 0 }, ...state });
  render(<GameUi store={store} intents={all} />);
  return { store, intents };
};

/** The map tab's SVG in a 420-pixel box, so a pixel is a metre at the default 420 m view. */
const mapSvg = () => {
  const svg = screen.getByTestId("city-map").querySelector("svg") as SVGSVGElement;
  svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: 420, height: 420, right: 420, bottom: 420, x: 0, y: 0, toJSON: () => ({}) });
  return svg;
};

const tap = (el: Element, x: number, y: number, drag = 0) => {
  fireEvent.pointerDown(el, { pointerId: 1, clientX: x, clientY: y });
  if (drag > 0) fireEvent.pointerMove(el, { pointerId: 1, clientX: x + drag, clientY: y });
  fireEvent.pointerUp(el, { pointerId: 1, clientX: x + drag, clientY: y });
};

describe("the GPS route on the minimap (ADR-0106)", () => {
  it("draws the route, the waypoint and the metres left; nothing without a route", () => {
    const { store } = mount({ screen: "playing" });
    expect(screen.queryByTestId("minimap-route")).toBeNull();
    expect(screen.queryByTestId("minimap-route-length")).toBeNull();
    act(() => patchUi(store, { mapRoute: { points: [0, 0, 10, 0, 10, 40], length: 50, to: "waypoint" }, mapWaypoint: { x: 10, z: 40 } }));
    expect(screen.getByTestId("minimap-route").getAttribute("points")).toBe("0.0,0.0 10.0,0.0 10.0,-40.0");
    expect(screen.getByTestId("minimap-route-length").textContent).toBe("50 m");
    // 40 m north is past the minimap's 32 m: the pin sits on the edge.
    expect(screen.getByTestId("minimap-waypoint").classList.contains("minimap__marker--edge")).toBe(true);
    act(() => patchUi(store, { mapRoute: { points: [0, 0, 1200, 0], length: 1240, to: "quest" } }));
    expect(screen.getByTestId("minimap-route-length").textContent).toBe("1.2 km");
    expect(screen.queryByTestId("minimap-route-metro")).toBeNull();
  });

  it("draws a metro ride (stage 2): M rings at both stations, the walk after it, the station to ride to under the metres", () => {
    const { store } = mount({ screen: "playing" });
    const metro = { from: "Brama Krakowska", to: "Nabrzeże Bystrzycy", then: [2527, 380, 2560, 380] };
    act(() => patchUi(store, { mapRoute: { points: [0, 0, 10, 0], length: 1240, to: "waypoint", metro } }));
    expect(screen.getByTestId("minimap-route").getAttribute("points")).toBe("0.0,0.0 10.0,0.0");
    expect(screen.getByTestId("minimap-route-then").getAttribute("points")).toBe("2527.0,-380.0 2560.0,-380.0");
    const rings = screen.getByTestId("minimap-route-metro").querySelectorAll(".gps-transfer");
    expect([...rings].map((g) => g.getAttribute("transform")?.split(" scale")[0])).toEqual(["translate(10.0 0.0)", "translate(2527.0 -380.0)"]);
    expect(screen.getByTestId("minimap-route-metro").querySelector("title")?.textContent).toBe("Change to the metro: Brama Krakowska → Nabrzeże Bystrzycy");
    expect(screen.getByTestId("minimap-route-length").textContent).toBe("1.2 kmmetro → Nabrzeże Bystrzycy");
    expect(screen.getByTestId("minimap-route-metro-to").textContent).toBe("metro → Nabrzeże Bystrzycy");
  });
});

describe("the waypoint on the map tab (ADR-0106)", () => {
  it("finds the world point under a tap: the view's centre in the box's middle, north up", () => {
    const box = { left: 100, top: 50, width: 600, height: 400 };
    expect(pointAt({ x: 10, z: 20, span: 400 }, box, 400, 250)).toEqual({ x: 10, z: 20 });
    // The shorter side (400 px) spans 400 m: a pixel right is a metre east, a pixel down a metre south.
    expect(pointAt({ x: 10, z: 20, span: 400 }, box, 500, 300)).toEqual({ x: 110, z: -30 });
  });

  it("puts the waypoint where the map is tapped, and not at the end of a drag", () => {
    const { intents } = mount({ screen: "playing", characterTab: "map" });
    const svg = mapSvg();
    tap(svg, 260, 110);
    expect(intents.setWaypoint).toHaveBeenCalledWith(50, 100);
    tap(svg, 260, 110, 40);
    expect(intents.setWaypoint).toHaveBeenCalledTimes(1);
  });

  it("takes the waypoint away with a tap on it or the button, and draws it and the route", () => {
    const { intents } = mount({ screen: "playing", characterTab: "map", mapWaypoint: { x: 50, z: 100 }, mapRoute: { points: [0, 0, 50, 100], length: 110, to: "waypoint" } });
    expect(screen.getByTestId("citymap-waypoint")).toBeTruthy();
    expect(screen.getByTestId("citymap-route")).toBeTruthy();
    tap(mapSvg(), 263, 108);
    expect(intents.clearWaypoint).toHaveBeenCalledTimes(1);
    expect(intents.setWaypoint).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId("citymap-clear-waypoint"));
    expect(intents.clearWaypoint).toHaveBeenCalledTimes(2);
  });

  it("draws the route's metro ride on the map tab too (stage 2), and none without one", () => {
    const { store } = mount({ screen: "playing", characterTab: "map", mapRoute: { points: [0, 0, 50, 100], length: 110, to: "waypoint" } });
    expect(screen.queryByTestId("citymap-route-metro")).toBeNull();
    act(() => patchUi(store, { mapRoute: { points: [0, 0, 50, 100], length: 400, to: "quest", metro: { from: "Plac Litewski", to: "Nabrzeże Bystrzycy", then: [300, 0, 350, 20] } } }));
    expect(screen.getByTestId("citymap-route-then").getAttribute("points")).toBe("300.0,0.0 350.0,-20.0");
    expect(screen.getByTestId("citymap-route-then").classList.contains("citymap__route--quest")).toBe(true);
    expect(screen.getByTestId("citymap-route-metro").querySelectorAll(".gps-transfer")).toHaveLength(2);
  });
});
