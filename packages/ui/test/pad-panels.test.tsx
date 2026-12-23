// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { type InventoryState, SHOPS, type StockEntry, addInstance, addStack, shopTerms, stockPrice } from "@seki/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GameUi, type MapVm, type TradeItemVm, type UiIntents, type UiState, createUiStore, patchUi } from "../src";
import { armedKit } from "../../core/test/armed-kit";
import { METRO_LAYER, kioskVm } from "./metro-fixture";

/**
 * The pad in the inventory, the shop, the loot and the metro kiosk (ADR-0107 stage 3): its keys
 * come to the window as untrusted `keydown`s; the arrows walk each panel, A (Enter) presses, B
 * (Escape) leaves, and left and right step a quantity between 1 and its limit.
 */

const intents = (): UiIntents & Record<string, ReturnType<typeof vi.fn>> => {
  const spies: Record<string | symbol, ReturnType<typeof vi.fn>> = {};
  return new Proxy(spies, { get: (t, k) => (t[k] ??= vi.fn()) }) as UiIntents & Record<string, ReturnType<typeof vi.fn>>;
};

const mount = (state: Partial<UiState>) => {
  const store = createUiStore({ screen: "playing", ...state });
  const i = intents();
  render(<GameUi store={store} intents={i} />);
  return { store, i };
};

/** A key as the app sends the pad's: on the window, untrusted. */
const press = (code: string) => act(() => void window.dispatchEvent(new KeyboardEvent("keydown", { key: code, code, bubbles: true, cancelable: true })));

/** Presses `code` until the focus is on what `found` wants (at most `limit` times). */
const walkTo = (code: string, found: (el: Element | null) => boolean, limit = 40): void => {
  for (let n = 0; n < limit && !found(document.activeElement); n++) press(code);
  expect(found(document.activeElement)).toBe(true);
};

const focusedValue = () => Number((document.activeElement as HTMLInputElement).value);

afterEach(cleanup);

const SCRAP: TradeItemVm = { key: "scrap", ref: { stack: "scrap" }, defId: "scrap", name: "Złom elektroniczny", category: "junk", rarity: null, qty: 3, condition: null, inUse: false };
const PARTS: TradeItemVm = { ...SCRAP, key: "weapon_parts", ref: { stack: "weapon_parts" }, defId: "weapon_parts", name: "Części broni", qty: 1 };

