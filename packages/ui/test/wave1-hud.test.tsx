// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  type ContractDebriefVm,
  DEFAULT_SETTINGS,
  GameUi,
  type MapVm,
  type PhoneMessageVm,
  type UiIntents,
  type UiState,
  createUiStore,
  patchUi,
  quickhacksFor,
} from "../src";
import { RESERVED_KEYS } from "../src/menus/key-label";
import { formatSeconds } from "../src/hud/contract-card";

const intents = (): UiIntents & Record<string, ReturnType<typeof vi.fn>> => {
  const spies: Record<string | symbol, ReturnType<typeof vi.fn>> = {};
  return new Proxy(spies, { get: (t, k) => (t[k] ??= vi.fn()) }) as UiIntents & Record<string, ReturnType<typeof vi.fn>>;
};

const mount = (state: Partial<UiState> = {}, touch = false) => {
  const store = createUiStore({ screen: "playing", ...state });
  const i = intents();
  const pad = { setStick: vi.fn(), look: vi.fn(), press: vi.fn(), release: vi.fn(), reset: vi.fn(), selectWeaponSlot: vi.fn() };
  render(<GameUi store={store} intents={i} touch={touch ? pad : undefined} />);
  return { store, i };
};

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const message = (over: Partial<PhoneMessageVm> = {}): PhoneMessageVm => ({
  id: 1,
  from: "kaito",
  contact: "Kaito",
  kind: "text",
  priority: "contract",
  lines: [{ speaker: "Kaito", text: "Mam robotę w porcie." }],
  time: "22:10",
  ...over,
});

describe("phone", () => {
  it("shows a holocall with the caller's portrait and the caption", () => {
    mount({ phoneNotice: { holocall: true, message: message({ priority: "story", kind: "call", contact: "Hana Ito", lines: [{ speaker: "Hana Ito", text: "Seki, uciekaj." }] }) } });
    const call = screen.getByTestId("holocall");
    expect(call.textContent).toContain("Holocall");
    expect(call.textContent).toContain("HI");
    expect(call.textContent).toContain("Seki, uciekaj.");
    expect(screen.queryByTestId("phone-notice")).toBeNull();
  });

  it("shows a quiet notification with the first line and the key", () => {
    mount({ phoneNotice: { holocall: false, message: message() } });
    const n = screen.getByTestId("phone-notice");
    expect(n.textContent).toContain("Kaito");
    expect(n.textContent).toContain("Mam robotę w porcie.");
    expect(n.querySelector("kbd")?.textContent).toBe("T");
  });

  it("opens on T, lists a thread per contact and marks the shown one read", () => {
    const threads = [
      { from: "hana", contact: "Hana", unread: 0, messages: [message({ id: 2, from: "hana", contact: "Hana", priority: "info", lines: [{ speaker: null, text: "Targ zamknięty." }] })] },
      { from: "kaito", contact: "Kaito", unread: 1, messages: [message()] },
    ];
    const { store, i } = mount({ phone: { threads, unread: 1 } });
    fireEvent.keyDown(window, { code: "KeyT" });
    expect(i.openPhone).toHaveBeenCalled();
    act(() => patchUi(store, { phoneOpen: true }));
    const phone = screen.getByTestId("phone");
    expect(within(phone).getAllByRole("tab")).toHaveLength(2);
    expect(within(phone).getByTestId("phone-thread").textContent).toContain("Targ zamknięty.");
    fireEvent.click(within(phone).getByRole("tab", { name: /Kaito/ }));
    expect(within(phone).getByTestId("phone-thread").textContent).toContain("Mam robotę w porcie.");
    expect(i.readThread).toHaveBeenCalledWith("kaito");
    fireEvent.keyDown(window, { code: "Escape" });
    expect(i.closePhone).toHaveBeenCalled();
  });

  it("does not open over a conversation, and says when it is empty", () => {
    const { store, i } = mount({ dialogue: { lines: [], choices: [], ended: false }, phoneBlocked: true });
    fireEvent.keyDown(window, { code: "KeyT" });
    expect(i.openPhone).not.toHaveBeenCalled();
    act(() => patchUi(store, { dialogue: null, phoneOpen: true, phoneBlocked: false }));
    expect(screen.getByTestId("phone").textContent).toContain("No messages");
    fireEvent.keyDown(window, { code: "KeyT" });
    expect(i.closePhone).toHaveBeenCalled();
  });

  it("keeps T off the key bindings", () => {
    expect(RESERVED_KEYS.has("KeyT")).toBe(true);
  });
});

