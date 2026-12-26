import { SIM_DT } from "@seki/sim";
import type { ArenaView } from "./arena-camera";
import type { SituationId } from "./situations";

/** Speeds of the panel: the game's own, and slower ones to see a movement by. */
export const TEMPOS = [1, 0.5, 0.25, 0.1] as const;
export type Tempo = (typeof TEMPOS)[number];
/** A frame that took longer than this counts as this long: a hidden tab does not play on in one leap (s). */
const LONGEST_FRAME = 0.1;

export interface ArenaState {
  readonly situation: SituationId;
  readonly hour: number;
  readonly view: ArenaView;
  readonly tempo: Tempo;
  readonly playing: boolean;
  /** The situation's files are on their way. */
  readonly loading: boolean;
  /** Steps done, of so many. */
  readonly step: number;
  readonly steps: number;
}

/** What the player plays: the page's situation and its picture. */
export interface ArenaScene {
  /** The situation at its start, everything of it loaded; how many steps it has. */
  open(situation: SituationId, hour: number, seed?: number): Promise<number>;
  advance(): void;
  /** The picture from `view`, `alpha` of the way between the last two steps, `seconds` of the situation after the one before; `steps` were done since. */
  draw(view: ArenaView, alpha: number, seconds: number, steps: number): void;
}

/**
 * The arena played by hand (ADR-0144): at the game's speed or slower, step by step, from either camera. It keeps the
 * game's own clock: whole steps of the simulation, pictures between them. Paused, the picture stands where a step ends.
 */
export class ArenaPlay {
  state: ArenaState;
  /** Told of every change of `state`. */
  onChange: (state: ArenaState) => void = () => {};
  /** Seconds of the situation past the last step but one: a whole step when the picture stands at its end. */
  private past = SIM_DT;
  /** Counts the openings: one still loading when another is asked for is no longer waited for. */
  private opening = 0;

  constructor(
    private readonly scene: ArenaScene,
    first: Pick<ArenaState, "situation" | "hour">,
  ) {
    this.state = { ...first, view: "bok", tempo: 1, playing: false, loading: false, step: 0, steps: 0 };
  }

  /** A situation at its start, standing; by default the one there is, from its start again. */
  async open(change: Partial<Pick<ArenaState, "situation" | "hour">> & { readonly seed?: number } = {}): Promise<void> {
    const { seed, ...rest } = change;
    const mine = ++this.opening;
    this.past = SIM_DT;
    this.set({ ...rest, playing: false, loading: true, step: 0 });
    const steps = await this.scene.open(this.state.situation, this.state.hour, seed);
    if (mine !== this.opening) return;
    this.set({ loading: false, steps });
    this.redraw();
  }

  /** Plays or pauses; at the end plays it from the start again. */
  async toggle(): Promise<void> {
    if (this.state.loading) return;
    if (this.state.playing) return this.pause();
    if (this.state.step >= this.state.steps) await this.open();
    if (!this.state.loading) this.set({ playing: true });
  }

  /** Stands at the end of the step under way. */
  pause(): void {
    if (!this.state.playing) return;
    this.set({ playing: false });
    this.scene.draw(this.state.view, 1, SIM_DT - this.past, 0);
    this.past = SIM_DT;
  }

  /** The scene was played on past the panel, to the end of `step`. */
  stand(step: number): void {
    this.set({ step });
  }

  /** One step on, standing. */
  next(): void {
    if (this.state.loading) return;
    this.pause();
    if (this.state.step >= this.state.steps) return;
    this.scene.advance();
    this.scene.draw(this.state.view, 1, SIM_DT, 1);
    this.set({ step: this.state.step + 1 });
  }

  setTempo(tempo: Tempo): void {
    this.set({ tempo });
  }

  setView(view: ArenaView): void {
    this.set({ view });
    this.redraw();
  }

  /** The same moment drawn again: another camera, another window. */
  redraw(): void {
    if (!this.state.loading) this.scene.draw(this.state.view, this.past / SIM_DT, 0, 0);
  }

  /** A frame of the page, `seconds` after the one before. */
  frame(seconds: number): void {
    const { playing, tempo, steps, view } = this.state;
    if (!playing) return;
    const passed = Math.min(seconds, LONGEST_FRAME) * tempo;
    let { step } = this.state;
    const from = step;
    this.past += passed;
    // A hair's breadth short of a step is a step: a tenth of the speed adds up in tenths.
    while (this.past > SIM_DT * (1 + 1e-6) && step < steps) {
      this.scene.advance();
      step++;
      this.past -= SIM_DT;
    }
    const end = step >= steps && this.past >= SIM_DT;
    if (end) this.past = SIM_DT;
    this.scene.draw(view, this.past / SIM_DT, passed, step - from);
    if (end || step !== from) this.set({ step, playing: !end });
  }

  private set(change: Partial<ArenaState>): void {
    this.state = { ...this.state, ...change };
    this.onChange(this.state);
  }
}