describe("the pad at a shop counter", () => {
  it("walks to the Sell tab, steps the quantity between 1 and the stack, sells it with A and leaves with B", () => {
    const { i } = mount({ shopOpen: true, shopId: "oyaji", eddies: 1000, trade: { items: [SCRAP, PARTS], capacity: 24, freeCells: 20, weaponParts: 1 } });
    press("ArrowDown");
    expect(document.activeElement).toBe(screen.getByTestId("shop-tab-buy"));
    press("ArrowRight");
    expect(document.activeElement).toBe(screen.getByTestId("shop-tab-sell"));
    press("Enter");
    expect(screen.getByTestId("shop-tab-sell").getAttribute("aria-selected")).toBe("true");
    // A quantity only where more than one can go.
    const [scrap, parts] = screen.getAllByTestId("shop-sell-line");
    expect(within(parts!).queryByTestId("shop-qty")).toBeNull();
    walkTo("ArrowDown", (el) => el === within(scrap!).getByTestId("shop-qty"));
    const slider = document.activeElement as HTMLInputElement;
    expect([slider.min, slider.max]).toEqual(["1", "3"]);
    press("ArrowLeft");
    expect(focusedValue()).toBe(1);
    press("ArrowRight");
    press("ArrowRight");
    expect(focusedValue()).toBe(3);
    press("ArrowRight");
    expect(focusedValue()).toBe(3);
    press("ArrowLeft");
    expect(focusedValue()).toBe(2);
    press("ArrowDown");
    expect(document.activeElement?.textContent).toBe("Sell 2 · 24\u00a0zł");
    press("Enter");
    expect(i.sellItem).toHaveBeenCalledWith({ stack: "scrap" }, 2);
    press("Escape");
    expect(i.closeShop).toHaveBeenCalledTimes(1);
  });

  it("buys as many as the money pays for, from 1 up, and one more when it pays for one more", () => {
    const entry: StockEntry = { kind: "stack", item: "ramen" };
    const store = createUiStore({});
    const price = stockPrice(entry, shopTerms(store.getState().reputation[SHOPS.yatai.owner]), store.getState().level);
    const { i, store: live } = mount({ shopOpen: true, shopId: "yatai", eddies: 4 * price - 1, trade: { items: [], capacity: 24, freeCells: 20, weaponParts: 0 } });
    const offer = screen.getByTestId("stock-ramen");
    walkTo("ArrowDown", (el) => el === within(offer).getByTestId("shop-qty"));
    press("ArrowLeft");
    expect(focusedValue()).toBe(1);
    for (let n = 0; n < 4; n++) press("ArrowRight");
    expect(focusedValue()).toBe(3);
    act(() => patchUi(live, { eddies: 4 * price }));
    press("ArrowRight");
    expect(focusedValue()).toBe(4);
    press("ArrowDown");
    press("Enter");
    expect(i.buyItem).toHaveBeenCalledTimes(4);
    expect(i.buyItem).toHaveBeenCalledWith("ramen");
    // The money spent: the quantity drops to what is left to pay for, and to none at one piece.
    act(() => patchUi(live, { eddies: 2 * price }));
    expect(within(offer).getByTestId("shop-qty-value").textContent).toBe("2");
    act(() => patchUi(live, { eddies: price }));
    expect(within(offer).queryByTestId("shop-qty")).toBeNull();
    expect(within(offer).getByRole("button").textContent).toMatch(/^Buy · /);
  });

  it("buys ammo up to the boxes the pouch still takes, not what the money pays for", () => {
    // .44: a box of 6, the pouch holds 48 (AMMO_CATALOG); 36 in it take two boxes, 42 one, 43 none.
    const { store: live } = mount({ shopOpen: true, shopId: "oyaji", eddies: 1_000_000, ammo: { "44": 36 }, trade: { items: [], capacity: 24, freeCells: 20, weaponParts: 0 } });
    const offer = screen.getByTestId("stock-44");
    walkTo("ArrowDown", (el) => el === within(offer).getByTestId("shop-qty"));
    for (let n = 0; n < 5; n++) press("ArrowRight");
    expect(focusedValue()).toBe(2);
    act(() => patchUi(live, { ammo: { "44": 37 } }));
    expect(within(offer).queryByTestId("shop-qty")).toBeNull();
    expect((within(offer).getByRole("button") as HTMLButtonElement).disabled).toBe(false);
    act(() => patchUi(live, { ammo: { "44": 43 } }));
    expect((within(offer).getByRole("button") as HTMLButtonElement).disabled).toBe(true);
  });
});

const LOOT = {
  key: "loot:guard",
  owner: "ganger" as const,
  lines: [
    { index: 0, kind: "eddies" as const, label: "zł", qty: 17, rarity: null },
    { index: 1, kind: "ammo" as const, label: "9 mm", qty: 9, rarity: null },
  ],
};

describe("the pad over a searched bag", () => {
  it("walks the lines, takes one with A and leaves with B", () => {
    const { i } = mount({ loot: LOOT });
    press("ArrowDown");
    expect(document.activeElement?.textContent).toBe("Take");
    press("ArrowDown");
    press("Enter");
    expect(i.takeLoot).toHaveBeenCalledWith(1);
    press("Escape");
    expect(i.closeLoot).toHaveBeenCalledTimes(1);
  });
});

const MAP: MapVm = { bounds: { x: 1200, z: 150, w: 3000, d: 800 }, blocks: [], streets: [], metro: METRO_LAYER };

