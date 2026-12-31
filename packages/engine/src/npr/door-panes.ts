import { SHOP_LIGHT, shopLine } from "./shop-fronts";
import { ROOMS, ROOM_LOOK } from "./toon-rooms";

/**
 * The glass of a door of the game in a wall of shop fronts (ADR-0143 P3a-3): behind it is the room of the front it stands in, the
 * very one the shop windows beside it show, so the floor, the back wall and the ceiling run on from pane to pane as one walks by.
 * The pane tells its wall's own numbers (uv2), how high up the wall it is (uv.y), and in its colour where on the wall the world's
 * nought is, so the room stands still as the door slides. Where the windows are flat, so is this.
 */
export const DOOR_PANES = {
  /** The colour's alpha on such a pane: over the dressing's glass, under the superstructures' (`SUPER_MARK`). */
  mark: 0.765,
  slack: 0.01,
  /** The arms of the vision's clinic, one hung behind each leaf: how far off the door's middle and how far in, their top on the wall, how much of the room's light is left on them (m). */
  arm: { off: 0.35, deep: 0.3, top: 1.28, tone: 0.3 },
  /** A shop's door tells it by standing so far off its own middle (m), over half of it: no arm hangs behind it, and by night its glass is smoked, the light behind it deeper by its own colour and so much of it left; a pink one is deep as it is. */
  shop: { off: 100, smoked: 0.75 },
} as const;

/** What a pane tells: `zero`, the wall's metre where the world's along it is nought; how far behind the wall's face the glass is (m); which of the wall's fronts it stands in. */
export const doorPaneColor = (zero: number, behind: number, front: number): readonly [number, number, number, number] => [zero, behind, front, DOOR_PANES.mark];

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(6))));
const [D, A, R] = [DOOR_PANES, DOOR_PANES.arm, ROOM_LOOK];

export const DOOR_PANES_GLSL = /* glsl */ `
#if defined(PANES) || defined(${ROOMS})
bool isDoorPane(float a) {
  return a > ${f(D.mark - D.slack)} && a < ${f(D.mark + D.slack)};
}

/** A limb of an arm from a to b, so wide at each. */
float armPart(vec2 p, vec2 a, vec2 b, float wa, float wb, float px) {
  vec2 d = b - a;
  float t = clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0);
  return cut(0.0, mix(wa, wb, t) - length(p - a - d * t), px);
}

/** An arm of steel hung by its shoulder, 1 on it; p from its top (m). */
float hungArm(vec2 p, float px) {
  float arm = max(armPart(p, vec2(0.0, 0.3), vec2(0.0, 0.0), 0.008, 0.008, px), armPart(p, vec2(0.0), vec2(0.01, -0.26), 0.052, 0.036, px));
  arm = max(arm, armPart(p, vec2(0.01, -0.33), vec2(-0.02, -0.56), 0.04, 0.022, px));
  arm = max(arm, cut(-0.03, -length(p - vec2(0.012, -0.295)), px));
  arm = max(arm, armPart(p, vec2(-0.022, -0.61), vec2(-0.024, -0.65), 0.028, 0.032, px));
  for (int i = 0; i < 4; i++) {
    float k = float(i) - 1.5;
    arm = max(arm, armPart(p, vec2(-0.024 + 0.017 * k, -0.67), vec2(-0.026 + 0.022 * k, -0.76 + 0.012 * k * k), 0.008, 0.005, px));
  }
  return max(arm, armPart(p, vec2(0.0, -0.62), vec2(0.03, -0.68), 0.01, 0.006, px));
}

/** The glass and the room behind it, all of it self-lit as a shop window is; off = metres from the door's middle, y = up the wall. */
vec4 doorGlass(float off, float y, vec2 meta, vec4 told, vec3 at, vec3 n, vec3 v, vec3 along, float dist, float night, out float glow) {
  float storey; float bay; float style; float shop; float seed;
  facadeDecode(meta, storey, bay, style, shop, seed);
  float ground = storey * 1.25;
  float wide = fract(seed * 3.1) <= 0.5 ? bay * 2.0 : bay;
  float c = floor(told.b + 0.5);
${shopLine("  float h = hash(vec2(c, seed * 53.0));", "night")}
  vec3 light = ${SHOP_LIGHT};
  float lit = 0.5 + 0.5 * night;
  glow = lit;
  vec3 dark = vec3(0.04, 0.055, 0.08);
  vec3 col = mix(dark, light * mix(1.2, 0.7, clamp((y - 0.45) / max(ground - 1.3, 0.5), 0.0, 1.0)), lit);
#ifdef ${ROOMS}
  float show = 1.0 - smoothstep(${f(R.near)}, ${f(R.far)}, dist);
  if (show > 0.0) {
    float facing = max(dot(v, n), 0.05);
    vec2 s = vec2(-dot(v, along), -v.y) / facing;
    float px = max(dist * 0.0014 / mix(1.0, facing, ${f(R.slant)}), 0.0015);
    // The room begins at the plane of the windows' panes, so far behind this one; past the partition its end is seen.
    vec2 from = vec2(told.r + dot(along, at) - c * wide, y) + s * (${f(R.reveal[1])} - told.g);
    from.x = clamp(from.x, 0.002, wide - 0.002);
    float bin = floor(seed * 256.0);
    vec3 seen = shopRoom(from, s, vec2(wide, ground), vec4(0.0, -9.0, wide, ground), light, bin + c * 17.0, shopKind(bin), px, dist);
    vec2 a = vec2(off, y) + s * ${f(A.deep)};
    seen = mix(seen, dusk(light, ${f(A.tone)}), hungArm(vec2(abs(a.x) - ${f(A.off)}, a.y - ${f(A.top)}), px * (1.0 + ${f(A.deep)} / dist)));
    vec3 mirror = paneSky(vec2(from.x, y), reflect(-v, n), bin + c, px, 1.0 - night, 1.0);
    col = mix(col, glazed(seen, mirror, pow(1.0 - facing, 3.0), 0.0, lit * lit, 1.0 - night), show);
  }
#endif
  if (off > ${f(D.shop.off / 2)}) col *= mix(vec3(1.0), light * ${f(D.shop.smoked)}, night * (1.0 - rosy(light)));
  return vec4(col, 1.0);
}
#endif
`;

/** After the rooms: the door's glass in the place of what the wall has there. */
export const DOOR_PANES_MAIN_GLSL = /* glsl */ `#if defined(PANES) || defined(${ROOMS})
  if (isDoorPane(vColor.a)) glass = doorGlass(vUV.x, vUV.y, vUV2, vColor, vWorldPos, n, v, wallward, dist, night, facadeGlow);
#endif
`;
