import { expect } from "vitest";
import {
  type AudioPort,
  type CameraMode,
  type DespawnReason,
  type DomainState,
  EMPTY_INPUT,
  type EntityId,
  type EffectDescriptor,
  type InputFrame,
  QUEST_ECHO,
  type RenderPort,
  type Transform,
  type LightningStrike,
  type Weather,
  contractTag,
  grantWeapon,
  progressFlag,
} from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { createUiStore } from "@seki/ui";
import { CONTRACT_SITE_SPAWNS, FIXER_SPAWN, ground } from "@seki/sim";
import { GameSession, RECALL_CALM_TICKS } from "../src/game-session";

/** Shared drivers of the main-thread acceptance tests (act I in m3-loop, act II in m3-lustro-loop). */

export class FakeRender implements RenderPort {
  effects: EffectDescriptor["kind"][] = [];
  despawns: [EntityId, DespawnReason][] = [];
  /** The last transform each view got. */
  transforms = new Map<EntityId, Transform>();
  spawn(id: EntityId, _view: unknown, t: Transform) {
    this.transforms.set(id, t);
  }
  updateTransform(id: EntityId, t: Transform) {
    this.transforms.set(id, t);
  }
  despawn(id: EntityId, reason: DespawnReason) {
    this.despawns.push([id, reason]);
  }
  clear() {}
  setCameraMode(_m: CameraMode) {}
  attachCamera() {}
  playEffect(e: EffectDescriptor) {
    this.effects.push(e.kind);
  }
  setAppearance() {}
  /** Every sky handed to it (ADR-0112). */
  weathers: Weather[] = [];
  /** The strikes of lightning handed over at their moments (ADR-0112). */
  strikes: LightningStrike[] = [];
  setWeather(w: Weather, strike?: LightningStrike) {
    if (strike) {
      this.strikes.push(strike);
      return;
    }
    this.weathers.push(w);
  }
}
const audio: AudioPort = { play() {}, stopAll() {} };

export const frame = (p: Partial<InputFrame> = {}): InputFrame => ({ ...EMPTY_INPUT, ...p });

export const setup = (store = new MemorySaveStore(), sound: AudioPort = audio, seed = 77, onFocusChange: (wantsPointer: boolean) => void = () => {}) => {
  const render = new FakeRender();
  const ui = createUiStore();
  const persistence = new SavePersistence(store);
  const session = new GameSession({ render, audio: sound, persistence, ui, story: STORY_SOURCE, seed: () => seed, now: () => new Date(2026, 9, 27), onFocusChange });
  return { session, ui, render, store };
};

/**
 * The city's first build as the file's fixture, not its first test's work (ADR-0046, ADR-0083 6.12):
 * a new game reads the content the city computes at its first need (ADR-0115: scenes, indexes, ways),
 * and a file of this project keeps it for its later games. Built in `beforeAll`, under its own hook
 * limit, it leaves the first test only its own work: on CI under coverage the first test of
 * `alchemia-ramp-pass` took 9-19 s against 2-7 s of the rest (5 runs of main, 5.12). Pattern: a
 * fixture of the module's scope (pytest's `scope="module"`), as `tools/city-cache/src/warm-city.ts`
 * is one of the session's for the shared project. `beforeAll(buildCity, CITY_BUILD_MS)`.
 */
export const buildCity = (): void => {
  setup().session.newGame();
};

/** The hook's own limit for `buildCity`: the first build is about 2 s here, up to ten times that on a busy CI shard under coverage. */
export const CITY_BUILD_MS = 60_000;

export type Ui = ReturnType<typeof createUiStore>;

/**
 * Kaito's Unity-9 in her hand, drawn, with 12 in the magazine and 48 rounds, handed over as the
 * first meeting does it (`grantWeapon`) but without the meeting: a new game has no weapon until
 * then (decision of 5.12). The game is reloaded from its own snapshot, so the pistol is in hand at
 * once, as the old start had it.
 */
export const giveKaitoPistol = (s: GameSession): void => {
  const snap = s.saves.snapshot();
  s.restore({ ...snap, domain: withKaitoPistol(snap.domain) }, false);
};

/** A domain with Kaito's Unity-9 in its slot, 12 loaded and 48 rounds, as `giveKaitoPistol` hands it over. */
export const withKaitoPistol = (d: DomainState): DomainState => {
  const g = grantWeapon(d, "unity9", 12, 48);
  return { ...d, inventory: g.inventory, equipment: g.equipment, ammo: g.ammo };
};

