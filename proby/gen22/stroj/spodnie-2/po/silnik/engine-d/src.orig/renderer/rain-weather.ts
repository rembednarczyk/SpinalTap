import type { ParticleSystem } from "../babylon";

/**
 * How hard the rain in front of the camera falls (ADR-0112): its particle systems (the drops and
 * the splashes) at a share of the rate they were built with, stopped when it is dry or under a
 * roof (the metro car, ADR-0036). Before the weather, the rain fell at its full rate always.
 */
export class RainWeather {
  private readonly base: readonly number[];
  private indoor = false;
  /** A share of the full rate, 1 before any weather is set (the look of the city before ADR-0112). */
  private level = 1;

  constructor(private readonly systems: readonly ParticleSystem[]) {
    this.base = systems.map((s) => s.emitRate);
  }

  /** Under a roof: no rain or splashes in front of the camera. */
  setIndoor(on: boolean): void {
    this.indoor = on;
    this.apply();
  }

  /** The rain's share of its full rate, 0 dry .. 1 a storm's downpour; applied only on a change. */
  setLevel(level: number): void {
    const l = Math.max(0, Math.min(1, level));
    if (Math.abs(l - this.level) < 0.005) return;
    this.level = l;
    this.apply();
  }

  private apply(): void {
    this.systems.forEach((s, i) => {
      s.emitRate = (this.base[i] ?? 0) * this.level;
      if (this.indoor || this.level <= 0) s.stop();
      else if (!s.isStarted()) s.start();
    });
  }
}
