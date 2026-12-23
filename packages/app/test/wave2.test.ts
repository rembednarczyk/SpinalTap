import { describe, expect, it, vi } from "vitest";
import { type AudioCue, type DomainEvents, type DomainState, EventBus, type GameCommand, METRO_PASS_FLAG, createDomainState } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import {
  CONTRACT_HOOKS,
  CONTRACT_ITEM_SPOTS,
  CONTRACT_SITE_SPAWNS,
  DASH_COOLDOWN,
  type Entity,
  STALL_KEEPERS,
  type Simulation,
  W3_TERMINAL_SPOTS,
  contractSiteSpot,
} from "@seki/sim";
import { type UiState, createUiStore, patchUi } from "@seki/ui";
import { mapFocus } from "../src/controllers/hud-sync";
import { MetroController } from "../src/controllers/metro-controller";
import { MetroScenes } from "../src/controllers/metro-scenes";
import { RadioController } from "../src/controllers/radio-controller";
import { ShopController } from "../src/controllers/shop-controller";
import { debriefVm } from "../src/contract-hud";
import { metroFare, metroMapVm, stationOfDistrict } from "../src/metro";
import { MAP_ZOOM_DASH, MAP_ZOOM_RUN, TARGET_AREA_RADIUS, createMinimapTracker } from "../src/minimap";
import { KNOT_POOL_LIMIT, createKnotLines, createKnotPool, createKnotRenderer } from "../src/phone";
import { sanitizeSettings } from "../src/settings";
import { Wave2Hud } from "../src/wave2-hud";

const fakeSim = (eddies = 500, flags: readonly string[] = []) => {
  const commands: GameCommand[] = [];
  const domain = { ...createDomainState(), wallet: { eddies }, flags };
  const sim = { domain, tick: 0, seed: 1, district: "kanal", enqueue: (c: GameCommand) => commands.push(c) } as unknown as Simulation;
  return { sim: () => sim, commands, raw: sim };
};

const fakeFocus = () => {
  const calls: string[] = [];
  return { focus: { panel: () => calls.push("panel"), settle: () => calls.push("settle") }, calls };
};

const fakeAudio = (cues: AudioCue[], rides: boolean[] = []) => ({ play: (c: AudioCue) => cues.push(c), stopAll() {}, setMetroRide: (r: boolean) => void rides.push(r) });

const lines = createKnotLines(STORY_SOURCE, () => "en");
const domain = () => createDomainState();

/** What the kiosk says while the platform is watched, in the default English. */
const GUARDED = "Security is watching the platform. Lose the pursuit before you board.";

describe("knot pools (ADR-0035)", () => {
  it("finds the numbered knots of the story and skips a missing pool", () => {
    // The car has more numbered scenes than a pool takes (rules pick them since ADR-0117): the pool stops at its cap.
    const ride = createKnotPool(lines, "metro_ride_", domain);
    expect(ride.size).toBe(KNOT_POOL_LIMIT);
    expect(ride.next()?.length).toBeGreaterThan(0);
    const none = createKnotPool(lines, "no_such_knot_", domain);
    expect(none.size).toBe(0);
    expect(none.next()).toBeNull();
    expect(lines("no_such_knot", createDomainState())).toBeNull();
    // The phone keeps its fallback for a missing knot.
    expect(createKnotRenderer(lines, () => "en")("no_such_knot", createDomainState())).toEqual([{ speaker: null, text: "New message." }]);
    expect(createKnotRenderer(lines, () => "pl")("no_such_knot", createDomainState())).toEqual([{ speaker: null, text: "Nowa wiadomość." }]);
  });

  it("has five inserts per radio station", () => {
    for (const id of ["drift", "yoru", "tessen"]) expect(createKnotPool(lines, `radio_${id}_`, domain).size).toBe(5);
  });
});

