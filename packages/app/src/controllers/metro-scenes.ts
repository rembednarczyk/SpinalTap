import {
  type DomainState,
  FACTION_IDS,
  type FactionId,
  METRO_PASS_FLAG,
  METRO_SCENE_MEMORY,
  type MetroRideFacts,
  type MetroRider,
  type MetroSceneRule,
  type MetroStationId,
  type ReputationTier,
  type WeatherId,
  contractKind,
  dayPhase,
  hasFlag,
  hourOf,
  metroDirection,
  metroRideSeconds,
  metroRoute,
  pickMetroScene,
  reputationTier,
  seedHash,
} from "@seki/core";
import { METRO_SCENES, metroStopKnot } from "@seki/narrative";
import { SIM_HZ } from "@seki/sim";
import type { KnotLines } from "../phone";
import { metroCast } from "../presenters/metro-cast";
import { type TimedLine, planRideLines } from "../presenters/metro-ride-lines";
import type { SimRef } from "./shared";

const actOf = (domain: DomainState): 1 | 2 | 3 => (domain.story.ending === null ? 1 : domain.story.act2Ending === null ? 2 : 3);

/** What the car knows at the departure (ADR-0117 §1), from the domain and the sky the player sees. */
export const metroRideFacts = (domain: DomainState, from: MetroStationId, to: MetroStationId, seconds: number, weather: WeatherId): MetroRideFacts => {
  const reputation = Object.fromEntries(FACTION_IDS.map((f) => [f, reputationTier(domain.reputation[f])])) as Record<FactionId, ReputationTier>;
  const active = domain.contracts.active;
  return {
    from,
    to,
    stops: metroRoute(from, to),
    direction: metroDirection(from, to),
    seconds,
    hour: hourOf(domain.clock),
    phase: dayPhase(domain.clock),
    weather,
    act: actOf(domain),
    flags: domain.flags,
    reputation,
    heat: domain.heat.level,
    contract: active ? contractKind(active) : null,
    contractsDone: domain.contracts.completed,
    pass: hasFlag(domain.flags, METRO_PASS_FLAG),
  };
};

export interface MetroScenesDeps {
  readonly lines: KnotLines;
  readonly sim: SimRef;
  /** The sky now, as the player sees it (a forced one too). */
  readonly weather: () => WeatherId;
  readonly rules?: readonly MetroSceneRule[];
}

/** A ride's script: the scene picked (null for calls alone), the lines in time and the riders of the car. */
export interface RideScript {
  readonly knot: string | null;
  readonly lines: readonly TimedLine[];
  /** The scene's people and the extras of the hour (ADR-0117 §6). */
  readonly cast: readonly MetroRider[];
}

/**
 * The scene generator of the car (ADR-0117): asks the rules with the ride's facts, the seed of the
 * ride (the run's seed and the departure's tick, the same for a ride loaded in the car) and the
 * last scenes played, lays the scene between the calls of the ride's own stops and seats its people
 * with the extras of the hour (§6). The memory of the last scenes lives here, out of the save (§5).
 */
export class MetroScenes {
  private recent: string[] = [];

  constructor(private readonly deps: MetroScenesDeps) {}

  /** The script of a ride of `seconds` from `from` to `to`. */
  script(from: MetroStationId, to: MetroStationId, seconds: number): RideScript {
    const sim = this.deps.sim();
    const domain = sim.domain;
    const ride = domain.metro.ride;
    const departTick = ride ? ride.arriveTick - Math.round(metroRideSeconds(ride.from, ride.to) * SIM_HZ) : sim.tick;
    const facts = metroRideFacts(domain, from, to, seconds, this.deps.weather());
    const seed = seedHash(sim.seed, departTick);
    const rule = pickMetroScene(this.deps.rules ?? METRO_SCENES, facts, seed, this.recent);
    if (rule) this.recent = [...this.recent.filter((k) => k !== rule.knot), rule.knot].slice(-METRO_SCENE_MEMORY);
    const calls = facts.stops.map((s) => this.deps.lines(metroStopKnot(s), domain) ?? []);
    const scene = rule ? (this.deps.lines(rule.knot, domain) ?? []) : [];
    return { knot: rule?.knot ?? null, lines: planRideLines(calls, scene, seconds), cast: metroCast(rule?.cast ?? [], facts.hour, seed) };
  }

  /** A new game or a load starts with no scene in memory, as after a reload of the page (§5). */
  forget(): void {
    this.recent = [];
  }
}
