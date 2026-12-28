import { WakeController } from "./wake-controller";
import { type DomainEvents, type EventBus, type SaveSnapshot, formatClock, typicalWeather, weatherAt } from "@seki/core";
import type { NarrativeRuntime } from "@seki/narrative";
import { SIM_HZ } from "@seki/sim";
import { type RadioStationId, type Screen, patchUi } from "@seki/ui";
import { bindHaptics } from "../haptics";
import { bindEventPresenter } from "../event-presenter";
import { stationOfDistrict } from "../metro";
import { type KnotLines, type KnotPool, createKnotLines, createKnotPool, createKnotRenderer } from "../phone";
import { type Panels, createPanels } from "../panels";
import type { GameSessionDeps } from "../session-deps";
import { Wave1Hud } from "../wave1-hud";
import { Wave2Hud } from "../wave2-hud";
import { MetroController } from "./metro-controller";
import { MetroScenes } from "./metro-scenes";
import { RadioController } from "./radio-controller";
import { CharacterMenuController } from "./character-menu-controller";
import { DialogueController } from "./dialogue-controller";
import { HackController } from "./hack-controller";
import { HintSync } from "./hint-sync";
import { GpsController } from "./gps-controller";
import { HudSync } from "./hud-sync";
import { LootController } from "./loot-controller";
import { PhoneController } from "./phone-controller";
import { autosaveView } from "../presenters/autosave";
import { showPrompt } from "../presenters/prompt";
import { AutosaveController } from "./autosave-controller";
import { SaveController } from "./save-controller";
import { SettingsController } from "./settings-controller";
import { StartSaveController } from "./start-save-controller";
import { GraphicsEffectsController } from "./graphics-effects-controller";
import { SiteTextsController } from "./site-texts-controller";
import { type Focus, type SimRef, focusOf, pushToastTimed } from "./shared";
import { ShopController } from "./shop-controller";
import { TakedownController } from "./takedown-controller";
import { CarryController } from "./carry-controller";
import { DifficultyController } from "./difficulty-controller";
import { ProgressionController } from "./progression-controller";
import { WaitController } from "./wait-controller";
import { EndScreenController } from "./end-screen-controller";
import { WeatherController } from "./weather";

/** What the controllers need from the session that composes them. */
export interface SessionHooks {
  readonly bus: EventBus<DomainEvents>;
  readonly narrative: NarrativeRuntime;
  readonly sim: SimRef;
  screen(): Screen;
  inControl(): boolean;
  setScreen(screen: Screen): void;
  /** Violence cut a conversation, the shop or a bag short. */
  interrupt(): void;
  /** Replaces the running game with a loaded snapshot; `play` runs once it is on screen. */
  restore(snapshot: SaveSnapshot, play?: () => void): void;
  /** A start that waits for the storage is asked for; the answer tells whether it is still the last one (`SessionFlow.askStart`). */
  askStart(): () => boolean;
  /** For work of the running game that ends later: the answer tells whether that game still runs (`SessionFlow.thisGame`). */
  thisGame(): () => boolean;
  /** An error cut a step of the running game or a command to it short (`SessionLoop.broken`, G-2180). */
  broken(): boolean;
  /** The last frame threw (`GameSession.pictureLost`). */
  pictureLost(): boolean;
}

/** The controllers of one game session (ADR-0031). */
export interface Controllers {
  /** Every panel by what it does to the game (H10). */
  readonly panels: Panels;
  readonly focus: Focus;
  readonly hints: HintSync;
  readonly dialogue: DialogueController;
  readonly wake: WakeController;
  readonly shop: ShopController;
  readonly loot: LootController;
  readonly character: CharacterMenuController;
  readonly settings: SettingsController;
  readonly graphics: GraphicsEffectsController;
  /** The building sites' boards in the player's language (ADR-0087 stage 2). */
  readonly siteTexts: SiteTextsController;
  readonly phone: PhoneController;
  readonly hack: HackController;
  readonly saves: SaveController;
  /** The start saves of the new game's setup (ADR-0082: W-3's slice). */
  readonly starts: StartSaveController;
  readonly autosave: AutosaveController;
  readonly wave1: Wave1Hud;
  readonly hud: HudSync;
  /** The waypoint and the GPS route (ADR-0106). */
  readonly gps: GpsController;
  // Wave 2 (ADR-0035).
  readonly wave2: Wave2Hud;
  readonly metro: MetroController;
  readonly radio: RadioController;
  // Takedowns (ADR-0065).
  readonly takedown: TakedownController;
  readonly carry: CarryController;
  // Difficulty (ADR-0066).
  readonly difficulty: DifficultyController;
  // Character progression (ADR-0059).
  readonly progression: ProgressionController;
  // Waiting (the `wait` command, ADR-0017).
  readonly wait: WaitController;
  // The end screen after the main thread (ADR-0095 stage 2).
  readonly endScreen: EndScreenController;
  /** The sky for the renderer and the sound (ADR-0112). */
  readonly weather: WeatherController;
}

