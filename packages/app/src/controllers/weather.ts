import { type AudioPort, type RenderPort, type Weather, weatherAt } from "@seki/core";
import type { Simulation } from "@seki/sim";

export interface WeatherDeps {
  readonly sim: () => Simulation;
  readonly render: RenderPort;
  readonly audio: AudioPort;
  /** A sky the debug page or a test holds (`?weather=`), else the run's own. */
  readonly forced?: () => Weather | null;
}

/** How far a channel moves before the ports hear of it again: the sky changes over minutes, not frames. */
const STEP = 0.01;

const moved = (a: Weather, b: Weather): boolean =>
  a.id !== b.id || Math.abs(a.rain - b.rain) > STEP || Math.abs(a.cloud - b.cloud) > STEP || Math.abs(a.fog - b.fog) > STEP || Math.abs(a.smog - b.smog) > STEP || Math.abs(a.wetness - b.wetness) > STEP;

/**
 * The sky over the city (ADR-0112) for the renderer and the sound, a frame at a time: read off the
 * run's seed and the game clock (`weatherAt`, nothing saved), handed on when it has moved.
 */
export class WeatherController {
  private last: Weather | null = null;

  constructor(private readonly deps: WeatherDeps) {}

  /** The sky now: the forced one, else the run's at its clock. */
  now(): Weather {
    const sim = this.deps.sim();
    return this.deps.forced?.() ?? weatherAt(sim.seed, sim.clock);
  }

  frame(): void {
    const w = this.now();
    if (this.last && !moved(this.last, w)) return;
    this.last = w;
    this.deps.render.setWeather?.(w);
    this.deps.audio.setWeather?.(w);
  }
}