describe("the pad at the metro kiosk", () => {
  it("chooses with the arrows, brings A to the ticket and buys it with the second A, and leaves with B", () => {
    const { i, store } = mount({ map: MAP, eddies: 500, metroMap: kioskVm("shinsekai") });
    press("ArrowDown");
    expect(i.selectMetroStop).toHaveBeenCalledWith("kanal");
    // A with no destination chosen does nothing.
    press("Enter");
    expect(document.activeElement).not.toBe(screen.getByTestId("metro-buy"));
    act(() => patchUi(store, { metroMap: kioskVm("shinsekai", "kanal") }));
    press("Enter");
    expect(document.activeElement).toBe(screen.getByTestId("metro-buy"));
    expect(i.buyMetroTicket).not.toHaveBeenCalled();
    press("Enter");
    expect(i.buyMetroTicket).toHaveBeenCalledTimes(1);
    press("Escape");
    expect(i.closeMetro).toHaveBeenCalledTimes(1);
  });
});

/** Kaito's kit (jacket, cargo, a medkit, Unity-9) with an SMG and five scrap. */
const bag = () => {
  const { inventory, equipment, ammo } = armedKit();
  const r = addInstance(inventory, equipment, "hebi_smg", "uncommon");
  if (!r.ok) throw new Error("full");
  const inv: InventoryState = addStack(r.inventory, equipment, "scrap", 5).inventory;
  return { inventory: inv, equipment, ammo };
};

const cells = () => screen.getAllByTestId("item-cell");

describe("the pad in the inventory", () => {
  it("walks the grid, equips with A, and drops part of a stack with the quantity on the D-pad", () => {
    const { i } = mount({ characterTab: "inventory", ...bag(), characterStats: { hp: 80, maxHp: 100, armor: { head: 0, torso: 0, arm: 0, leg: 0 }, critChance: 0, critMultiplier: 1, spread: 1, moveSpeed: 4 } });
    press("ArrowDown");
    expect(document.activeElement).toBe(cells()[0]);
    expect(cells()[0]?.getAttribute("aria-pressed")).toBe("true");
    walkTo("ArrowRight", (el) => el?.getAttribute("data-def") === "hebi_smg");
    expect(document.activeElement?.getAttribute("aria-pressed")).toBe("true");
    press("Enter");
    expect(i.equip).toHaveBeenCalledTimes(1);
    walkTo("ArrowRight", (el) => el?.getAttribute("data-def") === "scrap");
    walkTo("ArrowRight", (el) => el?.classList.contains("inv__action--drop") === true);
    press("Enter");
    const picker = screen.getByTestId("quantity-picker");
    expect(document.activeElement).toBe(within(picker).getByRole("slider"));
    press("ArrowLeft");
    expect(focusedValue()).toBe(1);
    for (let n = 0; n < 5; n++) press("ArrowRight");
    expect(focusedValue()).toBe(5);
    press("ArrowLeft");
    walkTo("ArrowDown", (el) => el?.textContent === "Drop × 4");
    press("Enter");
    expect(i.dropItem).toHaveBeenCalledWith({ stack: "scrap" }, 4);
  });

  it("closes a sheet with B before the screen", () => {
    const { i } = mount({ characterTab: "inventory", ...bag() });
    walkTo("ArrowRight", (el) => el?.getAttribute("data-def") === "scrap");
    walkTo("ArrowRight", (el) => el?.classList.contains("inv__action--drop") === true);
    press("Enter");
    expect(screen.getByTestId("quantity-picker")).toBeTruthy();
    press("Escape");
    expect(screen.queryByTestId("quantity-picker")).toBeNull();
    expect(screen.getByTestId("character-screen")).toBeTruthy();
    press("Escape");
    expect(screen.queryByTestId("character-screen")).toBeNull();
    expect(i.closeCharacterScreen).toHaveBeenCalled();
  });
});