describe("metro data", () => {
  it("prices a ride by stops and maps kiosks and districts to platforms", () => {
    expect(metroMapVm("shinsekai", false, "en").stops[0]?.fare).toBe(0);
    expect(metroFare("shinsekai", "kanal")).toBe(20);
    expect(metroFare("doki", "shinsekai")).toBe(30);
    expect(stationOfDistrict("shinsekai-7")).toBe("shinsekai");
    expect(stationOfDistrict("doki")).toBe("doki");
    expect(stationOfDistrict(null)).toBeNull();
    const map = metroMapVm("kanal", true, "en");
    expect(map.stops.map((s) => s.id)).toEqual(["shinsekai", "kanal", "targ", "doki"]);
    expect(map.stops.find((s) => s.here)?.id).toBe("kanal");
    expect(map.line).toBe("Kanjō Line");
    expect(map.refusal).toBe(GUARDED);
    // Polish as before; station names stay Polish in both.
    expect(metroMapVm("kanal", true, "pl")).toMatchObject({ line: "Linia Kanjō", refusal: "Ochrona pilnuje peronu. Zgub pościg, zanim wsiądziesz.", stops: map.stops });
  });

  it("shows every fare as nothing with Hideo's standing pass, on the line and the chosen stop's card", () => {
    const pass = metroMapVm("kanal", false, "en", "doki", true);
    expect(pass.stops.map((s) => s.fare)).toEqual([0, 0, 0, 0]);
    expect(pass.preview?.fare).toBe(0);
    expect(metroMapVm("kanal", false, "en", "doki").preview?.fare).toBe(metroFare("kanal", "doki"));
  });
});

