// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HOLSTER_NOTE_MS } from "../src/hud/weapon-strip";
import { GameUi, type TouchPadSink, type UiIntents, type UiState, type WeaponStripVm, createUiStore, patchUi } from "../src";

const intents = (): UiIntents => ({
  partFailed: vi.fn(),
  newGame: vi.fn(),
  retryLoading: vi.fn(),
  resume: vi.fn(),
  pause: vi.fn(),
  save: vi.fn(),
  load: vi.fn(),
  exportSave: vi.fn(),
  importSave: vi.fn(),
  refreshSlots: vi.fn(),
  choose: vi.fn(),
  closeDialogue: vi.fn(),
  skipLine: vi.fn(),
  skipLines: vi.fn(),
  quitToTitle: vi.fn(),
  startW3Slice: vi.fn(),
  buyCyberware: vi.fn(),
  buyItem: vi.fn(),
  closeShop: vi.fn(),
  talkToShopkeeper: vi.fn(),
  sellItem: vi.fn(),
  repairItem: vi.fn(),
  upgradeBackpack: vi.fn(),
  installCyberwareItem: vi.fn(),
  removeCyberware: vi.fn(),
  changeSettings: vi.fn(),
  setDifficulty: vi.fn(),
  setFieldOfView: vi.fn(),
  setGraphicsEffect: vi.fn(),
  setRenderResolution: vi.fn(),
  bindKey: vi.fn(),
  resetControls: vi.fn(),
  reload: vi.fn(),
  takeLoot: vi.fn(),
  closeLoot: vi.fn(),
  carryBody: vi.fn(),
  openCharacterScreen: vi.fn(),
  closeCharacterScreen: vi.fn(),
  setPreviewViewport: vi.fn(),
  rotatePreview: vi.fn(),
  resetPreview: vi.fn(),
  equip: vi.fn(),
  unequip: vi.fn(),
  useItem: vi.fn(),
  dropItem: vi.fn(),
  installMod: vi.fn(),
  removeMod: vi.fn(),
  spendAttributePoint: vi.fn(),
  spendPerkPoint: vi.fn(),
  respec: vi.fn(),
  openPhone: vi.fn(),
  closePhone: vi.fn(),
  readThread: vi.fn(),
  dismissDebrief: vi.fn(),
  setScan: vi.fn(),
  pickQuickhack: vi.fn(),
  submitBreach: vi.fn(),
  selectMetroStop: vi.fn(),
  buyMetroTicket: vi.fn(),
  closeMetro: vi.fn(),
  setRadioStation: vi.fn(),
  nextRadioStation: vi.fn(),
  trackQuest: vi.fn(),
  trackCrime: vi.fn(),
  setWaypoint: vi.fn(),
  clearWaypoint: vi.fn(),
  openWait: vi.fn(),
  closeWait: vi.fn(),
  waitHours: vi.fn(),
  closeEndScreen: vi.fn(),
});

const pad = (): TouchPadSink => ({ setStick: vi.fn(), look: vi.fn(), press: vi.fn(), release: vi.fn(), reset: vi.fn(), selectWeaponSlot: vi.fn() });

const strip = (patch: Partial<WeaponStripVm> = {}): WeaponStripVm => ({
  slots: [
    { slot: "primary", key: 1, name: "Hebi SMG", rarity: "uncommon", icon: "smg" },
    { slot: "secondary", key: 2, name: "Unity-9", rarity: "common", icon: "pistol" },
    { slot: "melee", key: 3, name: null, rarity: null, icon: null },
  ],
  active: "secondary",
  loaded: 7,
  magazine: 12,
  reserve: 36,
  ammoName: "9 mm",
  reloading: false,
  holstered: false,
  ...patch,
});

const mount = (state: Partial<UiState> = {}, touch?: TouchPadSink) => {
  const store = createUiStore({ screen: "playing", ...state });
  const i = intents();
  render(<GameUi store={store} intents={i} touch={touch} />);
  return { store, i };
};

