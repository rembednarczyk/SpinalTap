import { type GameClock, type RenderPort, daylight, secondOfDay } from "@seki/core";

/** Daylight reaches the renderer in steps of 1/64. */
const DAYLIGHT_STEPS = 64;

/**
 * Time of day reaches the renderer as world state (ADR-0017): a time-of-day effect whenever the light level moves a
 * step of 1/64, which is every ~2 game minutes at dawn and dusk and never during the night or the day; again after
 * the views were cleared (a new game, a load). For every page that shows the world (ADR-0144).
 */
export class TimeOfDaySync {
  /** Daylight level last sent to the renderer; null after the views were cleared. */
  private sent: number | null = null;

  constructor(private readonly render: RenderPort) {}

  reset(): void {
    this.sent = null;
  }

  frame(clock: GameClock): void {
    const level = Math.round(daylight(clock) * DAYLIGHT_STEPS) / DAYLIGHT_STEPS;
    if (level === this.sent) return;
    this.sent = level;
    this.render.playEffect({ kind: "time-of-day", daylight: level, hour: secondOfDay(clock) / 3600 });
  }
}
