import {
  BASE_STATS,
  type DerivedStats,
  type DomainState,
  type FootstepGait,
  type FootstepProfile,
  HIT_ZONES,
  type WornGarment,
  ZONE_ARMOR_CAP,
  crouchSpeedBonus,
  garmentArmor,
  wornGarments,
} from "@seki/core";
import type { Entity } from "../world/components";
import { CROUCH_SPEED_MULTIPLIER, SPRINT_MULTIPLIER } from "../systems/player-control-system";
import { playerStatsOf } from "../world/player-stats";

/**
 * Steps a second of the base walk: the run clip's 171 a minute at its own 3.65 m/s, the pace the
 * base walk speed was set to (`BASE_STATS.moveSpeed`, user's notes of 21.11).
 */
export const BASE_CADENCE = 171 / 60;

/**
 * How a stride grows with speed: as speed to the 0.6 (Alexander, "Estimates of speeds of
 * dinosaurs", Nature 1976: stride over leg length = 2.3 (v²/gh)^0.3), so the cadence takes the rest,
 * speed to the 0.4. A sprint 1.7 times the walk is some 211 steps a minute, a crouch at half of it 130.
 */
export const STRIDE_EXPONENT = 0.6;

/**
 * The armour she wears as a load (0 none): its mean over the body's zones as a share of the zone cap
 * (`ZONE_ARMOR_CAP`). Only the clothes count; implants and the Tech bonus protect without weighing.
 */
export const armourLoad = (worn: readonly WornGarment[]): number => {
  let sum = 0;
  for (const zone of HIT_ZONES) {
    let onZone = 0;
    for (const g of worn) onZone += garmentArmor(g, zone);
    sum += Math.min(ZONE_ARMOR_CAP, onZone) / ZONE_ARMOR_CAP;
  }
  return sum / HIT_ZONES.length;
};

/** Speed multiplier of `gait` over the walk; `crouch` is the crouched walk's (with the Prowler perk). */
const gaitMultiplier = (gait: FootstepGait, crouch: number): number => (gait === "sprint" ? SPRINT_MULTIPLIER : gait === "sneak" ? crouch : 1);

/**
 * Her footstep from her base parameters (ADR-0013, dopisek 13.12): the gait's speed from her walk
 * speed, the stride and its cadence from that speed, the mass from the armour she wears and the
 * pace over the base sprint. Pure; the audio maps it to loudness, pitch, timbre and the steps' gap.
 */
export const footstepProfile = (
  stats: Pick<DerivedStats, "moveSpeed">,
  worn: readonly WornGarment[],
  gait: FootstepGait,
  crouch = CROUCH_SPEED_MULTIPLIER,
): FootstepProfile => {
  const speed = Math.max(0, stats.moveSpeed * gaitMultiplier(gait, crouch));
  const base = BASE_STATS.moveSpeed;
  const stride = (base / BASE_CADENCE) * (speed / base) ** STRIDE_EXPONENT;
  return { gait, speed, stride, mass: 1 + armourLoad(worn), pace: speed / (base * SPRINT_MULTIPLIER) };
};

/** The gait of her posture: crouched she sneaks, sprinting she sprints, otherwise she walks. */
export const gaitOf = (player: Pick<Entity, "posture">): FootstepGait =>
  player.posture?.crouched ? "sneak" : player.posture?.sprinting ? "sprint" : "walk";

let cached: { stats: DerivedStats; items: DomainState["inventory"]["items"]; equipment: DomainState["equipment"]; perks: DomainState["progression"]["perks"]; gait: FootstepGait; profile: FootstepProfile } | null = null;

/**
 * The player's footstep now, sent with the listener's pose every frame: memoised on her stats, her
 * clothes, her perks and the gait, which change far less often than frames come.
 */
export const playerFootstep = (domain: DomainState, player: Pick<Entity, "posture">): FootstepProfile => {
  const stats = playerStatsOf(domain);
  const gait = gaitOf(player);
  const { items } = domain.inventory;
  const { equipment } = domain;
  const { perks } = domain.progression;
  if (cached?.stats === stats && cached.items === items && cached.equipment === equipment && cached.perks === perks && cached.gait === gait) return cached.profile;
  const crouch = CROUCH_SPEED_MULTIPLIER + (1 - CROUCH_SPEED_MULTIPLIER) * crouchSpeedBonus(perks);
  const profile = footstepProfile(stats, wornGarments(domain.inventory, equipment), gait, crouch);
  cached = { stats, items, equipment, perks, gait, profile };
  return profile;
};