const debrief: ContractDebriefVm = {
  contractId: "c4",
  title: "Infiltracja",
  fixer: "Genzō",
  badges: [
    { id: "ghost", earned: true, style: true },
    { id: "no_alarm", earned: true, style: false },
    { id: "clean", earned: false, style: true },
    { id: "untouched", earned: true, style: false },
    { id: "swift", earned: false, style: false },
    { id: "netrunner", earned: true, style: false },
  ],
  rank: "S",
  reward: 1200,
  bonus: 300,
  styleBonus: 150,
  seconds: 254,
};

describe("contract debrief", () => {
  it("leaves Enter to a window over it, which does not start its 15 s again (G-1984)", () => {
    vi.useFakeTimers();
    const { store, i } = mount({ debrief });
    act(() => vi.advanceTimersByTime(10_000));
    act(() => patchUi(store, { controlBlocked: true }));
    fireEvent.keyDown(window, { code: "Enter" });
    // Its time stands under the window (G-2019) and goes on from the 10 s it had.
    act(() => vi.advanceTimersByTime(20_000));
    expect(i.dismissDebrief).not.toHaveBeenCalled();
    act(() => patchUi(store, { controlBlocked: false }));
    act(() => vi.advanceTimersByTime(4000));
    expect(i.dismissDebrief).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(2000));
    expect(i.dismissDebrief).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(window, { code: "Enter" });
    expect(i.dismissDebrief).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });

  it("shows rank, badges with icons and labels, the pay split and the time", () => {
    const { i, store } = mount({ debrief });
    const card = screen.getByTestId("debrief");
    expect(screen.getByTestId("debrief-rank").textContent).toContain("S");
    expect(screen.getByTestId("badge-ghost").className).toContain("debrief__badge--earned");
    expect(screen.getByTestId("badge-ghost").className).toContain("debrief__badge--style");
    expect(screen.getByTestId("badge-ghost").textContent).toContain("Ghost");
    expect(screen.getByTestId("badge-ghost").querySelector("svg")).not.toBeNull();
    expect(screen.getByTestId("badge-clean").className).not.toContain("earned");
    expect(screen.getByTestId("badge-netrunner").textContent).toContain("Netrunner");
    expect(card.textContent).toContain("Style bonus (Genzō)");
    expect(screen.getByTestId("debrief-total").textContent).toBe("1,650\u00a0zł");
    act(() => store.setState({ settings: { ...store.getState().settings, locale: "pl" } }));
    expect(screen.getByTestId("badge-ghost").textContent).toContain("Duch");
    expect(screen.getByTestId("debrief-total").textContent).toBe("1\u00a0650\u00a0zł");
    act(() => store.setState({ settings: { ...store.getState().settings, locale: "en" } }));
    expect(card.textContent).toContain("4:14");
    fireEvent.keyDown(window, { code: "Enter" });
    expect(i.dismissDebrief).toHaveBeenCalled();
  });

  it("shows over the conversation that paid it and waits there; out of one it closes itself after a while", () => {
    vi.useFakeTimers();
    const { store, i } = mount({ debrief: { ...debrief, bonus: 0, styleBonus: 0, fixer: null, rank: "C" }, dialogue: { lines: [], choices: [], ended: true } });
    // G-1116: the card comes up at the pay, in the talk, and does not close itself there.
    expect(screen.getByTestId("debrief").textContent).toContain("—");
    act(() => vi.advanceTimersByTime(16000));
    expect(i.dismissDebrief).not.toHaveBeenCalled();
    act(() => patchUi(store, { dialogue: null }));
    expect(screen.getByTestId("debrief").textContent).toContain("—");
    act(() => vi.advanceTimersByTime(16000));
    expect(i.dismissDebrief).toHaveBeenCalled();
  });

  it("shows a story job's pay with the lines kept back on the minus, and no rank, badges or time", () => {
    const story: ContractDebriefVm = { contractId: "m0_first_contract", title: "First Contract", fixer: null, badges: [], rank: null, reward: 525, bonus: 0, styleBonus: 0, seconds: null, deductions: [{ label: "item.unity9.name", amount: 300 }] };
    const { store } = mount({ debrief: story });
    const card = screen.getByTestId("debrief");
    expect(screen.queryByTestId("debrief-rank")).toBeNull();
    expect(card.querySelector(".debrief__badges")).toBeNull();
    expect(card.textContent).not.toContain("Condition bonus");
    expect(card.textContent).not.toContain("Time");
    expect(card.textContent).toContain("525\u00a0zł");
    const line = screen.getByTestId("debrief-deduction");
    expect(line.textContent).toBe("Deducted: Unity-9−300\u00a0zł");
    expect(screen.getByTestId("debrief-total").textContent).toBe("225\u00a0zł");
    act(() => store.setState({ settings: { ...store.getState().settings, locale: "pl" } }));
    expect(screen.getByTestId("debrief-deduction").textContent).toBe("Potrącenie: Unity-9−300\u00a0zł");
    // A contract's card lists what was kept back too.
    act(() => patchUi(store, { debrief: { ...debrief, deductions: [{ label: "item.unity9.name", amount: 300 }] } }));
    expect(screen.getByTestId("debrief-total").textContent).toBe("1\u00a0350\u00a0zł");
  });

  it("totals what was paid, never below zero, when the lines kept back outgrow the rate", () => {
    // Fixers' standing at -100 before the report: a rate of 263 less the pistol's 300 pays nothing.
    const poor: ContractDebriefVm = { contractId: "m0_first_contract", title: "First Contract", fixer: null, badges: [], rank: null, reward: 263, bonus: 0, styleBonus: 0, seconds: null, deductions: [{ label: "item.unity9.name", amount: 300 }] };
    const { store } = mount({ debrief: { ...poor, paid: 0 } });
    expect(screen.getByTestId("debrief-total").textContent).toBe("0\u00a0zł");
    // A card without the giver's figure counts it itself, with the same floor.
    act(() => patchUi(store, { debrief: poor }));
    expect(screen.getByTestId("debrief-total").textContent).toBe("0\u00a0zł");
  });

  it("formats seconds as minutes", () => {
    expect(formatSeconds(0)).toBe("0:00");
    expect(formatSeconds(65.4)).toBe("1:05");
    expect(formatSeconds(-3)).toBe("0:00");
  });

  it("marks the condition bonus by the objective as kept or lost", () => {
    const { store } = mount({ objective: "Skopiuj dane", questTitle: "Infiltracja", contractBonus: { label: "Nie podnoś alarmu", badge: "no_alarm", bonus: 300, kept: true } });
    expect(screen.getByTestId("contract-bonus").textContent).toContain("✓");
    act(() => patchUi(store, { contractBonus: { label: "Nie podnoś alarmu", badge: "no_alarm", bonus: 300, kept: false } }));
    expect(screen.getByTestId("contract-bonus").className).toContain("hud__bonus--lost");
    expect(screen.getByTestId("contract-bonus").getAttribute("aria-label")).toBe("Bonus condition lost");
    // Polish word for word as before (ADR-0056), money in the Polish way.
    act(() => patchUi(store, { settings: { ...store.getState().settings, locale: "pl" } }));
    expect(screen.getByTestId("contract-bonus").getAttribute("aria-label")).toBe("Warunek bonusowy stracony");
  });

  it("keeps the contract's bonus off a story entry's step the HUD shows meanwhile (G-919)", () => {
    const { store } = mount({ objective: "Porozmawiaj z Kaito", questTitle: "Przebudzenie", objectiveKind: "story", contractBonus: { label: "Nie podnoś alarmu", badge: "no_alarm", bonus: 300, kept: true } });
    expect(screen.queryByTestId("contract-bonus")).toBeNull();
    act(() => patchUi(store, { objectiveKind: "contract" }));
    expect(screen.getByTestId("contract-bonus").textContent).toContain("✓");
  });
});

