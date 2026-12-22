/*
 * A vehicle of the traffic stepping aside to go round someone standing in its lane (ADR-0050), where walls narrow
 * its way (Alchemia's ramp and P-1, `ownWayRoom`). Out of `traffic-system.ts` for its 500 lines (ADR-0031).
 */

/**
 * Where a vehicle going round the player steps within `room`: the side away from them if it fits,
 * else the other side if that does, else as far as the room lets it on the side away (it does not
 * clear them, so it waits and sounds the horn). Never further aside than `most` (m).
 */
export const roundWithin = (room: readonly [number, number], away: number, other: number, most: number): number => {
  const fits = (t: number) => t >= room[0] && t <= room[1] && Math.abs(t) <= most;
  if (fits(away)) return away;
  if (fits(other)) return other;
  return Math.max(room[0], Math.min(room[1], away));
};