describe("MetroController without a session", () => {
  const setup = (opts: { eddies?: number; guarded?: boolean; flags?: readonly string[] } = {}) => {
    const bus = new EventBus<DomainEvents>();
    const ui = createUiStore({ screen: "playing", prompt: "Bilet" });
    const { sim, commands } = fakeSim(opts.eddies, opts.flags);
    const cues: AudioCue[] = [];
    const { focus, calls } = fakeFocus();
    const rides: boolean[] = [];
    const metro = new MetroController({ bus, sim, thisGame: () => () => true, ui, audio: fakeAudio(cues, rides), focus, canOpen: () => true, guarded: () => opts.guarded ?? false, scenes: new MetroScenes({ lines, sim, weather: () => "clear" }) });
    return { bus, ui, metro, commands, cues, calls, rides };
  };

  it("opens the line map at a kiosk, chooses a stop and buys the ticket with travel-metro, then frees the player", () => {
    const { ui, metro, commands, calls } = setup();
    metro.open("kanal");
    expect(metro.isOpen).toBe(true);
    expect(ui.getState().metroMap?.from).toBe("kanal");
    expect(ui.getState().prompt).toBeNull();
    // No ticket without a destination, and the platform itself is none (ADR-0071).
    metro.buyMetroTicket();
    metro.selectMetroStop("kanal");
    expect(ui.getState().metroMap?.selected).toBeNull();
    metro.buyMetroTicket();
    expect(commands).toEqual([]);
    // An id from outside the line chooses nothing, whatever the caller's types said.
    metro.selectMetroStop("alchemia" as never);
    expect(ui.getState().metroMap?.selected).toBeNull();
    metro.selectMetroStop("doki");
    expect(ui.getState().metroMap?.selected).toBe("doki");
    expect(ui.getState().metroMap?.preview?.route).toEqual(["kanal", "targ", "doki"]);
    expect(commands).toEqual([]);
    metro.buyMetroTicket();
    expect(commands).toEqual([{ type: "travel-metro", to: "doki" }, { type: "end-dialogue" }]);
    expect(ui.getState().metroMap).toBeNull();
    expect(calls).toEqual(["panel", "settle"]);
  });

  it("refuses a ticket without money or with the platform watched", () => {
    const poor = setup({ eddies: 10 });
    poor.metro.open("kanal");
    poor.metro.selectMetroStop("doki");
    poor.metro.buyMetroTicket();
    expect(poor.commands).toEqual([]);
    expect(poor.cues).toEqual(["denied"]);
    const hot = setup({ guarded: true });
    hot.metro.open("kanal");
    expect(hot.ui.getState().metroMap?.refusal).toBe(GUARDED);
    hot.metro.selectMetroStop("doki");
    hot.metro.buyMetroTicket();
    expect(hot.commands).toEqual([]);
    hot.metro.closeMetro();
    expect(hot.commands).toEqual([{ type: "end-dialogue" }]);
  });

  it("sells the ride with an empty wallet to a holder of the standing pass, its fares shown as nothing", () => {
    const { ui, metro, commands, cues } = setup({ eddies: 0, flags: [METRO_PASS_FLAG] });
    metro.open("kanal");
    metro.selectMetroStop("doki");
    expect(ui.getState().metroMap?.preview?.fare).toBe(0);
    metro.buyMetroTicket();
    expect(commands).toEqual([{ type: "travel-metro", to: "doki" }, { type: "end-dialogue" }]);
    expect(cues).not.toContain("denied");
  });

  it("says why the kiosk refused a ticket", () => {
    const toasts: string[] = [];
    const bus = new EventBus<DomainEvents>();
    const cues: AudioCue[] = [];
    new MetroController({ bus, sim: fakeSim().sim, thisGame: () => () => true, ui: createUiStore(), audio: fakeAudio(cues), focus: fakeFocus().focus, canOpen: () => true, guarded: () => false, scenes: { script: () => ({ knot: null, lines: [], cast: [] }), forget() {} }, toast: (_t, text) => toasts.push(text) });
    bus.emit("MetroRefused", { reason: "watched", to: "doki" });
    expect(toasts).toEqual([GUARDED]);
    expect(cues).toEqual(["denied"]);
  });

  it("shows the ride with ink subtitles from MetroDeparted to MetroArrived", () => {
    const { bus, ui, metro } = setup();
    bus.emit("MetroDeparted", { from: "kanal", to: "doki", seconds: 4 });
    expect(metro.riding).toBe(true);
    const start = ui.getState().metroRide;
    expect(start).toMatchObject({ fromName: "Brama Krakowska", toName: "Nabrzeże Bystrzycy", progress: 0 });
    expect(start?.caption?.text.length).toBeGreaterThan(0);
    metro.tick(2);
    expect(ui.getState().metroRide?.progress).toBeCloseTo(0.5);
    // Opening a kiosk mid-ride does nothing.
    metro.open("doki");
    expect(metro.isOpen).toBe(false);
    bus.emit("MetroArrived", { station: "doki" });
    expect(ui.getState().metroRide).toBeNull();
    expect(metro.riding).toBe(false);
  });

  // G-1048: down in the car the street's rain, thunder and traffic stay above.
  it("tells the sound the ride begins and ends, and ends it on a load mid-ride", () => {
    const { bus, metro, rides } = setup();
    bus.emit("MetroDeparted", { from: "kanal", to: "doki", seconds: 4 });
    bus.emit("MetroArrived", { station: "doki" });
    expect(rides).toEqual([true, false]);
    bus.emit("MetroDeparted", { from: "doki", to: "kanal", seconds: 4 });
    metro.reset();
    expect(rides).toEqual([true, false, true, false]);
    // A load on the street, no ride: nothing to end.
    metro.reset();
    expect(rides).toEqual([true, false, true, false]);
  });

  it("forgets the ride on a load", () => {
    const { bus, ui, metro } = setup();
    bus.emit("MetroDeparted", { from: "kanal", to: "doki", seconds: 4 });
    metro.reset();
    expect(ui.getState().metroRide).toBeNull();
    expect(metro.riding).toBe(false);
  });
});

