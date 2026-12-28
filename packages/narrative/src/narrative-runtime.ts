import { Compiler, Story } from "inkjs/full";
import {
  type ContractVariation,
  type DomainState,
  type GameCommand,
  type Locale,
  CONTRACT_KINDS,
  DEFAULT_LOCALE,
  CONTRACT_SITES,
  FACTION_IDS,
  LruMap,
  QUEST_DEFINITIONS,
  STORY_CHOICES,
  type StoryChoiceId,
  activeMainStep,
  contractKind,
  contractSecondsLeft,
  isContractKind,
  dayPhase,
  hourOf,
  hasFlag,
  hasMemory,
  isFactionId,
  isShopId,
  type ShopId,
  isMemoryId,
  isStoryChoiceId,
  isStoryOption,
  questStartFlag,
  reputationTier,
  resolveEnding,
  stanceOf,
  startedByTalk,
} from "@seki/core";
import { describeVariation, variationOf } from "./contract-variation";
import { type DialogueLine, type DialogueView, toneOf } from "./dialogue-view";
import type { StorySources } from "./language";
import { type NarrativeNumber, type NarrativeText, YOU, keyText, speakerName } from "./narrative-text";

const SPEAKER_RE = /^([A-Z]+):\s*(.*)$/;

/** How a runtime speaks (ADR-0056). */
export interface NarrativeOptions {
  /** The language of the ink lines at the start; `setLanguage()` changes it later. English by default. */
  readonly locale?: Locale;
  /** Writes the narrative's own keys (speakers' roles, the variation lines) in the player's language. */
  readonly text?: NarrativeText;
  /** Writes the amounts the lines speak (a contract's reward); plain digits by default. */
  readonly number?: NarrativeNumber;
}

export class InkCompileError extends Error {}

/** What ink reads of a saved state without a word when it is missing or no number, and then forgets what she saw, or counts from no number. */
const INK_COUNTS = ["visitCounts", "turnIndices"] as const;
const INK_NUMBERS = ["turnIdx", "storySeed", "previousRandom"] as const;

/** Throws at a state without one of its counts or numbers (G-2010); every version of the game has written them all. */
const assertCounts = (json: string): void => {
  const state = JSON.parse(json) as Readonly<Record<string, unknown>>;
  for (const key of INK_COUNTS) {
    const counts = state[key];
    if (typeof counts !== "object" || counts === null || !Object.values(counts).every(Number.isInteger)) throw new Error(`ink state without "${key}"`);
  }
  for (const key of INK_NUMBERS) if (!Number.isInteger(state[key])) throw new Error(`ink state without "${key}"`);
};

/** Simulation time for a conversation (narrative does not depend on sim, so the rate comes along). */
export interface ConversationClock {
  readonly tick: number;
  readonly ticksPerSecond: number;
}

export const compileInk = (source: string): Story => {
  const compiler = new Compiler(source);
  let story: Story | null = null;
  try {
    story = compiler.Compile();
  } catch {
    // inkjs throws a generic error; the useful detail is in compiler.errors.
  }
  if (!story || compiler.errors.length > 0) throw new InkCompileError(compiler.errors.join("\n") || "ink compilation failed");
  return story;
};

/**
 * Compiled stories as ink JSON by their source (each language has its own source, so its own
 * entry); `loadInk` keeps eight, the game has one source per language.
 */
const compiled = new LruMap<string, string>(8);

/**
 * A fresh story of `source`, compiled once per source (G-325): compiling takes about ten times
 * longer than loading the JSON. Only the compiled JSON is shared, an immutable string; every
 * story gets its own state and its own externals, so nothing passes from one game to another.
 * The first story of a source comes from the JSON too, so every runtime plays the same thing.
 */
export const loadInk = (source: string): Story => {
  let json = compiled.get(source);
  if (json === undefined) {
    json = compileInk(source).ToJson() ?? "";
    compiled.set(source, json);
  }
  return new Story(json);
};