/** The metro and the radio: their ink pools come from one knot renderer shared with the phone. */
const createTravel = (deps: GameSessionDeps, s: SessionHooks, lines: KnotLines, focus: Focus, settings: SettingsController, wave1: Wave1Hud, weather: WeatherController, canOpen: () => boolean) => {
  const { ui, audio, render } = deps;
  const domain = () => s.sim().domain;
  const metro = new MetroController({
    bus: s.bus,
    sim: s.sim,
    thisGame: s.thisGame,
    ui,
    audio,
    render,
    focus,
    canOpen,
    // The kiosk's own rule (ADR-0034): a running contract, active or cleared, with heat on.
    guarded: () => wave1.heatLevel > 0 && s.sim().domain.contracts.active !== null,
    scenes: new MetroScenes({ lines, sim: s.sim, weather: () => weather.now().id }),
    toast: (title, text) => pushToastTimed(ui, "system", title, text),
    ...(deps.tiles ? { tiles: deps.tiles } : {}),
  });
  const pools = new Map<RadioStationId, KnotPool>();
  const radio = new RadioController({
    ui,
    audio,
    changeSettings: (patch) => settings.changeSettings(patch),
    inserts: (station) => {
      let pool = pools.get(station);
      if (!pool) pools.set(station, (pool = createKnotPool(lines, `radio_${station}_`, domain)));
      return pool;
    },
    toast: (title, text) => pushToastTimed(ui, "radio", title, text),
  });
  return { metro, radio };
};

/**
 * Builds the controllers and binds the event presenter. The order on the bus matters: hints,
 * then the talk target (dialogue), then the presenter, then the wave 1 HUD.
 */