describe("RadioController without a session", () => {
  const setup = (radioStation: UiState["settings"]["radioStation"] = null) => {
    const ui = createUiStore();
    ui.setState({ settings: { ...ui.getState().settings, radioStation } });
    const toasts: [string, string][] = [];
    const tuned: (string | null)[] = [];
    const audio = { play() {}, stopAll() {}, setRadioStation: (id: string | null) => tuned.push(id) };
    const pools = new Map<string, ReturnType<typeof createKnotPool>>();
    const radio = new RadioController({
      ui,
      audio,
      changeSettings: (patch) => ui.setState({ settings: { ...ui.getState().settings, ...patch } }),
      inserts: (s) => pools.get(s) ?? pools.set(s, createKnotPool(lines, `radio_${s}_`, domain)).get(s)!,
      toast: (title, text) => toasts.push([title, text]),
      insertSeconds: 10,
    });
    return { ui, radio, toasts, tuned };
  };

  it("walks the dial with B, saves the station and tunes the audio adapter", () => {
    const { ui, radio, toasts, tuned } = setup();
    expect(tuned).toEqual([null]);
    radio.nextRadioStation();
    expect(ui.getState().settings.radioStation).toBe("drift");
    expect(toasts[0]).toEqual(["Neon Drift 88.1", "synthwave"]);
    radio.nextRadioStation();
    radio.nextRadioStation();
    radio.nextRadioStation();
    expect(radio.station).toBeNull();
    expect(tuned).toEqual([null, "drift", "yoru", "tessen", null]);
    expect(toasts.slice(2)).toEqual([["Tessen Info 24", "corporate news"], ["Radio off", ""]]);
    // In Polish as before; the station names stay.
    ui.setState({ settings: { ...ui.getState().settings, locale: "pl" } });
    radio.nextRadioStation();
    radio.nextRadioStation();
    radio.nextRadioStation();
    radio.nextRadioStation();
    expect(toasts.slice(-2)).toEqual([["Tessen Info 24", "wiadomości korporacji"], ["Radio wyłączone", ""]]);
  });

  it("plays a saved station from the start and puts inserts up as subtitles", () => {
    const { radio, toasts, tuned } = setup("yoru");
    expect(tuned).toEqual(["yoru"]);
    radio.tick(9);
    expect(toasts).toEqual([]);
    radio.tick(1);
    expect(toasts[0]?.[0]).toBe("Yoru FM 76.5");
    expect(toasts[0]?.[1].length).toBeGreaterThan(0);
    radio.setRadioStation(null);
    radio.tick(60);
    expect(toasts).toHaveLength(2);
  });

  it("works with an audio adapter that has no radio", () => {
    const ui = createUiStore();
    const radio = new RadioController({ ui, audio: { play() {}, stopAll() {} }, changeSettings: () => {}, inserts: () => createKnotPool(lines, "x_", domain), toast: () => {} });
    expect(() => radio.setRadioStation("drift")).not.toThrow();
  });

  it("keeps a saved station through the settings sanitiser", () => {
    expect(sanitizeSettings({ radioStation: "tessen" }).radioStation).toBe("tessen");
    expect(sanitizeSettings({ radioStation: "koi" }).radioStation).toBeNull();
    expect(sanitizeSettings({ mapMarkers: false, highlights: false })).toMatchObject({ mapMarkers: false, highlights: false });
  });
});

describe("ShopController and cyberware capacity", () => {
  it("refuses an implant over the capacity with a message", () => {
    const ui = createUiStore({ capacity: { used: 0, max: 1 } });
    const { sim, commands } = fakeSim();
    const shop = new ShopController({ sim, ui, focus: fakeFocus().focus, talk: () => {} });
    shop.open("clinic", "mori");
    shop.buyCyberware("subdermal_weave");
    expect(commands).toEqual([]);
    expect(ui.getState().toasts.at(-1)?.text).toContain("Not enough capacity: 4 / 1");
    ui.setState({ capacity: { used: 2, max: 12 } });
    shop.buyCyberware("subdermal_weave");
    expect(commands).toEqual([{ type: "buy-cyberware", cyberwareId: "subdermal_weave" }]);
  });
});