/** The main-quest step id the ink scripts branch on. */
const mainStepId = (domain: DomainState): string => activeMainStep(domain.quests, QUEST_DEFINITIONS)?.step.id ?? "";

/**
 * Runs ink conversations. Domain state flows in through synced ink variables and has_flag();
 * effects flow out as GameCommands, which the app queues into the simulation.
 *
 * The story comes in one source per language (ADR-0056), all with the same structure, so the ink
 * state (visit counts, variables, the pending choices) moves from one to the other as it is.
 * A plain string is the story in Polish; a language without a source plays the Polish one.
 */
export class NarrativeRuntime {
  private readonly sources: StorySources;
  private readonly text: NarrativeText;
  private readonly number: NarrativeNumber;
  /** Compiled stories by the language of their source, each with the externals bound. */
  private readonly stories = new Map<Locale, Story>();
  private story: Story;
  private storyLanguage: Locale;
  private domain: DomainState | null = null;
  private dialogueId = "";
  /** Flags raised during the current conversation, visible to has_flag() before the sim applies them. */
  private pendingFlags = new Set<string>();
  /** ink state from before the current conversation, kept until it has an effect. */
  private checkpoint: string | null = null;
  /** Commands the current conversation has sent. */
  private effects = 0;
  /** The counter asked for by `open_shop` in the step being played, handed out with its view. */
  private shopAsked: ShopId | null = null;

  constructor(
    source: string | StorySources,
    private readonly sink: (command: GameCommand) => void,
    { locale = DEFAULT_LOCALE, text = keyText, number = String }: NarrativeOptions = {},
  ) {
    this.text = text;
    this.number = number;
    this.sources = typeof source === "string" ? { pl: source } : source;
    this.storyLanguage = this.sourceLanguage(locale);
    this.story = this.storyIn(this.storyLanguage);
  }

  /** The language the lines come in: the one asked for, or Polish when it has no source. */
  get language(): Locale {
    return this.storyLanguage;
  }

  /**
   * Speak `language` from the next line on (ADR-0056). The ink state goes over as it is, a
   * conversation in progress included: the choices on screen keep their text, what follows them
   * comes in the new language. The other story is compiled on first use.
   */
  setLanguage(language: Locale): void {
    const next = this.sourceLanguage(language);
    if (next === this.storyLanguage) return;
    const state = this.story.state.toJson();
    const story = this.storyIn(next);
    story.state.LoadJson(state);
    this.story = story;
    this.storyLanguage = next;
  }

  private sourceLanguage(language: Locale): Locale {
    return this.sources[language] === undefined ? "pl" : language;
  }

  private storyIn(language: Locale): Story {
    let story = this.stories.get(language);
    if (!story) {
      story = loadInk(this.sources[language] ?? this.sources.pl);
      this.bindExternals(story);
      this.stories.set(language, story);
    }
    return story;
  }

  private emit(command: GameCommand): void {
    this.effects += 1;
    this.sink(command);
  }

