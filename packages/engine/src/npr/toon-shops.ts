/**
 * The rooms behind the shop fronts (ADR-0143, `?look=okna`), a part of `ROOMS_GLSL`: six kinds of place, one to a
 * building by its seed, each of flat cels in the front's one light. A clinic's cabinets, a bar's bottles, clothes on
 * rails, a hall of machines, an office and a shop with goods up to the ceiling.
 */

export const SHOP_LOOK = {
  /** How deep the rooms are (m). */
  depth: 4.6,
  /** Share of the fronts with somebody in them. */
  somebody: 0.33,
  /** `shopKind`: the seed's bin through a line and two remainders, chosen so the story's fronts by the clinic come out right. */
  roll: [3, 64, 101],
  /** A room in pink light: what is left of its light on the back wall, on the clinic's, and of the white in its palest things; how much of the light lies over all of a clinic's things. */
  rose: { back: 0.8, clinic: 1, pale: 0.35, soft: 0.65 },
  /**
   * The clinic's sheet on the glass, in two openings of five (by whole numbers: on the model street its first window and its last), of those over
   * `least` metres wide: its plum, a white cross on it; half its size, how far off the opening's middle bar, how high its middle is and how far behind the pane (m).
   */
  sheet: { color: [0.24, 0.13, 0.32], half: 0.24, off: 0.22, high: 1.62, deep: 0.01, least: 0.95, roll: [2, 5, 1.5] },
} as const;

/** The kinds in `shopKind`'s order. */
export const SHOP_KINDS = ["clinic", "bar", "clothes", "machines", "office", "goods"] as const;
export type ShopKind = (typeof SHOP_KINDS)[number];

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));
const L = SHOP_LOOK;