describe("Wave2Hud presenters", () => {
  const setup = () => {
    const bus = new EventBus<DomainEvents>();
    const ui = createUiStore({ screen: "playing" });
    let tick = 0;
    let domain: DomainState = createDomainState();
    const hud = new Wave2Hud(bus, ui, {
      playerId: () => 1,
      domain: () => domain,
      clock: () => "22:00",
      tick: () => tick,
      ticksPerSecond: 10,
      damageMode: () => "off",
      renderKnot: () => [],
      toastMs: 1,
    });
    return { bus, ui, hud, at: (t: number) => (tick = t), set: (patch: Partial<DomainState>) => (domain = { ...domain, ...patch }) };
  };
  const zero = { x: 0, y: 0, z: 0 };

  it("reads capacity and buffs from the domain and times the dash, shorter with coffee", () => {
    const { bus, hud, at, set } = setup();
    set({ buffs: [{ id: "regen", left: 29.4 }] });
    bus.emit("Dashed", { entityId: 1, air: false, at: zero });
    const first = hud.sync(undefined, false, true);
    expect(first.capacity?.max).toBeGreaterThan(0);
    expect(first.buffs).toEqual([{ id: "regen", name: "buff.regen.name", left: 30, total: 120 }]);
    expect(first.dash).toEqual({ cooldown: DASH_COOLDOWN, total: DASH_COOLDOWN });
    expect(hud.dashing).toBe(true);
    at(100);
    expect(hud.sync(undefined, false, true).dash?.cooldown).toBe(0);
    expect(hud.dashing).toBe(false);
    set({ buffs: [{ id: "quick_cooldown", left: 60 }] });
    bus.emit("Dashed", { entityId: 1, air: false, at: zero });
    expect(hud.sync(undefined, false, true).dash?.total).toBe(1);
  });

  it("toasts a reflected bullet of the player only", () => {
    vi.useFakeTimers();
    const { bus, ui } = setup();
    bus.emit("ProjectileReflected", { defenderId: 2, attackerId: 1, at: zero, to: zero, hitEntity: null });
    expect(ui.getState().toasts).toEqual([]);
    bus.emit("ProjectileReflected", { defenderId: 1, attackerId: 3, at: zero, to: zero, hitEntity: 3 });
    expect(ui.getState().toasts.at(-1)).toMatchObject({ title: "Bullet deflected", text: "The blade sent the bullet back to the shooter" });
    patchUi(ui, { settings: { ...ui.getState().settings, locale: "pl" } });
    bus.emit("ProjectileReflected", { defenderId: 1, attackerId: 3, at: zero, to: zero, hitEntity: 3 });
    expect(ui.getState().toasts.at(-1)).toMatchObject({ title: "Pocisk odbity", text: "Ostrze odesłało kulę do strzelca" });
    vi.useRealTimers();
  });

  it("shows the disguise from the domain, marks who saw through it and warns when it is blown", () => {
    const { bus, ui, hud, set } = setup();
    set({ disguise: { role: "tessen_guard", blown: false } });
    expect(hud.sync(undefined, false, true).disguise).toEqual({ role: "tessen_guard", label: "Disguise: Tessen security", blown: false });
    set({ disguise: { role: "tessen_guard", blown: true } });
    bus.emit("DisguiseBlown", { observerId: 9, role: "tessen_guard" });
    expect(hud.sync(undefined, false, true).disguise?.blown).toBe(true);
    expect(ui.getState().toasts.at(-1)).toMatchObject({ title: "Cover blown", text: "Disguise: Tessen security: someone recognized you" });
    patchUi(ui, { settings: { ...ui.getState().settings, locale: "pl" } });
    expect(hud.sync(undefined, false, true).disguise?.label).toBe("Przebranie: ochrona Tessen");
    bus.emit("DisguiseBlown", { observerId: 9, role: "tessen_guard" });
    expect(ui.getState().toasts.at(-1)).toMatchObject({ title: "Przykrywka spalona", text: "Przebranie: ochrona Tessen: ktoś cię rozpoznał" });
    expect([...hud.enforcers]).toEqual([9]);
    set({ disguise: { role: null, blown: false } });
    bus.emit("DisguiseChanged", { role: null });
    expect(hud.sync(undefined, false, true).disguise).toBeNull();
    expect(hud.enforcers.size).toBe(0);
  });

  it("lists hooks of the running contract, clears them with the contract and brings saved ones back", () => {
    const { bus, ui, hud, set } = setup();
    bus.emit("ContractHookFound", { contractId: "c1", hookId: "h1", text: "Strażnik pali o 23:00 za magazynem." });
    bus.emit("ContractHookFound", { contractId: "c1", hookId: "h1", text: "Strażnik pali o 23:00 za magazynem." });
    expect(ui.getState().contractHooks).toEqual([{ id: "h1", text: "Strażnik pali o 23:00 za magazynem." }]);
    // The toast for a new lead speaks the player's language (ADR-0056).
    expect(ui.getState().toasts.at(-1)).toMatchObject({ title: "New lead" });
    patchUi(ui, { settings: { ...ui.getState().settings, locale: "pl" } });
    bus.emit("ContractHookFound", { contractId: "c1", hookId: "h2", text: "x" });
    expect(ui.getState().toasts.at(-1)).toMatchObject({ title: "Nowy trop" });
    patchUi(ui, { settings: { ...ui.getState().settings, locale: "en" } });
    bus.emit("ContractFailed", { contractId: "c1" } as never);
    expect(ui.getState().contractHooks).toEqual([]);
    const hook = CONTRACT_HOOKS[0]!;
    set({ contracts: { active: null, completed: 0, hooks: [hook.id, "unknown"] } });
    hud.reset();
    expect(ui.getState().contractHooks).toEqual([{ id: hook.id, text: "Every hour the crew boss steps aside on his own" }]);
  });

  it("writes a hook's line, sim-keyed, in the player's language and rewrites it on a change (ADR-0056)", () => {
    const { bus, ui, hud } = setup();
    bus.emit("ContractHookFound", { contractId: "c1", hookId: "hook_retrieve_1", text: "hook.retrieve_1" });
    const en = "After midnight the stash's second guard goes out for ramen for a quarter of an hour";
    expect(ui.getState().contractHooks).toEqual([{ id: "hook_retrieve_1", text: en }]);
    expect(ui.getState().toasts.at(-1)).toMatchObject({ text: en });
    expect(hud.sync(undefined, false, true).contractHooks).toBeUndefined();
    patchUi(ui, { settings: { ...ui.getState().settings, locale: "pl" } });
    expect(hud.sync(undefined, false, true).contractHooks).toEqual([{ id: "hook_retrieve_1", text: "Po północy drugi strażnik skrytki idzie na kwadrans po ramen" }]);
  });
});