  /**
   * Opens the knot `dialogueId`. `clock` (the simulation tick and rate) lets the dialogue read
   * how much time a delivery has left; without it the time reads as 0. `variation` is the rolled
   * plan of the running contract (ADR-0032); it defaults to the one stored on the contract, and
   * the fixers mention it only when there is one.
   */
  start(dialogueId: string, domain: DomainState, clock?: ConversationClock, variation?: ContractVariation): DialogueView {
    this.checkpoint = this.story.state.toJson();
    this.effects = 0;
    this.domain = domain;
    this.dialogueId = dialogueId;
    this.pendingFlags = new Set();
    this.story.variablesState.$("quest_step", mainStepId(domain));
    this.story.variablesState.$("alias", domain.character.alias ?? "");
    const contract = domain.contracts.active;
    this.story.variablesState.$("contract_state", contract?.status ?? "");
    this.story.variablesState.$("contract_site", contract ? this.text(CONTRACT_SITES[contract.siteId].text) : "");
    this.story.variablesState.$("contracts_done", domain.contracts.completed);
    const kind = contract ? contractKind(contract) : null;
    this.story.variablesState.$("contract_kind", kind ?? "");
    this.story.variablesState.$("contract_giver", kind ? CONTRACT_KINDS[kind].giver : "");
    this.story.variablesState.$("contract_reward", contract ? this.number(contract.reward) : "");
    const left = contract && clock ? contractSecondsLeft(contract, clock.tick, clock.ticksPerSecond) : null;
    this.story.variablesState.$("contract_time_left", left ?? 0);
    this.story.variablesState.$("contract_variation", contract ? describeVariation(variation ?? variationOf(contract), this.text) : "");
    // Three stances for coarse reactions, five tiers where -50 differs from -11 (ADR-0070).
    for (const f of FACTION_IDS) {
      this.story.variablesState.$(`${f}_stance`, stanceOf(domain.reputation[f]));
      this.story.variablesState.$(`${f}_tier`, reputationTier(domain.reputation[f]));
    }
    // The domain owns the main-thread choices; ink sees them as plain string variables.
    for (const choice of Object.keys(STORY_CHOICES) as StoryChoiceId[]) {
      this.story.variablesState.$(`choice_${choice}`, domain.story.choices[choice] ?? "");
    }
    this.story.variablesState.$("act1_ending", resolveEnding(domain.story.choices));
    this.story.variablesState.$("story_ending", domain.story.ending ?? "");
    this.story.variablesState.$("act2_ending", domain.story.act2Ending ?? "");
    this.story.variablesState.$("act3_ending", domain.story.act3Ending ?? "");
    this.story.variablesState.$("game_hour", hourOf(domain.clock));
    this.story.variablesState.$("time_of_day", dayPhase(domain.clock));
    this.story.ChoosePathString(dialogueId);
    return this.continue();
  }

  choose(index: number): DialogueView {
    this.story.ChooseChoiceIndex(index);
    return this.continue();
  }

  /**
   * The conversation was cut short (ADR-0016). If it has not changed anything yet, ink goes
   * back to where it was before it started (visit counts, once-only choices), so starting it
   * again plays exactly the same. Once it has sent commands, ink keeps what it saw, matching
   * the effects the simulation has applied, so nothing is offered or paid twice. Either way
   * the flow is ended: no pending choices linger in the state or in a save.
   * Returns true when the state was rolled back.
   */
  interrupt(): boolean {
    const rollback = this.checkpoint !== null && this.effects === 0;
    if (rollback && this.checkpoint !== null) this.story.state.LoadJson(this.checkpoint);
    else this.story.state.ForceEnd();
    this.checkpoint = null;
    this.effects = 0;
    this.pendingFlags = new Set();
    this.dialogueId = "";
    return rollback;
  }

  /** True between `start` and the end of the conversation (no choices left) or `interrupt`. */
  get inConversation(): boolean {
    return this.dialogueId !== "" && this.story.currentChoices.length > 0;
  }

  /** ink state (visit counts, variables) as JSON, for the save snapshot. */
  saveState(): string {
    return this.story.state.toJson();
  }

  /** Takes over a saved ink state, or throws and stays where it was: ink reads piece by piece, so a state cut short is half in (G-1991). */
  loadState(json: string): void {
    assertCounts(json);
    const before = this.story.state.toJson();
    try {
      this.story.state.LoadJson(json);
    } catch (e) {
      this.story.state.LoadJson(before);
      throw e;
    }
    this.checkpoint = null;
  }

  resetState(): void {
    this.story.ResetState();
    this.checkpoint = null;
  }

  private continue(): DialogueView {
    this.shopAsked = null;
    const lines: DialogueLine[] = [];
    while (this.story.canContinue) {
      const text = (this.story.Continue() ?? "").trim();
      if (text) lines.push(this.parseLine(text));
    }
    const choices = this.story.currentChoices.map((c) => ({ index: c.index, text: c.text.trim(), tone: toneOf(c.tags) }));
    const shop = this.shopAsked;
    return { dialogueId: this.dialogueId, lines, choices, ended: choices.length === 0, ...(shop ? { shop } : {}) };
  }

