/*
 * The risk of death of a pedestrian hit by a car (ADR-0118, decision of 5.12: drawn from the
 * seed's stream, so the same run gives the same outcome). The curve is Tefft's (AAA Foundation,
 * 2011): the average risk of death by the impact speed, from the U.S. crashes of 1994-1998 weighted
 * for the sampling. Between its published points the curve is linear in the log-odds; past its ends
 * it goes on with the end segments' slopes.
 */

/** Tefft (2011): impact speed (km/h) and the risk of death at it. */
export const TEFFT: readonly (readonly [kmh: number, risk: number])[] = [
  [37, 0.1],
  [51, 0.25],
  [68, 0.5],
  [80, 0.75],
  [93, 0.9],
];

const logit = (p: number): number => Math.log(p / (1 - p));

/** The risk of death of an impact at `kmh` (pure). */
export const deathRisk = (kmh: number): number => {
  if (kmh <= 0) return 0;
  const t = TEFFT;
  let i = 1;
  while (i < t.length - 1 && kmh > t[i]![0]) i++;
  const [k0, p0] = t[i - 1]!;
  const [k1, p1] = t[i]!;
  const l = logit(p0) + ((logit(p1) - logit(p0)) * (kmh - k0)) / (k1 - k0);
  return 1 / (1 + Math.exp(-l));
};

/**
 * A wall after the flight is a second impact on a rigid obstacle (ADR-0118): the curve at the speed
 * into it times this, a game's assumption (a wall gives way less than a car's bonnet and windscreen,
 * which the curve was measured on).
 */
export const WALL_HARDER = 1.3;
/**
 * A car's wheel over the lying body (ADR-0118): this risk of death a wheel, whatever the speed (the
 * crush of a quarter of the car's weight on the chest or the pelvis), a game's assumption.
 */
export const WHEEL_RISK = 0.2;

/** The risk of the blow into a wall at `speed` (m/s). */
export const wallRisk = (speed: number): number => deathRisk(speed * 3.6 * WALL_HARDER);

/** Two independent blows: the risk that either kills. */
export const either = (a: number, b: number): number => 1 - (1 - a) * (1 - b);

/**
 * The share of the maximum health a survivor loses to a blow of risk `p` (ADR-0118): from 15% at
 * a shove of a car to some 75% at a blow that kills nine of ten.
 */
export const harmShare = (p: number): number => 0.15 + 0.6 * p;