export const createControllers = (deps: GameSessionDeps, s: SessionHooks): Controllers => {
  const { bus, sim } = s;
  const { ui, audio, render } = deps;
  const panels = createPanels(() => controllers);
  // The prompt as the simulation holds it, not the last event: after a load that event was the old game's.
  // It settles as a panel opens or closes, so the UI hears there what the panels keep shut.
  const focusChanged = (wantsPointer: boolean): void => {
    patchUi(ui, panels.blocks);
    deps.onFocusChange?.(wantsPointer);
  };
  const focus = focusOf(focusChanged, s.inControl, () => showPrompt(ui, sim().session.focusPrompt));
  const hints = new HintSync({ bus, sim, ui, host: deps.hints, touch: deps.touch });
  // A shopkeeper's talk ends in the counter when its shop line is picked (ADR-0101, 13.12).
  const dialogue = new DialogueController({ bus, narrative: s.narrative, sim, ui, render, audio, focus, openShop: (shopId, id) => shop.open(shopId, id) });
  const shop = new ShopController({ sim, ui, focus, talk: (id) => dialogue.open(id) });
  const loot = new LootController({ sim, ui, focus });
  const endScreen = new EndScreenController({ sim, ui, focus });
  // Set below; the presenter only calls its hooks once the game runs.
  let metro: MetroController | null = null;
  // Playing, and no panel up that the kiosk and an encounter wait for.
  const free = () => s.screen() === "playing" && !panels.anyOpen("blocksScenes");
  bindEventPresenter(bus, render, audio, ui, {
    playerId: () => sim().player()?.id ?? null,
    drivingId: () => sim().session.driving,
    playerAt: () => sim().player()?.position ?? null,
    playSeconds: () => sim().tick / SIM_HZ,
    onDialogue: (id) => dialogue.open(id),
    // A ticket kiosk opens the line map, not ink (ADR-0034, ADR-0035).
    onMetro: (station) => {
      const from = station ?? stationOfDistrict(sim().district);
      if (from && metro) metro.open(from);
      else sim().enqueue({ type: "end-dialogue" });
    },
    onEncounter: (knot) => {
      if (free()) dialogue.open(knot);
    },
    onPlayerDied: () => s.setScreen("dead"),
    onDialogueInterrupted: () => s.interrupt(),
    onLoot: (key) => loot.open(key),
  });
  // The phone buzzes for the player's shots, hits, kills, hard landings and death (setting "haptics").
  if (deps.haptics) bindHaptics(bus, deps.haptics, () => sim().player()?.id ?? null, () => ui.getState().settings.haptics);
  const lines = createKnotLines(deps.story, () => ui.getState().settings.locale);
  const hudHooks = {
    playerId: () => sim().player()?.id ?? null,
    domain: () => sim().domain,
    clock: () => formatClock(sim().clock),
    tick: () => sim().tick,
    ticksPerSecond: SIM_HZ,
    damageMode: () => ui.getState().settings.damageNumbers,
    renderKnot: createKnotRenderer(lines, () => ui.getState().settings.locale),
    // The run's own sky, as the simulation reads it (the quickhacks' cost in a storm), not the debug page's held one.
    weather: () => weatherAt(sim().seed, sim().clock),
  };
  const wave1 = new Wave1Hud(bus, ui, hudHooks);
  const wave2 = new Wave2Hud(bus, ui, hudHooks);
  const settings = new SettingsController(ui, deps.settings);
  const graphics = new GraphicsEffectsController(ui, settings, render);
  const siteTexts = new SiteTextsController(ui, render);
  const held = deps.weather ? typicalWeather(deps.weather) : null;
  const weather = new WeatherController({ sim, render, audio, forced: () => held });
  const travel = createTravel(deps, s, lines, focus, settings, wave1, weather, free);
  metro = travel.metro;
  const hack = new HackController({ sim, ui, audio, focus, inControl: s.inControl });
  const character: CharacterMenuController = new CharacterMenuController({ sim, ui, focus, preview: deps.preview, canOpen: () => s.screen() === "playing" && !panels.anyOpen("blocksMenus"), syncHud: () => hud.sync() });
  const phone = new PhoneController({ ui, audio, focus, canOpen: () => s.screen() === "playing" && !panels.anyOpen("blocksPhone"), readThread: (from) => wave1.readThread(from) });
  const gps = new GpsController(ui, deps.workClock ?? null, deps.tiles);
  const hud: HudSync = new HudSync({
    sim,
    gps,
    ...(deps.tiles ? { tiles: deps.tiles } : {}),
    ui,
    render,
    audio,
    wave1,
    wave2,
    panels: {
      screen: s.screen,
      blocks: () => panels.blocks,
      talking: () => panels.anyOpen("holdsBanners"),
      riding: () => travel.metro.riding,
      characterOpen: () => character.isOpen,
      loot: () => loot.lootFrame(),
      trade: () => shop.tradeFrame(),
    },
  });
  // A takedown's grip is not in the save (G-253): the save waits for its end.
  const canSave = () => sim().session.takedown === null && !panels.anyOpen("blocksSave") && s.screen() !== "dead" && s.screen() !== "title" && s.screen() !== "loading";
  // A flight is not in the save (G-335): no fall speed, peak or mantle, so it would load standing
  // still in mid-air. A ladder is resumed on load (the ladder system, `resumeOnLadderTop`).
  const airborne = () => {
    const p = sim().player();
    return p !== undefined && (p.fall !== undefined || p.mantle !== undefined);
  };
  const saves = new SaveController({ persistence: deps.persistence, ui, audio, narrative: s.narrative, sim, now: deps.now, canSave, airborne, restore: s.restore, askStart: s.askStart, thisGame: s.thisGame, ...(deps.download ? { download: deps.download } : {}) });
  const starts = new StartSaveController({ write: (slot, snapshot) => saves.writeSnapshot(slot, snapshot), ui, seed: deps.seed, now: deps.now, askStart: s.askStart, load: (slot, play) => saves.loadAsync(slot, play) });
  const autosave = new AutosaveController({
    bus,
    sim,
    thisGame: s.thisGame,
    enabled: () => ui.getState().settings.autosave,
    // In control (no panel, menu, breach or kiosk) or paused from there, out of combat, alive,
    // the story not over. A phone player often pauses before switching apps. Nor over the last good save while no
    // picture gets through, or once that stopped the game: a load of what cannot be drawn would end the same (G-2190).
    safe: () => ui.getState().stopped === null && !s.pictureLost() && (s.inControl() || s.screen() === "paused") && canSave() && !hud.inCombat && !sim().session.gameOver && (sim().player()?.health?.current ?? 0) > 0,
    airborne,
    broken: s.broken,
    write: (slot) => saves.write(slot),
    view: autosaveView(ui, audio),
    ...(deps.autosaveIntervalTicks ? { intervalTicks: deps.autosaveIntervalTicks } : {}),
  });
  const takedown = new TakedownController(sim);
  const carry = new CarryController(sim);
  const difficulty = new DifficultyController({ sim, ui, screen: s.screen });
  const progression = new ProgressionController({ sim, menuOpen: () => character.isOpen, syncHud: () => hud.sync() });
  const facts = () => ({ fighting: hud.fightOn, airborne: airborne() });
  const canOpenWait = () => s.screen() === "playing" && !panels.anyOpen("blocksWait");
  const wait: WaitController = new WaitController({ sim, ui, audio, focus, screen: s.screen, setScreen: s.setScreen, canOpen: canOpenWait, facts, syncHud: () => hud.frame() });
  const wake = new WakeController({ sim, bus, render });
  const controllers: Controllers = { panels, focus, hints, dialogue, wake, shop, loot, character, settings, graphics, siteTexts, phone, hack, saves, starts, autosave, wave1, hud, gps, wave2, takedown, carry, difficulty, progression, wait, endScreen, weather, ...travel };
  return controllers;
};