  private parseLine(text: string): DialogueLine {
    const m = SPEAKER_RE.exec(text);
    if (!m) return { speaker: null, text };
    const [, code = "", body = ""] = m;
    const speaker = code === "SEKI" ? (this.domain?.character.alias ?? this.text(YOU)) : speakerName(code, this.text);
    return { speaker, text: body };
  }

  private bindExternals(story: Story): void {
    story.BindExternalFunction("set_flag", (name: string) => {
      this.pendingFlags.add(name);
      this.emit({ type: "set-flag", flag: name });
    });
    story.BindExternalFunction(
      "has_flag",
      (name: string) => this.pendingFlags.has(name) || (!!this.domain && hasFlag(this.domain.flags, name)),
      true,
    );
    story.BindExternalFunction("change_rep", (faction: string, delta: number) => {
      if (!isFactionId(faction)) throw new Error(`ink: unknown faction "${faction}"`);
      this.emit({ type: "change-reputation", faction, delta });
    });
    story.BindExternalFunction("set_alias", (alias: string) => {
      if (this.domain) this.domain = { ...this.domain, character: { ...this.domain.character, alias } };
      this.emit({ type: "set-alias", alias });
    });
    // A side quest taken in this conversation (ADR-0108): its start flag, which the sim's quest graph starts it by.
    story.BindExternalFunction("start_quest", (id: string) => {
      const quest = QUEST_DEFINITIONS.find((q) => q.id === id);
      if (!quest || !startedByTalk(quest)) throw new Error(`ink: no side quest "${id}" to start`);
      const flag = questStartFlag(id);
      this.pendingFlags.add(flag);
      this.emit({ type: "set-flag", flag });
    });
    // The shopkeeper's counter (ADR-0101, addendum of 13.12): no command, the app opens the panel.
    story.BindExternalFunction("open_shop", (shop: string) => {
      if (!isShopId(shop)) throw new Error(`ink: unknown shop "${shop}"`);
      this.shopAsked = shop;
    });
    story.BindExternalFunction("accept_contract", () => this.emit({ type: "accept-contract" }));
    story.BindExternalFunction("complete_contract", () => this.emit({ type: "complete-contract" }));
    story.BindExternalFunction("offer_contract", (kind: string) => {
      if (!isContractKind(kind)) throw new Error(`ink: unknown contract kind "${kind}"`);
      this.emit({ type: "accept-contract", kind });
    });
    story.BindExternalFunction("deliver_contract", () => this.emit({ type: "deliver-contract" }));
    // The gang's side of a street crime (ADR-0091 stage 5c): the offer taken.
    story.BindExternalFunction("assist_crime", () => this.emit({ type: "assist-street-crime" }));
    story.BindExternalFunction("unlock_memory", (id: string) => {
      if (!isMemoryId(id)) throw new Error(`ink: unknown memory "${id}"`);
      this.emit({ type: "unlock-memory", memoryId: id });
    });
    story.BindExternalFunction(
      "has_memory",
      (id: string) => {
        if (!isMemoryId(id)) throw new Error(`ink: unknown memory "${id}"`);
        return !!this.domain && hasMemory(this.domain.character, id);
      },
      true,
    );
    story.BindExternalFunction("story_choice", (choice: string, option: string) => {
      if (!isStoryChoiceId(choice) || !isStoryOption(choice, option)) throw new Error(`ink: unknown story choice "${choice}=${option}"`);
      this.emit({ type: "story-choice", choice, option });
    });
    story.BindExternalFunction("end_act", () => this.emit({ type: "resolve-ending" }));
    story.BindExternalFunction("end_act2", () => this.emit({ type: "resolve-ending", act: 2 }));
    story.BindExternalFunction("end_act3", () => this.emit({ type: "resolve-ending", act: 3 }));
  }
}