const map: MapVm = { bounds: { x: 0, z: 0, w: 100, d: 100 }, blocks: [], streets: [] };

describe("heat and detection", () => {
  it("shows the heat stars, dim while searching and blinking before the drop", () => {
    const { store } = mount({ heat: { level: 2, searching: false, ending: false } });
    const heat = screen.getByTestId("heat");
    expect(heat.querySelectorAll(".heat__star--on")).toHaveLength(2);
    expect(heat.getAttribute("aria-label")).toBe("Chase: 2 of 3");
    act(() => patchUi(store, { settings: { ...store.getState().settings, locale: "pl" } }));
    expect(screen.getByTestId("heat").getAttribute("aria-label")).toBe("Pościg: 2 z 3");
    act(() => patchUi(store, { settings: { ...store.getState().settings, locale: "en" } }));
    act(() => patchUi(store, { heat: { level: 2, searching: true, ending: true } }));
    expect(screen.getByTestId("heat").className).toContain("heat--searching");
    expect(screen.getByTestId("heat").className).toContain("heat--ending");
    act(() => patchUi(store, { heat: { level: 0, searching: false, ending: false } }));
    expect(screen.queryByTestId("heat")).toBeNull();
  });

  it("puts an arc round the crosshair per observer, by state, with a glyph", () => {
    mount({
      detection: [
        { id: 4, angle: 0, level: 0.5, state: "suspicious" },
        { id: 5, angle: Math.PI / 2, level: 1, state: "alerted" },
      ],
    });
    expect(screen.getByTestId("detection-suspicious").textContent).toContain("?");
    expect(screen.getByTestId("detection-alerted").textContent).toContain("!");
  });

  it("marks calling witnesses and the last known position on the minimap", () => {
    mount({ map, mapPlayer: { x: 0, z: 0, yaw: 0 }, witnesses: [{ id: "w9", x: 5, z: 5 }], lastKnown: { x: -4, z: 2 } });
    expect(screen.getByTestId("minimap-witness")).toBeTruthy();
    expect(screen.getByTestId("minimap-last-known").getAttribute("transform")).toBe("translate(-4.00 -2.00)");
  });
});