export const SHOPS_GLSL = /* glsl */ `
/** Which of the ${SHOP_KINDS.length} kinds of place a building's fronts are, from its seed's bin 0..255: whole numbers, the same on every card. */
float shopKind(float bin) {
  return mod(mod(bin * ${f(L.roll[0])} + ${f(L.roll[1])}, ${f(L.roll[2])}), ${f(SHOP_KINDS.length)});
}

/** 1 in the deep pink of the neons' night, 0 in every other light. */
float rosy(vec3 light) {
  return step(2.8 * light.g, light.r);
}

/** What is printed on a poster or a screen, 1 on the motif; p from its middle, some 0.74 m across and 0.84 m high. */
float printed(vec2 p, float which, float px) {
  if (which < 1.0) {
    // A price list: its heading and lines of writing.
    float line = floor((p.y + 0.36) / 0.1);
    return max(span(p.y, 0.16, 0.3, px) * cut(-0.26, -abs(p.x), px), calm(span(fract((p.y + 0.36) / 0.1), 0.2, 0.62, px / 0.1), 0.42, 0.042 / px) * step(p.y, 0.06) * span(p.x, -0.26, 0.26 - 0.24 * hash(vec2(line, which)), px));
  }
  if (which < 2.0) {
    // A carp: a long body bent a little, and its tail.
    vec2 q = vec2(p.x + 0.35 * p.y * p.y, p.y);
    return max(cut(-1.0, -length(q / vec2(0.12, 0.26)), px / 0.12), cut(0.0, min(-q.y - 0.2, 0.18 - abs(q.x) + 0.4 * (-q.y - 0.36)), px) * step(-0.38, q.y));
  }
  if (which < 3.0) {
    // A large character in four strokes.
    float strokes = max(span(p.y, 0.16, 0.24, px) * cut(-0.24, -abs(p.x), px), span(p.x, -0.04, 0.04, px) * cut(-0.34, -abs(p.y), px));
    return max(strokes, cut(-0.045, -abs(abs(p.x) - 0.1 + 0.55 * (p.y + 0.02)), px) * span(p.y, -0.32, 0.02, px));
  }
  if (which < 4.0) return cut(0.5, fract((p.x + p.y) / 0.3), px / 0.3) * cut(-0.34, -max(abs(p.x), abs(p.y)), px);
  if (which < 5.0) return max(cut(-0.13, -length(p - vec2(0.0, 0.1)), px), cut(-0.3 - 0.5 * p.y, -abs(p.x), px) * cut(0.08, -p.y, px) * step(-0.4, p.y));
  // Mountains over a line of water.
  return max(cut(0.0, 0.2 - p.y - 1.1 * abs(p.x + 0.08), px) * cut(-0.12, p.y, px), span(p.y, -0.26, -0.2, px) * cut(-0.28, -abs(p.x), px));
}

/** Goods on boards row metres apart: places wide metres each, their sizes and tones by a roll. a = how much of the place is filled. */
vec4 stacked(vec2 q, vec2 px, float wide, float row, float id, vec3 light) {
  vec2 cell = vec2(q.x / wide, q.y / row);
  float h = hash(floor(cell) + id * 7.0);
  float body = span(fract(cell.x), 0.1, 0.9, px.x / wide) * span(fract(cell.y) * row, 0.0, row * (0.4 + 0.45 * h), px.y) * step(0.14, h);
  vec3 tone = h > 0.76 ? mix(light, vec3(1.0), 0.5) : h > 0.45 ? dusk(light, 0.66) : dusk(light, 0.42);
  // Finer than the picture the goods run together into their mean.
  float seen = clear(0.8 * wide / px.x);
  return vec4(mix(dusk(light, 0.72), tone, seen), mix(0.55, body, seen));
}

/** A wall of the room, the back one or a side: q = metres along it and up, px = a pixel's width along it and up. */
vec3 shopWall(vec3 col, vec3 light, vec2 q, vec2 px, float id, float kind, bool side) {
  vec3 pale = mix(light, vec3(1.0), 0.55 * mix(1.0, ${f(L.rose.pale)}, rosy(light))) * 1.04;
  float board = 0.0;
  vec4 goods = vec4(0.0);
  if (kind < 0.5) {
    // The clinic: white cabinets over a counter's height of boxes.
    float cabinet = span(q.y, 1.95, 2.75, px.y);
    float door = calm(cut(-0.02, -abs(fract(q.x / 0.6) - 0.5) * 0.6 + 0.26, px.x), 0.1, 0.1 / px.x);
    col = mix(col, mix(dusk(light, 0.62), pale, door), cabinet);
    goods = stacked(q - vec2(0.0, 1.12), px, 0.17, 0.4, id, light);
    goods.a *= span(q.y, 1.12, 1.9, px.y);
    board = span(q.y, 1.06, 1.12, px.y) + span(q.y, 1.48, 1.52, px.y);
  } else if (kind < 1.5) {
    // The bar: bottles on lit shelves behind it, pictures on the walls beside it.
    float shelves = side ? 0.0 : span(q.y, 1.15, 2.55, px.y);
    vec2 cell = vec2(q.x / 0.15, (q.y - 1.15) / 0.46);
    float h = hash(floor(cell) + id * 3.0);
    float x = abs(fract(cell.x) - 0.5) * 0.15;
    float y = fract(cell.y) * 0.46;
    float bottle = max(cut(-0.05, -x, px.x) * cut(-0.2 - 0.05 * h, -y, px.y), cut(-0.018, -x, px.x) * cut(-0.3 - 0.06 * h, -y, px.y)) * step(0.1, h);
    vec3 glassy = h > 0.7 ? dusk(light, 0.32) : h > 0.4 ? dusk(light, 0.62) * vec3(1.0, 0.7, 0.62) : pale;
    float seen = clear(0.1 / px.x);
    goods = vec4(mix(dusk(light, 0.78), glassy, seen), mix(0.5, bottle, seen) * shelves);
    col = mix(col, light * 1.06, shelves);
    board = span(y, 0.0, 0.035, px.y) * shelves;
  } else if (kind < 2.5) {
    // Clothes: garments on a rail, shoulders narrower than the hem, folded ones on the board over it.
    vec2 cell = vec2(q.x / 0.3, 0.0);
    float h = hash(vec2(floor(cell.x), id));
    float x = abs(fract(cell.x) - 0.5) * 0.3;
    float drop = 1.72 - q.y;
    float garment = cut(-0.07 - 0.07 * min(drop * 3.0, 1.0), -x, px.x) * cut(0.0, drop, px.y) * cut(-0.7 - 0.45 * h, -drop, px.y) * step(0.12, h);
    vec3 cloth = h > 0.75 ? pale : h > 0.5 ? dusk(light, 0.7) * vec3(1.0, 0.66, 0.78) : h > 0.3 ? dusk(light, 0.6) * vec3(0.7, 0.82, 1.0) : dusk(light, 0.36);
    float seen = clear(0.2 / px.x);
    goods = vec4(mix(dusk(light, 0.7), cloth, seen), mix(0.6 * span(q.y, 0.75, 1.72, px.y), garment, seen));
    vec4 folded = stacked(q - vec2(0.0, 2.05), px, 0.42, 0.2, id + 5.0, light);
    folded.a *= span(q.y, 2.05, 2.62, px.y);
    if (folded.a > goods.a) goods = folded;
    board = span(q.y, 1.72, 1.755, px.y) + span(q.y, 2.0, 2.05, px.y);
  } else if (kind < 3.5) {
    // The machines, shoulder to shoulder: a dark body, a lit screen with its motif, a strip of light over it.
    float n = floor(q.x / 0.64);
    float h = hash(vec2(n, id));
    float x = (fract(q.x / 0.64) - 0.5) * 0.64;
    float body = cut(-0.29, -abs(x), px.x) * cut(-1.95, -q.y, px.y);
    vec3 glow = h > 0.66 ? pale : h > 0.33 ? light * vec3(1.05, 0.78, 1.0) : light * vec3(0.8, 1.05, 1.1);
    float screen = cut(-0.23, -abs(x), px.x) * span(q.y, 0.98, 1.68, px.y);
    vec3 face = mix(glow * 1.05, dusk(light, 0.4), printed(vec2(x, q.y - 1.33) * 1.25, 1.0 + floor(h * 5.0), px.x * 1.25));
    vec3 machine = mix(dusk(light, 0.42), face, screen);
    machine = mix(machine, pale, max(cut(-0.25, -abs(x), px.x) * span(q.y, 1.76, 1.88, px.y), cut(-0.2, -abs(x), px.x) * span(q.y, 0.8, 0.88, px.y)));
    float seen = clear(0.46 / px.x);
    col = mix(col, mix(dusk(light, 0.75), machine, seen), max(body, (1.0 - seen) * cut(-1.95, -q.y, px.y)));
  } else if (kind < 4.5) {
    // The office: binders on a low cupboard, a board with papers, a clock.
    goods = stacked(q - vec2(0.0, 0.95), px, 0.1, 0.42, id, light);
    goods.a *= span(q.y, 0.95, 1.33, px.y) * step(0.3, hash(vec2(floor(q.x / 1.2), id)));
    board = span(q.y, 0.9, 0.95, px.y);
    col = mix(col, dusk(light, 0.74), cut(-0.9, -q.y, px.y));
    vec2 c = vec2((fract(q.x / 2.3) - 0.5) * 2.3, q.y - 1.95);
    float wide = cut(-0.75, -abs(c.x), px.x) * cut(-0.42, -abs(c.y), px.y);
    vec2 note = vec2(c.x / 0.36, c.y / 0.3);
    float paper = span(fract(note.x), 0.14, 0.86, px.x / 0.36) * span(fract(note.y), 0.16, 0.86, px.y / 0.3) * step(0.42, hash(floor(note) + id));
    col = mix(col, mix(dusk(light, 0.72), pale, calm(paper, 0.3, 0.1 / px.x)), wide);
    col = mix(col, pale, cut(-0.17, -length(c - vec2(1.0, 0.45)), px.x));
  } else {
    // The shop: goods up to the ceiling.
    float shelved = span(q.y, 0.3, 2.94, px.y);
    goods = stacked(q - vec2(0.0, 0.3), px, 0.24, 0.44, id, light);
    goods.a *= shelved;
    board = span(fract((q.y - 0.3) / 0.44) * 0.44, 0.4, 0.44, px.y) * shelved;
  }
  col = mix(col, goods.rgb, goods.a);
  col = mix(col, dusk(light, 0.5), min(board, 1.0));
  // Posters where a wall is free: beside the bar and over the machines.
  float place = floor(q.x / 1.9);
  float roll = hash(vec2(place, id + 53.0));
  if (kind > 2.5 && kind < 3.5 || kind > 0.5 && kind < 1.5 && side) {
    vec2 p = vec2((fract(q.x / 1.9) - 0.5) * 1.9, q.y - (kind < 1.5 ? 1.75 : 2.5));
    float sheet = cut(-0.37, -abs(p.x), px.x) * cut(-0.42, -abs(p.y), px.y) * step(0.35, roll);
    bool dark = fract(roll * 13.0) > 0.5;
    col = mix(col, mix(dark ? dusk(light, 0.5) : pale, dark ? pale : dusk(light, 0.55), printed(p, floor(fract(roll * 29.0) * 6.0), px.x)), sheet);
  }
  return col;
}

/**
 * Somebody in a shop, in one of three ways: upright, bent over a counter, or sitting with only head and back over it.
 * x = how much of the pixel is theirs, y = how much of that is hair.
 */
vec2 shopper(vec2 p, float pose, float px) {
  if (pose < 1.0) return vec2(standing(p, px), cut(1.5, p.y, px));
  if (pose < 2.0) {
    vec2 q = vec2(p.x - 0.42 * max(p.y - 0.95, 0.0), p.y + 0.14 * max(p.y - 0.95, 0.0));
    float arm = cut(-0.04, -abs(p.y - 1.08 - 0.25 * (p.x - 0.1)), px) * span(p.x, 0.05, 0.5, px);
    return vec2(max(standing(q, px), arm), cut(1.52, q.y, px));
  }
  vec2 q = vec2(p.x, p.y + 0.42);
  float back2 = cut(-0.23, -abs(p.x), px) * span(p.y, 0.35, 0.82, px);
  return vec2(max(standing(q, px), back2), cut(1.45, q.y, px));
}

/** A shop's room in its light's colour: from, s, size, px and dist as a home's, kind = \`shopKind\`. */
vec3 shopRoom(vec2 from, vec2 s, vec2 size, vec4 pane, vec3 light, float id, float kind, float px, float dist) {
  vec2 hit = roomHit(from, s, vec4(0.0, 0.0, size), ${f(L.depth)});
  vec2 at = from + s * hit.x;
  float fine = px * (1.0 + hit.x / dist);
  // Along a side wall and on the ceiling a pixel is as much deeper as the look is steeper.
  float across = fine * leaning(s);
  vec2 deep = vec2(across, fine) / max(abs(s), vec2(0.12));
  vec3 pale = mix(light, vec3(1.0), 0.6 * mix(1.0, ${f(L.rose.pale)}, rosy(light))) * 1.08;
  vec3 col = light;
  if (hit.y > 2.5) col = dusk(light, 0.72 + 0.1 * calm(step(0.5, fract(at.x / 0.6 + floor(hit.x / 0.6) * 0.5)), 0.5, 0.3 / deep.y));
  else if (hit.y > 1.5) {
    // Rows of tubes going back; the office has square panels.
    float across = kind > 3.5 && kind < 4.5 ? 0.3 : 0.09;
    float along = kind > 3.5 && kind < 4.5 ? 0.45 : 0.12;
    float tube = cut(-across, -abs(fract(at.x / 1.5) - 0.5) * 1.5, fine) * calm(step(along, fract(hit.x / 1.2)), 1.0 - along, 1.2 * along / deep.y);
    col = mix(light * 0.92, pale, tube);
  } else {
    bool side = hit.y > 0.5;
    col = shopWall(mix(light, vec3(1.0), 0.12) * 1.06, light, vec2(side ? hit.x : at.x, at.y), vec2(side ? deep.x : across, fine), id, kind, side);
    if (side) col = col * mix(vec3(1.0), light, 0.15) * 0.96;
    else col *= mix(1.0, kind < 0.5 ? ${f(L.rose.clinic)} : ${f(L.rose.back)}, rosy(light));
  }
  float lz = 1.5;
  if (kind > 0.5 && kind < 1.5 && lz < hit.x) {
    // Round lamps in a row over the bar: true spheres, how near the ray goes by their middles.
    float n = floor((from.x + s.x * lz) / 1.15);
    float y = size.y - 1.35;
    vec3 ray = normalize(vec3(s, 1.0));
    vec3 to = vec3((n + 0.5) * 1.15 - from.x, y - from.y, lz);
    float lp = px * (1.0 + lz / dist);
    vec2 l = from + s * lz - vec2((n + 0.5) * 1.15, y);
    col = mix(col, dusk(light, 0.45), span(l.x, -0.012, 0.012, lp) * cut(0.1, l.y, lp));
    // No lamp is brighter than its light.
    col = mix(col, pale * max(light.r, max(light.g, light.b)), cut(-0.16, -length(to - ray * dot(to, ray)), lp));
  }
  // The counter across the room, somebody at it, and the goods set out behind the pane.
  float cz = 2.3;
  if (cz < hit.x) {
    vec2 c = from + s * cz;
    float cp = px * (1.0 + cz / dist);
    if (hash(vec2(id, 3.0)) > ${f(1 - L.somebody)}) {
      vec2 who = shopper(c - vec2(size.x * (0.2 + 0.6 * hash(vec2(id, 4.0))), 0.12), floor(hash(vec2(id, 8.0)) * 3.0), cp);
      vec3 coat = hash(vec2(id, 9.0)) > 0.5 ? dusk(light, 0.5) * vec3(1.0, 0.7, 0.75) : dusk(light, 0.26);
      col = mix(col, mix(coat, dusk(light, 0.14), who.y), who.x);
    }
    if (kind < 1.5 || kind > 3.5) {
      float counter = span(c.x, size.x * 0.12, size.x * 0.75, cp) * cut(-1.02, -c.y, cp);
      col = mix(col, mix(dusk(light, 0.8), light * 1.05, cut(0.94, c.y, cp)), counter);
      // The office's screens on the desk.
      float screen = cut(-0.27, -abs(fract(c.x / 1.1) - 0.5) * 1.1, cp) * span(c.y, 1.08, 1.42, cp) * span(c.x, size.x * 0.12, size.x * 0.75, cp) * step(3.5, kind) * step(kind, 4.5);
      col = mix(col, dusk(light, 0.3), screen);
    }
  }
  float dz = 0.42;
  if (dz < hit.x) {
    vec2 d = from + s * dz;
    float dp = px * (1.0 + dz / dist);
    if (kind > 1.5 && kind < 2.5) {
      // A dummy in the window, pale, with the coat it shows.
      vec2 p = d - vec2(size.x * (0.22 + 0.56 * hash(vec2(id, 43.0))), 0.42);
      float dummy = standing(p, dp);
      col = mix(col, mix(dusk(light, 0.4) * vec3(1.0, 0.75, 0.85), pale, max(cut(1.42, p.y, dp), cut(-0.75, -p.y, dp))), dummy);
    } else {
      float good = floor(d.x / 0.34);
      float h = hash(vec2(good, id + 41.0));
      float tall = 0.12 + 0.3 * h;
      float shape = span(fract(d.x / 0.34), 0.14, 0.86 - 0.3 * step(0.6, h) * cut(pane.y + tall * 0.6, d.y, dp), dp / 0.34);
      float few = kind > 4.5 ? 0.45 : 0.8;
      col = mix(col, h > 0.85 ? light * 0.8 : dusk(light, 0.42), shape * cut(-pane.y - tall, -d.y, dp) * step(few, h));
    }
  }
  if (kind < 0.5) col = mix(col, light * 1.05, ${f(L.rose.soft)} * rosy(light));
  if (kind < 0.5 && pane.y > 0.0 && pane.z - pane.x > ${f(L.sheet.least)} && mod(id + ${f(L.sheet.roll[0])} * floor(pane.x), ${f(L.sheet.roll[1])}) < ${f(L.sheet.roll[2])}) {
    // Cut by no pier and no bar: it hangs on the glass of one half. White on plum, never red on white nor white on red; a door's glass has crosses of its own.
    vec2 c = abs(from + s * ${f(L.sheet.deep)} - vec2(0.5 * (pane.x + pane.z) + ${f(L.sheet.off)}, ${f(L.sheet.high)}));
    float arm = ${f(L.sheet.half)} * 0.68;
    float white = max(cut(-arm, -c.x, px) * cut(-0.08, -c.y, px), cut(-0.08, -c.x, px) * cut(-arm, -c.y, px));
    col = mix(col, mix(vec3(${L.sheet.color.map(f).join(", ")}), vec3(0.92, 0.85, 0.92), white), cut(-${f(L.sheet.half)}, -max(c.x, c.y), px));
  }
  return col;
}`;
