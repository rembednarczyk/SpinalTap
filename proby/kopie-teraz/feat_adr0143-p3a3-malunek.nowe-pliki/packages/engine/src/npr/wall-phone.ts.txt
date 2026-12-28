import { EAVES, INSERT, NET_FIELD } from "./worn-mark";

/** Where a phone paints the service panel its fronts have no box for (ADR-0143 P3a-3): the same places as `facade2077/inserts.ts` asks for first. */
const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(6))));
const F = NET_FIELD;

/** How long the tracks are where nothing ends them (m), and how far a panel keeps off the field over it and off the cornice. */
export const PANEL_ROOM = { long: 1, field: 0.12, cornice: 0.25 } as const;

export const WALL_PHONE_GLSL = /* glsl */ `
/** The middle of the painted panel on a wall (m), y 0 where there is none. */
vec2 phonePanel(vec4 pane, float bay, float bays, float storey, float ground, float floors, float rows, bool under, float seed) {
  if (under || bays < 1.5 || rows < 0.5) return vec2(0.0);
  float pier = 1.0 + mod(seed, bays - 1.0);
  float high = (pane.z - pane.y) * storey;
  float count = max(1.0, floor(high / ${f(F.least)}));
  float tall = 0.5 * count * min(high / count, (1.0 - 2.0 * pane.x) * bay - ${f(F.off)}) + ${f(F.frame + F.gap)};
  float mid = ground + 0.5 * (pane.y + pane.z) * storey;
  if (rows > 1.5 && rows < 2.5) return vec2(pier * bay, mid + storey - tall - ${f(PANEL_ROOM.long + INSERT.panel.high)});
  float top = floors > 1.5 ? mid + storey - tall - ${f(PANEL_ROOM.field)} : ground + storey + ${f(EAVES - PANEL_ROOM.cornice)};
  return vec2(pier * bay, top - ${f(INSERT.panel.high)});
}
`;