describe("scanner", () => {
  const target = { id: 12, kind: "person" as const, name: "Akira Tanaka", faction: "Mieszkańcy Lublina", profile: ["Kurier dronów", "Dochód: 900\u00a0zł/mies."], hostile: false };

  it("lists the target's quickhacks with numbers and RAM, and the RAM bar", () => {
    mount({ scanning: true, scanTarget: target, ram: { current: 3, max: 8 } });
    expect(screen.getByTestId("scanner").textContent).toContain("HITOMI");
    const card = screen.getByTestId("scan-card");
    expect(card.textContent).toContain("Akira Tanaka");
    expect(card.textContent).toContain("Kurier dronów");
    expect(quickhacksFor("person")).toEqual(["ping", "reboot_optics", "cripple_movement", "short_circuit"]);
    expect(screen.getByTestId("hack-ping").textContent).toContain("1");
    expect(screen.getByTestId("hack-ping").textContent).toContain("2 RAM");
    expect(screen.getByTestId("hack-short_circuit").className).toContain("hacks__row--short");
    expect(screen.getByTestId("ram").getAttribute("aria-label")).toBe("RAM 3 of 8");
  });

  it("devices and cameras get their own lists", () => {
    expect(quickhacksFor("device")).toEqual(["ping", "distract", "short_circuit"]);
    expect(quickhacksFor("camera")).toEqual(["ping", "reboot_optics"]);
  });

  it("says when nothing is in focus, and hides without the scanner", () => {
    const { store } = mount({ scanning: true });
    expect(screen.getByText("No target in scan range")).toBeTruthy();
    act(() => patchUi(store, { scanning: false }));
    expect(screen.queryByTestId("scanner")).toBeNull();
    expect(screen.queryByTestId("ram")).toBeNull();
  });

  it("keeps the upload bar and the notes after the scanner is let go", () => {
    mount({ scanning: false, upload: { seq: 1, hackId: "reboot_optics", seconds: 1 }, scanNote: { seq: 1, tone: "traced", text: "Namierzono cię!" } });
    expect(screen.getByTestId("upload").textContent).toContain("Reboot Optics");
    expect(screen.getByTestId("ram")).toBeTruthy();
    expect(screen.getByTestId("scan-note").className).toContain("scan-note--traced");
    // The scanner in Polish, word for word as before (ADR-0056).
    cleanup();
    mount({ scanning: false, upload: { seq: 1, hackId: "reboot_optics", seconds: 1 }, settings: { ...DEFAULT_SETTINGS, locale: "pl" } });
    expect(screen.getByTestId("upload").textContent).toContain("Upload: Restart optyki");
  });

  it("on touch: the scanner button toggles it and a tap on a hack uploads it", () => {
    const { store, i } = mount({ scanTarget: target, ram: { current: 8, max: 8 } }, true);
    fireEvent.pointerDown(screen.getByTestId("touch-scan"));
    expect(i.setScan).toHaveBeenCalledWith(true);
    act(() => patchUi(store, { scanning: true }));
    fireEvent.click(screen.getByRole("button", { name: "Cripple Movement, 4 RAM" }));
    expect(i.pickQuickhack).toHaveBeenCalledWith(3);
    fireEvent.click(screen.getByTestId("touch-phone"));
    expect(i.openPhone).toHaveBeenCalled();
  });
});

