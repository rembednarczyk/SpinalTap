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
  /** A shop's door tells it by standing so many times so far off its own middle (m): no arm hangs behind it, and by night its glass is smoked, the light behind it deeper by its own colour and so much of it left; a pink one is deep as it is. */
  shop: { off: 100, smoked: 0.75 },
  /** The two upright bars of the fanlight on a `barred` one: how far off its middle and half how wide (m). */
  bars: { off: 0.38, half: 0.0225 },
  /**
   * A phone's shop door is one pane over all of it, painted whole (m over its foot, its own middle at nought): how far before the wall;
   * a leaf `leaf` high with a lighter frame over it up to `over`; its plinth; two lights on each half between `from` and `to`, so far off the
   * edge, off the slit (`mid`) and from one another; two fields on each half under them, off its edges and off each other; half the slit
   * between the halves, over all the leaf, and half a line's width; how much of the lights is the even glow `even` of their light, for the dark goods left little of it; and the steels.
   * Under a lintel that left less than `least` metres of fanlight the leaf is only `low.leaf` high, the door's
   * own transom a bar across the glass over it; its lights keep `low.tone` of their brightness.
   */
  phone: {
    out: 0.126, leaf: 2.3, over: 0.06, plinth: 0.28, from: 1.25, to: 1.9, side: 0.14, mid: 0.08, apart: 0.07, off: 0.07, slit: 0.015, line: 0.0125, soft: 0.55, even: 0.95,
    least: 0.3, low: { leaf: 2, tone: 0.9 },
    steel: { plate: [0.168, 0.182, 0.232], field: [0.215, 0.232, 0.29], dark: [0.085, 0.095, 0.125] },
  },
} as const;

/** The kinds of a shop's pane, the times `shop.off` it stands off its middle: one with the fanlight's bars, a phone's whole door, both, and a phone's with the lower leaf (an even one has the bars). */
export const SHOP_PANES = { pane: 1, barred: 2, phone: 3, phoneBarred: 4, phoneLow: 5 } as const;

/** What a pane tells: `zero`, the wall's metre where the world's along it is nought; how far behind the wall's face the glass is (m); which of the wall's fronts it stands in, on a shop's door with its foot over the wall's (m, under half a metre). A phone's whole door has half its width in place of the second. */
export const doorPaneColor = (zero: number, behind: number, front: number): readonly [number, number, number, number] => [zero, behind, front, DOOR_PANES.mark];

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(6))));
const [D, A, R, H, B] = [DOOR_PANES, DOOR_PANES.arm, ROOM_LOOK, DOOR_PANES.phone, DOOR_PANES.bars];
const vec3 = (c: readonly number[]): string => `vec3(${c.map(f).join(", ")})`;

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

/** The steel of a phone's shop door at d (m from its middle and over its foot), half its width, its leaf's height; a = how much of it there is: none on its lights and over it. */
vec4 phoneLeaf(vec2 d, float half2, float top, float px) {
  float x = abs(d.x);
  float steel = 1.0 - cut(top + ${f(H.over)}, d.y, px);
  // How far inside the edge of the nearer of a half's two lights.
  float wide = 0.5 * (half2 - ${f(H.side + H.mid + H.apart)});
  float across = x - ${f(H.mid)} - step(${f(H.mid + H.apart / 2)} + wide, x) * (wide + ${f(H.apart)});
  across = min(across, wide - across);
  float pane = cut(0.0, across, px) * span(d.y, ${f(H.from)}, ${f(H.to)}, px);
  vec3 col = mix(${vec3(H.steel.plate)}, ${vec3(H.steel.dark)}, max(cut(-${f(H.plinth)}, -d.y, px), cut(top, d.y, px)));
  // The two halves' fields under the lights, in dark lines, and the slit between the halves.
  float high = 0.5 * (${f(H.from - H.plinth)} - 3.0 * ${f(H.off)});
  float y = d.y - ${f(H.plinth + H.off)};
  y -= step(high + ${f(H.off / 2)}, y) * (high + ${f(H.off)});
  float inside = min(min(x - ${f(H.off)}, half2 - ${f(H.off)} - x), min(y, high - y));
  col = mix(col, ${vec3(H.steel.dark)}, cut(0.0, inside, px));
  col = mix(col, ${vec3(H.steel.field)}, cut(${f(2 * H.line)}, inside, px));
  col = mix(col, ${vec3(H.steel.dark)}, cut(-${f(H.slit)}, -x, px) * (1.0 - cut(top, d.y, px)));
  // A line round every light.
  float round2 = cut(-${f(2 * H.line)}, across, px) * span(d.y, ${f(H.from - 2 * H.line)}, ${f(H.to + 2 * H.line)}, px);
  return vec4(mix(col, ${vec3(H.steel.dark)}, round2), steel * (1.0 - pane));
}

