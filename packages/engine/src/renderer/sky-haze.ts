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
  /** In the metro car (ADR-0036): no street's haze inside, whatever the weather (G-1045). */
  private indoor = false;

  constructor(private readonly relight: () => void) {}

  /** The haze in the air round the eye: the weather's, clear under a roof without a light of its own. */
  get value(): Haze {
    return this.indoor ? CLEAR_AIR : this.current;
  }

  /** Under a roof without a light of its own (the metro car). */
  get inside(): boolean {
    return this.indoor;
  }

  /** Under a roof (the metro car) or out under the sky again; relights on a change. */
  setIndoor(on: boolean): void {
    if (on === this.indoor) return;
    this.indoor = on;
    if (this.current.fog > 0 || this.current.smog > 0) this.relight();
  }

  /** The weather's fog and smog; relights only when either has moved. */
  set(haze: Haze): void {
    if (Math.abs(haze.fog - this.current.fog) < STEP && Math.abs(haze.smog - this.current.smog) < STEP) return;
    this.current = { fog: haze.fog, smog: haze.smog };
    this.relight();
  }
}
