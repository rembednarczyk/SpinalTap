import type { Entity } from "./components";
import type { PoliceDispatch } from "./police-unit";
import { securityKey } from "./reinforcements";

/** Is `g` of a patrol car's crew out on a call? It keeps an eye on her then, unless the security hunts her (`ganger-perception`). */
export const onCallCrew = (d: PoliceDispatch, g: Pick<Entity, "security">): boolean => {
  if (!g.security || d.units.length === 0) return false;
  const key = securityKey(g.security);
  return d.units.some((u) => u.crew.includes(key));
};