export const steps = (s: GameSession, n: number, input: InputFrame = EMPTY_INPUT) => {
  for (let i = 0; i < n; i++) s.step(input);
  s.render(0);
  s.pictureDrawn();
};

/**
 * Puts the player at (x, y, z); y is the floor she stands on (a roof, the overpass deck), by
 * default the ground of Lublin there (ADR-0045).
 */
export const teleport = (s: GameSession, x: number, z: number, yaw = 0, pitch = 0, y?: number) => {
  const p = s.sim.player()!;
  p.position = { x, y: y ?? ground(x, z).y, z };
  p.prevPosition = p.position;
  p.yaw = yaw;
  p.pitch = pitch;
};

/**
 * Where she stands to search an enemy's loot (`loot:<key>`): 1 m off it, away from the body lying by
 * a bag (one knocked out, G-918: the body's "Pick up" nearer her side, the bag reached round it), else
 * away from the weapon a dead one let fall (ADR-0119 E3): in its body, "Search the body"; its body
 * gone, the bag where it lay.
 */
export const pastBag = (s: GameSession, key: string): [x: number, z: number] => {
  const loot = s.sim.domain.loot.containers.find((c) => c.key === `loot:${key}`)!;
  const at = loot.position;
  const body = loot.body === undefined ? [...s.sim.world].find((e) => e.key === key && e.downed)?.position : undefined;
  const weapon = s.sim.domain.loot.containers.find((c) => c.key === `weapon:${key}`)?.position;
  const from = body ?? weapon ?? { x: at.x, z: at.z - 1 };
  const d = Math.hypot(at.x - from.x, at.z - from.z) || 1;
  return [at.x + (at.x - from.x) / d, at.z + (at.z - from.z) / d];
};

/** Where to stand to talk to Kaito: 1.5 m north of him, facing him. He is at the Neon Koi counter (G-034). */
export const nearKaito = (s: GameSession): [number, number, number] => {
  // Away from Shinsekai he is asleep with its chunk: the content says where he stands.
  const at = [...s.sim.world].find((e) => e.key === "fixer")?.position ?? FIXER_SPAWN.position;
  return [at.x, at.z + 1.5, Math.PI];
};

/** A spot to stand on: x, z, the yaw to face, and the floor (Lublin's ground by default). */
export type Spot = readonly [x: number, z: number, yaw: number, y?: number];

/**
 * How the acceptance tests get the player where the story needs her (the Strategy pattern, GoF):
 * put there at once (`TELEPORT`, the default), or walked there along the GPS route as a player
 * goes (`RouteWalker` in route-walker.ts, the route test T1 of docs/plany/trasa-2h.md).
 */
export interface Approach {
  /** To `spot` by the keyed character (or place); `spot` is read when the move starts. */
  to(s: GameSession, key: string, spot: () => Spot): void;
  /** Takes the keyed enemies down, one after another. */
  takeDown(s: GameSession, keys: readonly string[]): void;
}

export const TELEPORT: Approach = {
  to: (s, _key, spot) => {
    const [x, z, yaw, y] = spot();
    teleport(s, x, z, yaw, 0, y);
  },
  takeDown: (s, keys) => {
    for (const key of keys) shootDown(s, key);
  },
};

/**
 * Enter on a job's card still up from the last pay, as a player closes it before the next talk:
 * over a talk the card holds it till it is closed (G-1116). A no-op without a card.
 */
export const closeCard = (s: GameSession) => s.intents.dismissDebrief();

export const talkToKaito = (s: GameSession, go: Approach = TELEPORT) => {
  go.to(s, "fixer", () => nearKaito(s));
  closeCard(s);
  steps(s, 1, frame({ interact: true }));
};

const placeOf = (s: GameSession, key: string) => {
  const npc = [...s.sim.world].find((e) => e.key === key);
  expect(npc, `${key} is in the world`).toBeDefined();
  return npc!.position;
};

/** Walks up to the keyed NPC (1.5 m west of it, facing it, on its floor) and presses the interact key. */
export const talkTo = (s: GameSession, key: string, go: Approach = TELEPORT) => {
  go.to(s, key, () => {
    const at = placeOf(s, key);
    return [at.x - 1.5, at.z, Math.PI / 2, at.y];
  });
  closeCard(s);
  steps(s, 1, frame({ interact: true }));
};