afterEach(cleanup);

describe("HUD weapon strip", () => {
  it("shows the slots, the active one and the rounds of the active weapon", () => {
    mount({ weapons: strip() });
    const el = screen.getByTestId("weapon-strip");
    expect(el.textContent).toContain("Hebi SMG");
    expect(el.textContent).toContain("Unity-9");
    expect(el.textContent).toContain("Melee");
    expect(screen.getByTestId("weapon-ammo").textContent).toContain("7 / 36");
    expect(screen.getByTestId("weapon-ammo").textContent).toContain("9 mm");
    expect(el.querySelector(".weapon-strip__slot--active")?.textContent).toContain("Unity-9");
    expect(el.querySelector(".rarity--uncommon")?.textContent).toContain("Hebi SMG");
    // Without a touch pad the slots are not buttons.
    expect(screen.queryByRole("button", { name: /Primary/ })).toBeNull();
  });

  it("tells reloading, empty, dry and holstered apart", () => {
    const { store } = mount({ weapons: strip({ reloading: true }) });
    expect(screen.getByTestId("weapon-ammo").textContent).toContain("reloading");
    act(() => patchUi(store, { weapons: strip({ loaded: 0 }) }));
    expect(screen.getByTestId("weapon-ammo").textContent).toContain("empty magazine [R]");
    expect(screen.getByTestId("weapon-ammo").className).toContain("weapon-strip__ammo--empty");
    act(() => patchUi(store, { weapons: strip({ loaded: 0, reserve: 0 }) }));
    expect(screen.getByTestId("weapon-ammo").textContent).toContain("no ammo");
    act(() => patchUi(store, { weapons: strip({ holstered: true }) }));
    expect(screen.getByTestId("weapon-ammo").textContent).toContain("holstered");
  });

  it("drops the holstered note after a moment, until the weapon is drawn and holstered again", () => {
    vi.useFakeTimers();
    try {
      const { store } = mount({ weapons: strip() });
      const ammo = () => screen.getByTestId("weapon-ammo");
      act(() => patchUi(store, { weapons: strip({ holstered: true }) }));
      expect(ammo().textContent).toContain("holstered");
      act(() => vi.advanceTimersByTime(HOLSTER_NOTE_MS + 100));
      expect(ammo().textContent).not.toContain("holstered");
      // Out of combat with nothing to say, the rounds step aside too.
      expect(ammo().className).toContain("weapon-strip__ammo--calm");
      act(() => patchUi(store, { weapons: strip({ holstered: false }) }));
      expect(ammo().textContent).not.toContain("holstered");
      act(() => patchUi(store, { weapons: strip({ holstered: true }) }));
      expect(ammo().textContent).toContain("holstered");
    } finally {
      vi.useRealTimers();
    }
  });

  it("labels melee and an empty hand without a round count", () => {
    const { store } = mount({ weapons: strip({ active: "primary", loaded: null, reserve: null, magazine: null, ammoName: null }) });
    expect(screen.getByTestId("weapon-ammo").textContent).toBe("melee");
    // Polish word for word as before (ADR-0056).
    act(() => patchUi(store, { settings: { ...store.getState().settings, locale: "pl" } }));
    expect(screen.getByTestId("weapon-ammo").textContent).toBe("wręcz");
    act(() => patchUi(store, { settings: { ...store.getState().settings, locale: "en" } }));
    act(() => patchUi(store, { weapons: strip({ active: "melee", loaded: null, reserve: null, magazine: null, ammoName: null }) }));
    expect(screen.getByTestId("weapon-ammo").textContent).toBe("unarmed");
    act(() => patchUi(store, { weapons: null }));
    expect(screen.queryByTestId("weapon-strip")).toBeNull();
  });

  it("on a touch screen the slots pick the weapon through the pad, and R reloads", () => {
    const p = pad();
    mount({ weapons: strip() }, p);
    fireEvent.pointerDown(screen.getByRole("button", { name: "Primary: Hebi SMG" }));
    expect(p.selectWeaponSlot).toHaveBeenCalledWith(1);
    fireEvent.pointerDown(screen.getByRole("button", { name: "Melee: empty" }));
    expect(p.selectWeaponSlot).toHaveBeenCalledWith(3);
    const reload = screen.getByRole("button", { name: "Reload" });
    fireEvent.pointerDown(reload, { pointerId: 5 });
    expect(p.press).toHaveBeenCalledWith("reload");
    fireEvent.pointerUp(reload, { pointerId: 5 });
    expect(p.release).toHaveBeenCalledWith("reload");
  });
});