/** The glass and the room behind it, all of it self-lit as a shop window is; off = metres from the door's middle, y = up the wall. */
vec4 doorGlass(float off, float y, vec2 meta, vec4 told, vec3 at, vec3 n, vec3 v, vec3 along, float dist, float night, out float glow) {
  float kind = floor(off / ${f(D.shop.off)} + 0.5);
  float mid = off - kind * ${f(D.shop.off)};
  bool phone = kind > ${f(SHOP_PANES.phone - 0.5)};
  bool low = kind > ${f(SHOP_PANES.phoneLow - 0.5)};
  float behind = phone ? -${f(H.out)} : told.g;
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
    vec2 from = vec2(told.r + dot(along, at) - c * wide, y) + s * (${f(R.reveal[1])} - behind);
    from.x = clamp(from.x, 0.002, wide - 0.002);
    float bin = floor(seed * 256.0);
    vec3 seen = shopRoom(from, s, vec2(wide, ground), vec4(0.0, -9.0, wide, ground), light, bin + c * 17.0, shopKind(bin), px, dist);
    vec2 a = vec2(kind > 0.5 ? ${f(D.shop.off)} : off, y) + s * ${f(A.deep)};
    seen = mix(seen, dusk(light, ${f(A.tone)}), hungArm(vec2(abs(a.x) - ${f(A.off)}, a.y - ${f(A.top)}), px * (1.0 + ${f(A.deep)} / dist)));
    vec3 mirror = paneSky(vec2(from.x, y), reflect(-v, n), bin + c, px, 1.0 - night, 1.0);
    col = mix(col, glazed(seen, mirror, pow(1.0 - facing, 3.0), 0.0, lit * lit, 1.0 - night), show);
  }
#endif
  if (kind > 0.5) {
    col *= mix(vec3(1.0), light * ${f(D.shop.smoked)}, night * (1.0 - rosy(light)));
    vec2 d = vec2(mid, y - (told.b - c));
    float thin = max(dist * 0.0014, 0.0015);
#ifdef DUSK
    float kept = 1.0 / duskGlass(0.0);
#else
    const float kept = 1.0;
#endif
    float top = low ? ${f(H.low.leaf)} : ${f(H.leaf)};
    if (phone && d.y < top) col = mix(col, light * mix(vec3(0.4), light * ${f(H.even)}, night), ${f(H.soft)}) * (low ? ${f(H.low.tone)} : 1.0);
    vec4 leaf = phone ? phoneLeaf(d, told.g, top, thin) : vec4(0.0);
    if (mod(kind, 2.0) < 0.5) {
      float bar = cut(-${f(B.half)}, -abs(abs(d.x) - ${f(B.off)}), thin) * step(${f(H.leaf)}, d.y);
      leaf = mix(leaf, vec4(${vec3(H.steel.plate)}, 1.0), bar);
    }
    col = mix(col, leaf.rgb * kept, leaf.a);
    glow *= 1.0 - leaf.a;
  }
  return vec4(col, 1.0);
}
#endif
`;

/** After the rooms: the door's glass in the place of what the wall has there. */
export const DOOR_PANES_MAIN_GLSL = /* glsl */ `#if defined(PANES) || defined(${ROOMS})
  if (isDoorPane(vColor.a)) glass = doorGlass(vUV.x, vUV.y, vUV2, vColor, vWorldPos, n, v, wallward, dist, night, facadeGlow);
#endif
`;