describe("debrief variation", () => {
  it("lists the variation when the contract carries one", () => {
    const e = { contractId: "c1", badges: [], rank: "B", reward: 100, bonus: 0, styleBonus: 0, seconds: 10 } as const;
    const contract = { id: "c1", kind: "eliminate", siteId: "koi_back", targets: 1, reward: 100, status: "cleared", variation: { modifiers: ["night_only", "bodyguards"], security: "lockdown", trait: "drinker", twist: "setup" } };
    expect(debriefVm(e, contract as never).variation).toEqual({ labels: ["night only", "bodyguards", "lockdown", "target drinks"], twist: "setup" });
    // Polish word for word as before (ADR-0056).
    expect(debriefVm(e, contract as never, "pl").variation).toEqual({ labels: ["tylko nocą", "ochroniarze", "blokada", "cel pije"], twist: "wystawka" });
    expect(debriefVm(e, null).variation).toBeUndefined();
  });
});

describe("minimap of wave 2", () => {
  const contracts = { active: { id: "c1", siteId: "koi_back", targets: 1, reward: 1, status: "active" }, completed: 0 } as const;
  const player = (x: number, prevX: number, sprinting = false) =>
    ({ id: 1, player: true, position: { x, y: 0, z: 0 }, prevPosition: { x: prevX, y: 0, z: 0 }, yaw: 0, posture: { sprinting } }) as unknown as Entity;

  it("shows a target as an area, terminals only with a contract, and enforcers only in disguise", () => {
    const track = createMinimapTracker();
    const hired = { id: 5, key: "c1-g0", tag: "contract:c1", health: { current: 80, max: 80 }, position: { x: 3, y: 0, z: 13 } } as unknown as Entity;
    const terminal = { id: 6, key: "term", position: { x: 9, y: 0, z: 9 }, interactable: { kind: "terminal", dialogueId: "t" } } as unknown as Entity;
    const guard = { id: 7, key: "guard", health: { current: 50, max: 50 }, position: { x: 4, y: 0, z: 4 } } as unknown as Entity;
    const a = track([player(0, 0), hired, terminal, guard], [], contracts, { ticksPerSecond: 60, disguised: true, enforcers: new Set([7]) });
    expect(a.mapMarkers.find((m) => m.id === "c1-g0")).toEqual({ id: "c1-g0", kind: "target", x: 0, z: 16, radius: TARGET_AREA_RADIUS });
    expect(a.mapMarkers.map((m) => m.kind)).toEqual(["target", "target", "enforcer"]);
    const b = track([player(0, 0), hired, terminal, guard], [], { active: null, completed: 1 }, { ticksPerSecond: 60 });
    expect(b.mapMarkers).toEqual([]);
  });

  it("marks only the job the HUD shows", () => {
    const track = createMinimapTracker();
    const courier = { id: 4, key: "courier", tag: "hebi_courier", health: { current: 80, max: 80 }, position: { x: 1, y: 0, z: 43 } } as unknown as Entity;
    const hired = { id: 5, key: "c1-g0", tag: "contract:c1", health: { current: 80, max: 80 }, position: { x: 3, y: 0, z: 13 } } as unknown as Entity;
    const ids = (focus: "story" | "contract") => track([player(0, 0), courier, hired], [], contracts, { ticksPerSecond: 60, focus }).mapMarkers.map((m) => m.id);
    expect(ids("story")).toEqual(["courier"]);
    expect(ids("contract")).toEqual(["c1-g0"]);
    expect(mapFocus(createDomainState())).toBe("story");
  });

  it("G-1073: marks the job's site from its data while none of its targets is in the world", () => {
    const track = createMinimapTracker();
    const site = { x: 659.5, z: 74.5 };
    const hired = { id: 5, key: "c1-g0", tag: "contract:c1", health: { current: 80, max: 80 }, position: { x: 3, y: 0, z: 13 } } as unknown as Entity;
    const asleep = track([player(0, 0)], [], contracts, { ticksPerSecond: 60, focus: "contract", site });
    expect(asleep.mapMarkers).toEqual([{ id: "site:c1", kind: "target", x: 656, z: 72, radius: TARGET_AREA_RADIUS }]);
    // In the world, its targets take over; on the story's job, or without a site, nothing.
    expect(track([player(0, 0), hired], [], contracts, { ticksPerSecond: 60, focus: "contract", site }).mapMarkers.map((m) => m.id)).toEqual(["c1-g0"]);
    expect(track([player(0, 0)], [], contracts, { ticksPerSecond: 60, focus: "story", site }).mapMarkers).toEqual([]);
    expect(track([player(0, 0)], [], contracts, { ticksPerSecond: 60, focus: "contract", site: null }).mapMarkers).toEqual([]);
  });

  it("G-1073: takes a job's site from the thing to take, where the crew comes for, or the crew's first post; none for a delivery", () => {
    const job = (kind: string, siteId: string) => ({ id: "c1", kind, siteId, targets: 2, reward: 1, status: "active" }) as never;
    expect(contractSiteSpot(job("eliminate", "kanal_bridge"))).toEqual(CONTRACT_SITE_SPAWNS.kanal_bridge[0]);
    expect(contractSiteSpot(job("retrieve", "hebi_stash"))).toEqual(CONTRACT_ITEM_SPOTS.hebi_stash);
    expect(contractSiteSpot(job("protect", "raid_east"))).toEqual(STALL_KEEPERS.oyaji);
    expect(contractSiteSpot(job("hack", "quay_terminal"))).toEqual(W3_TERMINAL_SPOTS.quay_terminal);
    expect(contractSiteSpot(job("delivery", "hana_stall"))).toBeNull();
  });

  it("zooms out with speed and after a dash, looks ahead while moving, and keeps still on the metro", () => {
    const track = createMinimapTracker();
    const still = track([player(0, 0)], [], contracts, { ticksPerSecond: 60 });
    expect(still.mapZoom).toBe(1);
    expect(still.mapPlayer?.moving).toBeUndefined();
    let run = still;
    for (let i = 0; i < 30; i++) run = track([player(0.1, 0, true)], [], contracts, { ticksPerSecond: 60 });
    expect(run.mapZoom).toBe(MAP_ZOOM_RUN);
    expect(run.mapPlayer?.moving).toBe(true);
    let dash = run;
    for (let i = 0; i < 30; i++) dash = track([player(0.1, 0)], [], contracts, { ticksPerSecond: 60, dashing: true });
    expect(dash.mapZoom).toBe(MAP_ZOOM_DASH);
    let ride = dash;
    for (let i = 0; i < 30; i++) ride = track([player(0.5, 0)], [], contracts, { ticksPerSecond: 60, riding: true });
    expect(ride.mapZoom).toBe(1);
    expect(ride.mapPlayer?.moving).toBeUndefined();
  });
});
