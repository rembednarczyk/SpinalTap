import { CLEAR_AIR, type Haze } from "../npr/weather-haze";

/** A channel's least move that relights the scene: the haze changes over game minutes, not frames. */
const STEP = 0.005;

/**
 * The sky's haze on screen (ADR-0112 §4): fog and smog of the weather, kept until they move, then
 * handed to the light rig (`rigWithHaze` in the screen's look). A part the renderer sets the weather
 * on, beside the rain's (`RainWeather`).
 */
export class SkyHaze {
  private current: Haze = CLEAR_AIR;

  constructor(private readonly relight: () => void) {}

  get value(): Haze {
    return this.current;
  }

  /** The weather's fog and smog; relights only when either has moved. */
  set(haze: Haze): void {
    if (Math.abs(haze.fog - this.current.fog) < STEP && Math.abs(haze.smog - this.current.smog) < STEP) return;
    this.current = { fog: haze.fog, smog: haze.smog };
    this.relight();
  }
}
