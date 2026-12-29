import type { DomainEvents, EntityId, EventBus, RenderPort, AudioPort, ShopId } from "@seki/core";
import type { DialogueLine, DialogueView, NarrativeRuntime } from "@seki/narrative";
import { SIM_HZ, type Simulation } from "@seki/sim";
import { type DialogueIntents, type UiStore, patchUi } from "@seki/ui";
import { LinePacer, lineSeconds } from "./line-pace";
import type { Focus, SimRef } from "./shared";

/** Lines kept in the scrollable log of one conversation (ADR-0039). */
const HISTORY_LINES = 80;

const toDialogueVm = (v: DialogueView, history: readonly DialogueLine[], pacer: LinePacer) => ({
  lines: v.lines,
  choices: v.choices,
  ended: v.ended,
  history,
  spoken: pacer.spoken,
  speaking: !pacer.done,
});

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
  /** The step on screen and its lines said one at a time (ADR-0124). */
  private view: DialogueView | null = null;
  private pacer = new LinePacer([]);

  /** The talk on screen, and the last one of a game that would not draw (`closeFailed`). */
  private knot = "";
  private undrawn: { readonly knot: string; readonly sim: Simulation } | null = null;

  constructor(private readonly deps: DialogueControllerDeps) {
    // Subscribed before the event presenter, which opens the conversation on the same event.
    deps.bus.on("InteractionStarted", (e) => {
      if (e.kind === "dialogue" || e.kind === "shop") this.talkTarget = e.targetId;
    });
    // A street encounter (ADR-0032) talks through its NPC the same way; a micro-event has no knot, so no talk (G-401).
    deps.bus.on("EncounterStarted", (e) => {
      if (!this.dialogueOpen && e.knot) this.talkTarget = e.npcId;
    });
    // The talk the simulation ended with its crime (G-2154): the offer in it is worth nothing any more. A scene over by
    // its own dialogue has closed it already, and a talk with anybody else goes on.
    deps.bus.on("EncounterEnded", () => {
      if (!this.dialogueOpen || deps.sim().session.dialogueActive) return;
      this.interrupt();
      this.closeSilently();
      deps.focus.settle();
    });
  }

  get isOpen(): boolean {
    return this.dialogueOpen;
  }

  open(dialogueId: string): void {
    const sim = this.deps.sim();
    this.dialogueOpen = true;
    this.knot = dialogueId;
    this.followLanguage();
    const view = this.deps.narrative.start(dialogueId, sim.domain, { tick: sim.tick, ticksPerSecond: SIM_HZ });
    if (this.toCounter(view)) return;
    this.history = [];
    this.lastLines = view.lines;
    this.say(view);
    patchUi(this.deps.ui, { prompt: null });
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
    this.history = [...this.history, ...this.lastLines].slice(-HISTORY_LINES);
    this.lastLines = next.lines;
    this.say(next);
  }

  /**
   * The session's step (ADR-0124 §2): the line being said runs its time; the job's card over the talk holds it.
   * The player's pace scales the clock, so a line takes its time divided by it, and in the manual mode the
   * clock stands and the line waits for Next (E3, user 19.12).
   */
  tick(dt: number): void {
    const { linePace, lineAutoAdvance } = this.deps.ui.getState().settings;
    if (!this.dialogueOpen || this.held || !lineAutoAdvance || !this.pacer.tick(dt * linePace)) return;
    this.lineOut();
  }

  skipLine(): void {
    if (this.dialogueOpen && !this.held && this.pacer.skip()) this.lineOut();
  }

  skipLines(): void {
    if (this.dialogueOpen && !this.held && this.pacer.skipAll()) this.lineOut();
  }

  /** A new step: its lines from the first one, each timed by its text in the player's language. */
  private say(view: DialogueView): void {
    const locale = this.deps.ui.getState().settings.locale;
    this.view = view;
    this.pacer = new LinePacer(view.lines.map((l) => lineSeconds(l.text, locale)));
    this.lineOut();
  }

  /**
   * The next line is out, or the step is done: the subtitles show it and the partner's mouth moves for
   * the time of its own line (narration and Seki's lines leave it still, a skipped or done step stops it).
   */
  private lineOut(): void {
    const line = this.pacer.done ? undefined : this.view?.lines[this.pacer.spoken - 1];
    this.mouth(line && this.partnerSays(line) ? this.pacer.current / this.deps.ui.getState().settings.linePace : 0);
    if (this.view) patchUi(this.deps.ui, { dialogue: toDialogueVm(this.view, this.history, this.pacer) });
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
    if (this.held) return;
    this.end();
  }

  /**
   * The panel would not draw (G-2190): the talk ends, whatever lies over it, and starts over with the next one. A scene
   * that opens by itself does not come back in this game (`isUndrawn`): it would take the controls at every step.
   */
  closeFailed(): void {
    this.undrawn = { knot: this.knot, sim: this.deps.sim() };
    this.interrupt();
    this.end();
  }

  /** Did the panel fail on this talk in the running game? */
  isUndrawn(dialogueId: string): boolean {
    return this.undrawn?.knot === dialogueId && this.undrawn.sim === this.deps.sim();
  }

  private end(): void {
    if (!this.dialogueOpen) return;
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

  /** A line of the partner's own: narration and Seki's lines leave its mouth still. */
  private partnerSays(line: DialogueLine): boolean {
    return line.speaker !== null && line.speaker !== this.deps.sim().domain.character.alias;
  }

  /** The partner's mouth moves for `seconds`, the time of its line (ADR-0124 §2); 0 stops it. */
  private mouth(seconds: number): void {
    if (this.talkTarget !== null) this.deps.render.playEffect({ kind: "talk", entityId: this.talkTarget, seconds });
  }
}