describe("loot panel", () => {
  const loot = {
    key: "loot:guard",
    owner: "ganger" as const,
    lines: [
      { index: 0, kind: "eddies" as const, label: "zł", qty: 17, rarity: null },
      { index: 1, kind: "ammo" as const, label: "9 mm", qty: 9, rarity: null },
      { index: 2, kind: "item" as const, label: "Hebi SMG", qty: 1, rarity: "rare" as const },
    ],
  };

  it("lists the lines with quantities and rarity labels, and hides the pad", () => {
    mount({ loot, controlBlocked: true }, pad());
    const panel = screen.getByTestId("loot");
    expect(panel.textContent).toContain("Ganger's bag");
    const lines = screen.getAllByTestId("loot-line");
    expect(lines).toHaveLength(3);
    expect(lines[0]!.textContent).toContain("17\u00a0zł");
    expect(lines[1]!.textContent).toContain("9 mm ammo");
    expect(lines[2]!.textContent).toContain("rare");
    expect(lines[2]!.className).toContain("rarity--rare");
    expect(screen.queryByTestId("touch-controls")).toBeNull();
  });

  it("takes one line, all of it, or leaves", () => {
    const { i } = mount({ loot });
    fireEvent.click(screen.getAllByRole("button", { name: "Take" })[1]!);
    expect(i.takeLoot).toHaveBeenCalledWith(1);
    fireEvent.click(screen.getByTestId("loot-take-all"));
    expect(i.takeLoot).toHaveBeenCalledWith("all");
    fireEvent.click(screen.getByRole("button", { name: "Leave" }));
    expect(i.closeLoot).toHaveBeenCalled();
  });

  it("E takes all (a double E on a bag empties it), Esc leaves", () => {
    const { i } = mount({ loot });
    fireEvent.keyDown(window, { key: "e" });
    expect(i.takeLoot).toHaveBeenCalledWith("all");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(i.closeLoot).toHaveBeenCalled();
    fireEvent.keyDown(window, { key: "x" });
    expect(i.takeLoot).toHaveBeenCalledTimes(1);
  });

  it("a dead body's loot (ADR-0119 E3): named as its pockets, and it picks the body up; a bag has no such button", () => {
    const { i } = mount({ loot: { ...loot, owner: "body" } });
    const panel = screen.getByTestId("loot");
    expect(panel.textContent).toContain("Body");
    // Whoever it was, a ganger or a guard: its pockets.
    expect(panel.textContent).toContain("Pockets");
    expect(panel.textContent).not.toContain("Ganger");
    fireEvent.click(screen.getByTestId("loot-carry"));
    expect(i.carryBody).toHaveBeenCalled();
    expect(i.closeLoot).not.toHaveBeenCalled();
    cleanup();
    mount({ loot });
    expect(screen.queryByTestId("loot-carry")).toBeNull();
  });

  it("says when the bag is empty and goes away when closed", () => {
    const { store } = mount({ loot: { ...loot, lines: [] } });
    expect(screen.getByTestId("loot").textContent).toContain("Empty.");
    act(() => patchUi(store, { loot: null }));
    expect(screen.queryByTestId("loot")).toBeNull();
  });
});