/** The shop line of each shopkeeper's talk, in both languages (ink `open_shop`, 13.12). */
const SHOP_LINE = /^(Pokaż, co masz na półkach|Show me what's on the shelves|Pokaż towar|Show me the goods|Poproszę miskę|A bowl, please|To tylko na wynos|Takeaway, then)\./;

/**
 * A shopkeeper's talk is open: its shop line opens the counter (ADR-0101, addendum of 13.12).
 * Plot choices before it are taken first-choice-first, as `finishDialogue` does.
 */
export const pickShopLine = (s: GameSession, ui: Ui) => {
  // A job's card paid in this talk holds it till closed (G-1116), the counter too.
  closeCard(s);
  for (let guard = 0; guard < 10 && !ui.getState().shopOpen; guard++) {
    const choices = ui.getState().dialogue?.choices ?? [];
    const line = choices.find((c) => SHOP_LINE.test(c.text));
    s.intents.choose(line ? line.index : 0);
  }
  expect(ui.getState().shopOpen).toBe(true);
};

export const talkToMori = (s: GameSession, ui: Ui, go: Approach = TELEPORT) => {
  go.to(s, "mori", () => {
    const at = placeOf(s, "mori");
    return [at.x + 1.5, at.z, -Math.PI / 2, at.y];
  });
  closeCard(s);
  steps(s, 1, frame({ interact: true }));
  expect(ui.getState().shopOpen).toBe(false);
  expect(ui.getState().dialogue).not.toBeNull();
};

/** Mori's interaction opens the talk; its shelves line opens the clinic. */
export const openClinic = (s: GameSession, ui: Ui, go: Approach = TELEPORT) => {
  talkToMori(s, ui, go);
  pickShopLine(s, ui);
};

export const allText = (ui: Ui) => (ui.getState().dialogue?.lines ?? []).map((l) => l.text).join("\n");

/** Takes `pick` at every choice until the conversation ends, then closes it and lets the sim apply the commands. */
export const finishDialogue = (s: GameSession, ui: Ui, pick: number | string = 0) => {
  for (let guard = 0; guard < 10 && !ui.getState().dialogue?.ended; guard++) {
    const choices = ui.getState().dialogue?.choices ?? [];
    const found = typeof pick === "number" ? pick : choices.findIndex((c) => c.text.startsWith(pick));
    const index = found < 0 ? 0 : found;
    // A shopkeeper's shop line would leave the talk for the counter: the goodbye instead.
    s.intents.choose(SHOP_LINE.test(choices[index]?.text ?? "") ? choices.length - 1 : index);
  }
  expect(ui.getState().dialogue?.ended).toBe(true);
  s.intents.closeDialogue();
  steps(s, 1);
};

/** Firing positions 4 m from the target (offset x, offset z, yaw facing it); cover can block some of them. */
const ANGLES = [
  [0, -4, 0],
  [-4, 0, Math.PI / 2],
  [4, 0, -Math.PI / 2],
  [0, 4, Math.PI],
] as const;

/** Fires at the target until it drops, on its floor. Health is topped up so the run never hinges on luck. */
export const shootDown = (s: GameSession, key: string) => {
  for (let i = 0; i < 2000; i++) {
    const t = [...s.sim.world].find((e) => e.key === key);
    if (!t?.health) return; // dead: its corpse lies on (ADR-0119)
    const p = s.sim.player()!;
    if (p.health) p.health = { ...p.health, current: p.health.max };
    const [dx, dz, yaw] = ANGLES[Math.floor(i / 150) % ANGLES.length]!;
    teleport(s, t.position.x + dx, t.position.z + dz, yaw, 0.1, t.position.y);
    s.step(frame({ fire: true }));
  }
  throw new Error(`${key} survived`);
};

export const objective = (ui: Ui) => ui.getState().objective ?? "";

/** M0 from a new game: name from Kaito, the courier, payday. Ends with act I started. */
export const playFirstContract = (s: GameSession, ui: Ui, go: Approach = TELEPORT) => {
  s.newGame();
  talkToKaito(s, go);
  finishDialogue(s, ui);
  go.takeDown(s, ["courier"]);
  steps(s, 1);
  talkToKaito(s, go);
  finishDialogue(s, ui);
  expect(s.sim.domain.quests[QUEST_ECHO.id]).toEqual({ status: "active", stepIndex: 0 });
  expect(objective(ui)).toBe("Take a contract from Kaito and see it through (Neon Koi bar)");
};

/** Fragment 1, unlocked by a finished fixer contract. */
export const playContractFragment = (s: GameSession, ui: Ui, render: FakeRender, pick: number, go: Approach = TELEPORT) => {
  talkToKaito(s, go);
  s.intents.choose(0); // "Biorę robotę."
  s.intents.closeDialogue();
  steps(s, 1);
  const contract = s.sim.domain.contracts.active!;
  expect(objective(ui)).toContain("Take out the Hebi gangers");
  // The site may be off the street (under the Kanałowa footbridge): walk there so it streams in.
  const site = CONTRACT_SITE_SPAWNS[contract.siteId][0]!;
  go.to(s, "contract-site", () => [site.x, site.z - 3, 0]);
  steps(s, 1);
  go.takeDown(
    s,
    [...s.sim.world].filter((x) => x.tag === contractTag(contract.id)).map((e) => e.key!),
  );
  steps(s, 1);
  // A Hebi post by the site (Grodzka's, at the footbridge) may have fired at her too, and the
  // flashback after Kaito's talk waits for calm: back at the bar, out of its reach, first.
  go.to(s, "fixer", () => nearKaito(s));
  steps(s, RECALL_CALM_TICKS);

  render.effects = [];
  talkToKaito(s, go);
  steps(s, 1);
  expect(allText(ui)).toContain("Gdzie odpłynęłaś?");
  expect(s.sim.domain.flags).toContain(progressFlag("contract_completed", "echo_contract"));
  expect(s.sim.domain.character.memories).toContain("courier_case");
  expect(render.effects).toContain("memory-glitch");
  // The card comes up at the pay, over the talk, which waits till it is closed (G-1116).
  expect(ui.getState().debrief).not.toBeNull();
  closeCard(s);
  s.intents.choose(2); // "Nie dziś."
  s.intents.closeDialogue();
  steps(s, 1);

  // The flashback opens on its own once Kaito is done talking.
  expect(allText(ui)).toContain("Kagami Biotech");
  finishDialogue(s, ui, pick);
  expect(objective(ui)).toBe("Talk to Doctor Mori about what you saw (Mori's clinic)");
};

/** Fragment 2, unlocked by talking to the ripperdoc. */
export const playMoriFragment = (s: GameSession, ui: Ui, render: FakeRender, pick: number, go: Approach = TELEPORT) => {
  render.effects = [];
  talkToMori(s, ui, go);
  expect(allText(ui)).toContain("Moduł pamięci Kagami");
  finishDialogue(s, ui);
  expect(s.sim.domain.character.memories).toContain("operating_table");
  expect(render.effects).toContain("memory-glitch");
  expect(allText(ui)).toContain("Jak się nazywasz?");
  finishDialogue(s, ui, pick);
  expect(objective(ui)).toContain("Get a new implant fitted at Mori");
};

/** Fragment 3, unlocked by buying an implant. */
export const playImplantFragment = (s: GameSession, ui: Ui, render: FakeRender, pick: number, go: Approach = TELEPORT) => {
  render.effects = [];
  openClinic(s, ui, go);
  s.intents.buyCyberware("steady_grip");
  steps(s, 1);
  expect(s.sim.domain.character.cyberware.arms).toBe("steady_grip");
  expect(s.sim.domain.character.memories).toContain("crash_night");
  expect(render.effects).toContain("memory-glitch");
  // No flashback while the clinic is still open.
  expect(ui.getState().dialogue).toBeNull();
  s.intents.closeShop();
  steps(s, 1);
  expect(allText(ui)).toContain("mokre Krakowskie Przedmieście");
  finishDialogue(s, ui, pick);
  expect(objective(ui)).toBe("Go back to Mori and decide what to do with the module (Mori's clinic)");
};

/** The act-I finale at Mori's. Returns what was said; the act-II opening is then on screen. */
export const playFinale = (s: GameSession, ui: Ui, go: Approach = TELEPORT): string => {
  talkToMori(s, ui, go);
  const text = allText(ui);
  finishDialogue(s, ui);
  return text;
};

/** Act I from a new game with the given flashback picks, through the finale and the act-II opening. */
export const playActOne = (s: GameSession, ui: Ui, render: FakeRender, picks: readonly [number, number, number], go: Approach = TELEPORT) => {
  playFirstContract(s, ui, go);
  playContractFragment(s, ui, render, picks[0], go);
  playMoriFragment(s, ui, render, picks[1], go);
  playImplantFragment(s, ui, render, picks[2], go);
  playFinale(s, ui, go);
  finishDialogue(s, ui);
};
