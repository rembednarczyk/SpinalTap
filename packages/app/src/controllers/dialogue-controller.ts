import type { DomainEvents, EntityId, EventBus, RenderPort, AudioPort, ShopId } from "@seki/core";
import type { DialogueLine, DialogueView, NarrativeRuntime } from "@seki/narrative";
import { SIM_HZ } from "@seki/sim";
import { type DialogueIntents, type UiStore, patchUi } from "@seki/ui";
import type { Focus, SimRef } from "./shared";

/** Mouth movement per character of a spoken line, seconds. */
const TALK_SECONDS_PER_CHAR = 0.05;

/** Lines kept in the scrollable log of one conversation (ADR-0039). */
const HISTORY_LINES = 80;

const toDialogueVm = (v: DialogueView, history: readonly DialogueLine[]) => ({ lines: v.lines, choices: v.choices, ended: v.ended, history });

export interface DialogueControllerDeps {
  readonly bus: EventBus<DomainEvents>;
  readonly narrative: NarrativeRuntime;
  readonly sim: SimRef;
  readonly ui: UiStore;
  readonly render: RenderPort;
  readonly audio: AudioPort;
  readonly focus: Focus;
  /**
   * The shop line of a shopkeeper's talk was picked (ink `open_shop`): the counter takes over the
   * conversation, the interaction goes on (ADR-0101, addendum of 13.12). `dialogueId` is the keeper's knot.
   */
  readonly openShop?: (shopId: ShopId, dialogueId: string) => void;
}

/** The conversation on screen: ink lines and choices, and the partner's mouth while it talks. */
export class DialogueController implements DialogueIntents {
  private dialogueOpen = false;
  /** Who the player is talking to (from InteractionStarted), for the mouth movement. */
  private talkTarget: EntityId | null = null;
  /** Lines of the current conversation before its last step, for the log under the wheel. */
  private history: readonly DialogueLine[] = [];
  private lastLines: readonly DialogueLine[] = [];

  constructor(private readonly deps: DialogueControllerDeps) {
    // Subscribed before the event presenter, which opens the conversation on the same event.
    deps.bus.on("InteractionStarted", (e) => {
      if (e.kind === "dialogue" || e.kind === "shop") this.talkTarget = e.targetId;
    });
    // A street encounter (ADR-0032) talks through its NPC the same way; a micro-event has no knot, so no talk (G-401).
    deps.bus.on("EncounterStarted", (e) => {
      if (!this.dialogueOpen && e.knot) this.talkTarget = e.npcId;
    });
  }

  get isOpen(): boolean {
    return this.dialogueOpen;
  }

  open(dialogueId: string): void {
    const sim = this.deps.sim();
    this.dialogueOpen = true;
    this.followLanguage();
    const view = this.deps.narrative.start(dialogueId, sim.domain, { tick: sim.tick, ticksPerSecond: SIM_HZ });
    if (this.toCounter(view)) return;
    this.history = [];
    this.lastLines = view.lines;
    patchUi(this.deps.ui, { dialogue: toDialogueVm(this.speak(view), this.history), prompt: null });
    this.deps.focus.panel();
  }

  /**
   * The job's card paid in this talk lies over it (G-1116): the talk waits, no pick and no
   * goodbye go through till the player has closed the card.
   */
  private get held(): boolean {
    return this.deps.ui.getState().debrief !== null;
  }

  choose(index: number): void {
    if (!this.dialogueOpen || this.held) return;
    this.deps.audio.play("ui-select");
    this.followLanguage();
    const next = this.deps.narrative.choose(index);
    if (this.toCounter(next)) return;
    const view = this.speak(next);
    this.history = [...this.history, ...this.lastLines].slice(-HISTORY_LINES);
    this.lastLines = view.lines;
    patchUi(this.deps.ui, { dialogue: toDialogueVm(view, this.history) });
  }

  /**
   * The talk asked for its shop (ink `open_shop`): the conversation panel gives way to the counter
   * without ending the interaction, so closing the shop frees the player (`end-dialogue`). The
   * partner stays, so "Talk to …" at the counter moves the same mouth.
   */
  private toCounter(view: DialogueView): boolean {
    const { openShop } = this.deps;
    if (!view.shop || !openShop) return false;
    if (this.talkTarget !== null) this.deps.render.playEffect({ kind: "talk", entityId: this.talkTarget, seconds: 0 });
    this.dialogueOpen = false;
    patchUi(this.deps.ui, { dialogue: null });
    openShop(view.shop, view.dialogueId);
    return true;
  }

  /** Closes the panel without telling the simulation (a load, the title screen, an interruption). */
  closeSilently(): void {
    if (this.talkTarget !== null) this.deps.render.playEffect({ kind: "talk", entityId: this.talkTarget, seconds: 0 });
    this.talkTarget = null;
    this.dialogueOpen = false;
    patchUi(this.deps.ui, { dialogue: null });
  }

  closeDialogue(): void {
    if (!this.dialogueOpen || this.held) return;
    this.closeSilently();
    this.deps.sim().enqueue({ type: "end-dialogue" });
    this.deps.focus.settle();
  }

  /** The language set in the options, from the next line on (ADR-0056): mid-conversation too. */
  private followLanguage(): void {
    this.deps.narrative.setLanguage(this.deps.ui.getState().settings.locale);
  }

  /** Violence cut the talk short: ink drops the half-finished knot so it can start over. */
  interrupt(): void {
    if (this.dialogueOpen) this.deps.narrative.interrupt();
  }

  /**
   * The conversation partner's mouth moves while its new lines are on screen: about one
   * reading speed (a twentieth of a second per character), narration excluded.
   */
  private speak(view: DialogueView): DialogueView {
    const target = this.talkTarget;
    if (target !== null) {
      const alias = this.deps.sim().domain.character.alias;
      const chars = view.lines.filter((l) => l.speaker !== null && l.speaker !== alias).reduce((n, l) => n + l.text.length, 0);
      this.deps.render.playEffect({ kind: "talk", entityId: target, seconds: chars === 0 ? 0 : Math.min(6, Math.max(0.6, chars * TALK_SECONDS_PER_CHAR)) });
    }
    return view;
  }
}