describe("combat feedback and the contextual HUD", () => {
  it("shows a kill marker and a critical one", () => {
    const { store } = mount();
    act(() => patchUi(store, { hitMarker: 1, hitZone: "torso", hitKind: "kill" }));
    expect(screen.getByTestId("hit-kill")).toBeTruthy();
    act(() => patchUi(store, { hitMarker: 2, hitKind: "crit" }));
    expect(screen.getByTestId("crosshair").className).toContain("crosshair--crit");
  });

  it("shows damage numbers only when the setting asks for them", () => {
    const { store } = mount({ damageNumbers: [{ id: 1, amount: 24.4, critical: true, rev: 0 }] });
    // On by default (one per hit, user decision 1.11).
    expect(screen.getByTestId("damage-numbers").textContent).toBe("24");
    act(() => patchUi(store, { settings: { ...DEFAULT_SETTINGS, damageNumbers: "off" } }));
    expect(screen.queryByTestId("damage-numbers")).toBeNull();
  });

  it("hides health and ammo at full health out of combat, unless always shown", () => {
    const weapons = {
      slots: [{ slot: "secondary" as const, key: 2 as const, name: "Unity-9", rarity: null, icon: "pistol" as const }],
      active: "secondary" as const,
      loaded: 12,
      magazine: 12,
      reserve: 30,
      ammoName: "9 mm",
      reloading: false,
      holstered: false,
    };
    const { store } = mount({ hp: 100, maxHp: 100, weapons });
    expect(screen.getByTestId("identity").className).toContain("hud__identity--calm");
    expect(screen.getByTestId("weapon-ammo").className).toContain("weapon-strip__ammo--calm");
    act(() => patchUi(store, { combat: true }));
    expect(screen.getByTestId("identity").className).not.toContain("calm");
    expect(screen.getByTestId("weapon-ammo").className).not.toContain("calm");
    act(() => patchUi(store, { combat: false, hp: 60 }));
    expect(screen.getByTestId("identity").className).not.toContain("calm");
    act(() => patchUi(store, { hp: 100, settings: { ...DEFAULT_SETTINGS, hudAlwaysShow: true } }));
    expect(screen.getByTestId("identity").className).not.toContain("calm");
  });
});

