import type {
  CameraIntents,
  CharacterIntents,
  ContractIntents,
  DialogueIntents,
  EndScreenIntents,
  DifficultyIntents,
  GraphicsIntents,
  HackIntents,
  JournalIntents,
  LootIntents,
  MapIntents,
  MetroIntents,
  PartIntents,
  PhoneIntents,
  ProgressionIntents,
  RadioIntents,
  SessionIntents,
  SettingsIntents,
  ShopIntents,
  StartSaveIntents,
  UiIntents,
  WaitIntents,
} from "@seki/ui";
import type { Controllers } from "./controllers/compose";
import type { SimRef } from "./controllers/shared";

/** Every method name of an intents interface, once: the compiler checks the list is complete. */
type Keys<I> = { readonly [K in keyof I]-?: true };

/** The methods of `impl` named in `keys`, bound to it: one controller's part of the intents. */
const part = <I extends object>(impl: I, keys: Keys<I>): I => {
  const out: Partial<I> = {};
  for (const key of Object.keys(keys) as (keyof I)[]) {
    const method = impl[key];
    out[key] = typeof method === "function" ? method.bind(impl) : method;
  }
  return out as I;
};

/** Runs a command to the game (`SessionLoop.command`). */
export type RunCommand = <T>(work: () => T) => T;

/** `intents` whose every call is a command to the game: one an error cuts short leaves it known to be half done (G-2190). */
const commands = <I extends object>(run: RunCommand, intents: I): I =>
  Object.fromEntries(Object.entries(intents).map(([name, call]) => [name, (...args: unknown[]) => run(() => (call as (...args: unknown[]) => unknown)(...args))])) as I;

/** The session's intents in two parts: the course of the game (`SessionFlow`) and the saves (`SaveController`). */
export type SaveIntents = Pick<SessionIntents, "save" | "load" | "exportSave" | "importSave" | "refreshSlots">;
export type FlowIntents = Omit<SessionIntents, keyof SaveIntents>;
const PARTS: Keys<PartIntents> = { partFailed: true };
const FLOW: Keys<FlowIntents> = { newGame: true, retryLoading: true, resume: true, pause: true, quitToTitle: true };
const SAVES: Keys<SaveIntents> = { save: true, load: true, exportSave: true, importSave: true, refreshSlots: true };
const DIALOGUE: Keys<DialogueIntents> = { choose: true, closeDialogue: true, skipLine: true, skipLines: true };
const SHOP: Keys<ShopIntents> = {
  buyCyberware: true,
  buyItem: true,
  sellItem: true,
  repairItem: true,
  upgradeBackpack: true,
  installCyberwareItem: true,
  removeCyberware: true,
  respec: true,
  closeShop: true,
  talkToShopkeeper: true,
};
const LOOT: Keys<LootIntents> = { takeLoot: true, closeLoot: true, carryBody: true };
type PreviewIntents = Pick<CharacterIntents, "setPreviewViewport" | "rotatePreview" | "resetPreview">;
const PREVIEW: Keys<PreviewIntents> = { setPreviewViewport: true, rotatePreview: true, resetPreview: true };
type MenuIntents = Omit<CharacterIntents, keyof PreviewIntents>;
const CHARACTER: Keys<MenuIntents> = {
  openCharacterScreen: true,
  closeCharacterScreen: true,
  equip: true,
  unequip: true,
  useItem: true,
  dropItem: true,
  installMod: true,
  removeMod: true,
};
const PROGRESSION: Keys<ProgressionIntents> = { spendAttributePoint: true, spendPerkPoint: true };
const SETTINGS: Keys<SettingsIntents> = { changeSettings: true, bindKey: true, resetControls: true, reload: true };
const DIFFICULTY: Keys<DifficultyIntents> = { setDifficulty: true };
const CAMERA: Keys<CameraIntents> = { setFieldOfView: true };
const GRAPHICS: Keys<GraphicsIntents> = { setGraphicsEffect: true, setRenderResolution: true };
const PHONE: Keys<PhoneIntents> = { openPhone: true, closePhone: true, readThread: true };
const CONTRACT: Keys<ContractIntents> = { dismissDebrief: true };
const MAP: Keys<MapIntents> = { setWaypoint: true, clearWaypoint: true };
const HACK: Keys<HackIntents> = { setScan: true, pickQuickhack: true, submitBreach: true };
const METRO: Keys<MetroIntents> = { selectMetroStop: true, buyMetroTicket: true, closeMetro: true };
const RADIO: Keys<RadioIntents> = { setRadioStation: true, nextRadioStation: true };
const WAIT: Keys<WaitIntents> = { openWait: true, closeWait: true, waitHours: true };
const END: Keys<EndScreenIntents> = { closeEndScreen: true };
const STARTS: Keys<StartSaveIntents> = { startW3Slice: true };

/** The journal has no controller: following an entry is one command to the simulation. */
const journalIntents = (sim: SimRef): JournalIntents => ({
  trackQuest: (questId) => sim().enqueue({ type: "track-quest", questId }),
  trackCrime: (id) => sim().enqueue({ type: "track-street-crime", id }),
});

/** The controllers' intents that change the game: its commands. */
const gameIntents = (c: Controllers, sim: SimRef) => ({
  ...part<DialogueIntents>(c.dialogue, DIALOGUE),
  ...part<ShopIntents>(c.shop, SHOP),
  ...part<LootIntents>(c.loot, LOOT),
  ...part<MenuIntents>(c.character, CHARACTER),
  ...part<ProgressionIntents>(c.progression, PROGRESSION),
  ...part<DifficultyIntents>(c.difficulty, DIFFICULTY),
  ...part<PhoneIntents>(c.phone, PHONE),
  ...part<ContractIntents>(c.hud, CONTRACT),
  ...journalIntents(sim),
  ...part<HackIntents>(c.hack, HACK),
  ...part<MetroIntents>(c.metro, METRO),
  ...part<WaitIntents>(c.wait, WAIT),
  ...part<EndScreenIntents>(c.endScreen, END),
});

/** And those of the page and the player's settings, which leave the game as it is. */
const pageIntents = (c: Controllers) => ({
  ...part<PreviewIntents>(c.character, PREVIEW),
  ...part<SettingsIntents>(c.settings, SETTINGS),
  ...part<CameraIntents>(c.settings, CAMERA),
  ...part<GraphicsIntents>(c.graphics, GRAPHICS),
  ...part<MapIntents>(c.gps, MAP),
  ...part<RadioIntents>(c.radio, RADIO),
  ...part<StartSaveIntents>(c.starts, STARTS),
});

/** The session's own parts of the intents, and how it runs a command. */
export interface SessionPartsOfIntents {
  readonly flow: FlowIntents;
  readonly saves: SaveIntents;
  readonly parts: PartIntents;
  readonly run: RunCommand;
}

/** What the UI gets (`GameUi`'s `intents`): the session's own intents and each controller's part, the commands to the game through `run`. */
export const composeIntents = ({ flow, saves, parts, run }: SessionPartsOfIntents, c: Controllers, sim: SimRef): UiIntents => ({
  ...part<FlowIntents>(flow, FLOW),
  ...part<SaveIntents>(saves, SAVES),
  ...commands(run, { ...part<PartIntents>(parts, PARTS), ...gameIntents(c, sim) }),
  ...pageIntents(c),
});