describe("accessibility", () => {
  it("has its own settings tab and sends the changes", () => {
    const { i } = mount({ screen: "paused" });
    fireEvent.click(screen.getByText("Settings"));
    fireEvent.click(screen.getByRole("tab", { name: "Accessibility" }));
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Reduce flashes and glitch effects" })).getByRole("radio", { name: "On" }));
    expect(i.changeSettings).toHaveBeenCalledWith({ reduceFlashes: true });
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Untimed breach minigame" })).getByRole("radio", { name: "On" }));
    expect(i.changeSettings).toHaveBeenCalledWith({ untimedBreach: true });
    fireEvent.click(screen.getByRole("radio", { name: "Deuteranopia" }));
    expect(i.changeSettings).toHaveBeenCalledWith({ colorblind: "deutan" });
    fireEvent.change(screen.getByLabelText(/HUD scale/), { target: { value: "1.2" } });
    expect(i.changeSettings).toHaveBeenCalledWith({ hudScale: 1.2 });
    // Every colour token comes with its icon.
    expect(screen.getByTestId("token-legend").textContent).toContain("▲Threat");
    fireEvent.click(screen.getByRole("tab", { name: "General" }));
    fireEvent.click(screen.getByRole("radio", { name: "Running total" }));
    expect(i.changeSettings).toHaveBeenCalledWith({ damageNumbers: "total" });
  });

  it("sets the dialogue line pace within 75-150% and the manual mode (ADR-0124 E3)", () => {
    const { i } = mount({ screen: "paused" });
    fireEvent.click(screen.getByText("Settings"));
    fireEvent.click(screen.getByRole("tab", { name: "Accessibility" }));
    const pace = screen.getByLabelText(/Dialogue line pace/);
    expect([pace.getAttribute("min"), pace.getAttribute("max"), pace.getAttribute("step")]).toEqual(["0.75", "1.5", "0.05"]);
    expect(pace.closest("label")?.textContent).toContain("100%");
    fireEvent.change(pace, { target: { value: "1.25" } });
    expect(i.changeSettings).toHaveBeenCalledWith({ linePace: 1.25 });
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Dialogue lines move on by themselves" })).getByRole("radio", { name: "Off" }));
    expect(i.changeSettings).toHaveBeenCalledWith({ lineAutoAdvance: false });
  });

  it("puts scale, font, flashes and palette on the document root", () => {
    // The scale on the root is the one the layers draw at (ADR-0085); under 1 it is the setting itself.
    const { store } = mount({ settings: { ...DEFAULT_SETTINGS, hudScale: 0.85, legibleFont: true, reduceFlashes: true, colorblind: "tritan" } });
    const root = document.documentElement;
    expect(root.style.getPropertyValue("--ui-scale")).toBe("0.85");
    expect(root.classList.contains("legible-font")).toBe(true);
    expect(root.classList.contains("reduce-flashes")).toBe(true);
    expect(root.dataset.palette).toBe("tritan");
    act(() => patchUi(store, { settings: DEFAULT_SETTINGS }));
    expect(root.classList.contains("legible-font")).toBe(false);
    expect(root.dataset.palette).toBeUndefined();
  });

  it("sizes the subtitles on their own and gives them a solid box (gap audit, accessibility)", () => {
    const { store } = mount({ settings: { ...DEFAULT_SETTINGS, subtitleScale: 1.4, subtitleBackground: true } });
    const root = document.documentElement;
    expect(root.style.getPropertyValue("--subs-scale")).toBe("1.4");
    expect(root.style.getPropertyValue("--ui-scale")).toBe("1");
    expect(root.classList.contains("subs-solid")).toBe(true);
    act(() => patchUi(store, { settings: DEFAULT_SETTINGS }));
    expect(root.style.getPropertyValue("--subs-scale")).toBe("1");
    expect(root.classList.contains("subs-solid")).toBe(false);
  });
});
