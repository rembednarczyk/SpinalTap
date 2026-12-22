/**
 * Rooms behind the facades' glass (ADR-0143, `?look=okna`), compiled into the facade material with ROOMS. Interior
 * mapping (van Dongen 2008): the eye's ray goes on through the pane and meets the walls, the ceiling and the floor of a
 * box behind it, in the shader alone. Here they are flat cels in two tones with a lamp, curtains, shelves and now and
 * then somebody in the window, and the pane lies back in the depth of the wall.
 *
 * It paints only inside the mask `facadeGlass` returns and never adds to its glow, so doors, signs and the haze see the
 * same windows; from `far` metres on the picture is `facadeGlass`'s own.
 */

/** The define of the facade material. */
export const ROOMS = "ROOMS";

export const ROOM_LOOK = {
  /** Metres from the eye the rooms fade over into today's flat panes. */
  near: 28,
  far: 64,
  /** How deep the pane lies in the wall (m): homes, shops. */
  reveal: [0.2, 0.14],
  /** How deep the rooms are (m): homes, shops. */
  depth: [3.4, 4.6],
  /** Shares of the lit homes with curtains, with a drawn blind and with somebody standing in them. */
  curtains: 0.62,
  blind: 0.14,
  somebody: 0.2,
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));
const L = ROOM_LOOK;

export const ROOMS_GLSL = /* glsl */ `
#ifdef ROOMS
/** 0 below e, 1 above, over a pixel's width px: a hard cel edge that does not crawl. */
float cut(float e, float x, float px) {
  return clamp((x - e) / px + 0.5, 0.0, 1.0);
}

/** 1 inside lo..hi. */
float span(float x, float lo, float hi, float px) {
  return cut(lo, x, px) * cut(-hi, -x, px);
}

/** Somebody seen against the room: head, neck, sloping shoulders and arms; p from the middle between their feet (m). */
float standing(vec2 p, float px) {
  float x = abs(p.x);
  float head = cut(-0.105, -length((p - vec2(0.0, 1.57)) * vec2(1.12, 0.85)), px);
  float neck = cut(-0.045, -x, px) * span(p.y, 1.3, 1.5, px);
  // Shoulders at 1.38 m falling away from the neck, the waist in at a metre, the coat out below it.
  float top = 1.42 - 0.35 * x - 3.0 * max(x - 0.17, 0.0);
  float half2 = p.y > 1.0 ? 0.15 + 0.2 * (p.y - 1.0) : 0.15 + 0.07 * (1.0 - p.y);
  float body = cut(-half2, -x, px) * cut(-top, -p.y, px);
  float arm = cut(-0.035, -abs(x - 0.2 - 0.05 * (1.3 - p.y)), px) * span(p.y, 0.82, 1.32, px);
  return max(max(head, neck), max(body, arm));
}

/** The night sky or the day's in a pane: the roofs across the street stand dark against it, slanting glints over both. */
vec3 paneSky(vec2 at, vec3 out3, float pane, float px, float day) {
  float roofs = 0.1 + 0.16 * hash(vec2(floor(at.x * 0.45 + out3.x * 2.0), pane)) ;
  vec3 sky = mix(fogColor * 1.35 + vec3(0.06, 0.066, 0.11), fogColor * 0.95 + vec3(0.08, 0.1, 0.13), day);
  vec3 street = mix(vec3(0.028, 0.03, 0.05) + fogColor * 0.25, fogColor * 0.42, day);
  vec3 col = mix(street, sky, step(roofs, out3.y));
  float slant = fract((at.x + at.y * 0.55) / 1.9 + pane * 3.7);
  return col * (1.0 + 0.45 * span(slant, 0.2, 0.36, px / 1.9) + 0.3 * span(slant, 0.42, 0.46, px / 1.9));
}

/** The first of a box's walls the ray from the pane meets: x its distance behind the pane, y 0 back, 1 side, 2 ceiling, 3 floor. */
vec2 roomHit(vec2 from, vec2 s, vec4 box, float depth) {
  float side = s.x > 0.0 ? (box.z - from.x) / max(s.x, 1e-4) : (box.x - from.x) / min(s.x, -1e-4);
  float level = s.y > 0.0 ? (box.w - from.y) / max(s.y, 1e-4) : (box.y - from.y) / min(s.y, -1e-4);
  float t = min(depth, min(side, level));
  float which = t >= depth ? 0.0 : side <= level ? 1.0 : s.y > 0.0 ? 2.0 : 3.0;
  return vec2(t, which);
}

/** A home's room: from = the pane's point in the cell (m), s = metres across and up per metre in, size = the cell. */
vec3 homeRoom(vec2 from, vec2 s, vec2 size, vec4 pane, vec3 light, float id, float px) {
  float depth = ${f(L.depth[0])} * (0.75 + 0.5 * hash(vec2(id, 2.0)));
  vec2 hit = roomHit(from, s, vec4(0.0, 0.0, size), depth);
  vec2 at = from + s * hit.x;
  float far = px * (1.0 + hit.x);
  // The paint of the walls: the light's own colour, warmer or cooler room by room.
  float tone = hash(vec2(id, 5.0));
  vec3 paint = light * (tone > 0.72 ? vec3(0.82, 0.92, 0.98) : tone > 0.45 ? vec3(1.0, 0.84, 0.74) : vec3(1.0, 0.95, 0.86));
  vec3 col = paint * 0.94;
  if (hit.y > 2.5) col = paint * vec3(0.36, 0.27, 0.24);
  else if (hit.y > 1.5) col = paint * 1.0;
  else if (hit.y > 0.5) {
    col = paint * 0.66;
    // A bookcase along the side wall: dark shelves with a few backs of books.
    float shelf = step(0.5, hash(vec2(id, 7.0))) * step(1.0, hit.x);
    float books = step(0.45, hash(vec2(floor(hit.x * 9.0), floor(at.y / 0.38) + id)));
    col = mix(col, paint * (0.2 + 0.28 * books * span(fract(at.y / 0.38), 0.12, 0.8, far / 0.38)), shelf * cut(-2.1, -at.y, far));
  } else {
    // The back wall: a door or a wardrobe, a picture, the skirting's darker band.
    float where = 0.2 + 0.6 * hash(vec2(id, 11.0));
    float door = span(at.x, size.x * where - 0.45, size.x * where + 0.45, far) * cut(-2.05, -at.y, far);
    col = mix(col, paint * 0.42, door);
    float off = size.x * fract(where + 0.45);
    float picture = span(at.x, off - 0.32, off + 0.32, far) * span(at.y, 1.35, 1.85, far);
    col = mix(col, paint * vec3(0.4, 0.42, 0.55), picture * (1.0 - door));
    col *= 1.0 - 0.3 * cut(-0.85, -at.y, far);
  }
  // The lamp hangs in the middle of the room: a flex, a shade and the light on the ceiling round it.
  float lz = depth * 0.45;
  if (lz < hit.x) {
    vec2 l = from + s * lz - vec2(size.x * 0.5, size.y - 0.75);
    float lp = px * (1.0 + lz);
    col = mix(col, paint * 0.25, span(l.x, -0.012, 0.012, lp) * cut(0.1, l.y, lp));
    col = mix(col, vec3(1.0, 0.95, 0.82) * 1.05, cut(-0.24 + 0.55 * l.y, -abs(l.x), lp) * span(l.y, -0.1, 0.12, lp));
  }
  // Somebody by the window, dark against the room.
  float who = step(1.0 - ${f(L.somebody)}, hash(vec2(id, 13.0)));
  float wz = 0.7 + 0.9 * hash(vec2(id, 17.0));
  if (who > 0.5 && wz < hit.x) {
    vec2 w = from + s * wz - vec2(mix(pane.x, pane.z, 0.25 + 0.5 * hash(vec2(id, 19.0))), 0.0);
    col = mix(col, light * vec3(0.16, 0.11, 0.17), standing(w, px * (1.0 + wz)));
  }
  // What hangs behind the pane itself.
  float hang = hash(vec2(id, 23.0));
  if (hang < ${f(L.blind)}) {
    // A drawn blind, lit from behind, and the shadow of who stands at it.
    float slats = 0.92 + 0.08 * step(0.5, fract(from.y / 0.14));
    vec3 blind = light * 0.95 * slats;
    blind = mix(blind, light * 0.5, who * standing(from - vec2(mix(pane.x, pane.z, 0.45), 0.1), px * 3.0));
    col = mix(col, blind, cut(pane.y + (pane.w - pane.y) * 0.22, from.y, px));
  } else if (hang < ${f(L.blind + L.curtains)}) {
    // Curtains drawn to the sides, folds in two tones, gathered at the bottom.
    vec2 c = from + s * 0.09;
    float w = pane.z - pane.x;
    float open = 0.26 + 0.1 * hash(vec2(id, 29.0)) - 0.09 * smoothstep(pane.w, pane.y, c.y);
    float inside = min(c.x - pane.x, pane.z - c.x);
    float drape = cut(-w * open, -inside, px);
    vec3 cloth = tone > 0.6 ? vec3(0.8, 0.54, 0.5) : tone > 0.3 ? vec3(0.92, 0.8, 0.64) : vec3(0.6, 0.62, 0.72);
    // Folds finer than a pixel are their mean.
    float folds = mix(step(0.45, fract(inside / 0.13)), 0.55, smoothstep(0.02, 0.05, px));
    col = mix(col, light * cloth * mix(0.78, 1.08, folds), drape);
  }
  return col;
}

/** A shop's room in its light's colour: tubes on the ceiling, shelves of goods on the walls, a counter, the display. */
vec3 shopRoom(vec2 from, vec2 s, vec2 size, vec4 pane, vec3 light, float id, float px) {
  vec2 hit = roomHit(from, s, vec4(0.0, 0.0, size), ${f(L.depth[1])});
  vec2 at = from + s * hit.x;
  float far = px * (1.0 + hit.x);
  vec3 col = light * 0.95;
  float bar = step(0.5, hash(vec2(id, 6.0)));
  if (hit.y > 2.5) col = light * mix(0.44, 0.54, step(0.5, fract(at.x / 0.6 + floor(hit.x / 0.6) * 0.5)));
  else if (hit.y > 1.5) {
    // Rows of tubes going back.
    col = light * 0.84;
    float tube = span(abs(fract(at.x / 1.5) - 0.5) * 1.5, -1.0, 0.09, far) * step(0.12, fract(hit.x / 1.2));
    col = mix(col, mix(light, vec3(1.0), 0.55) * 1.1, tube);
  } else {
    // Shelves on the back wall and the sides: boards, and goods as blocks in darker and paler tones of the light.
    float along = hit.y > 0.5 ? hit.x : at.x;
    float wall = hit.y > 0.5 ? 0.74 : 1.0;
    float row = floor(at.y / 0.46);
    float good = floor(along / 0.21);
    float h = hash(vec2(good + id * 7.0, row));
    // Half of the places are bars and salons: plain walls with a dado and posters, lamps hung in a row.
    float shelved = cut(-2.3, -at.y, far) * cut(0.4, at.y, far) * (1.0 - bar);
    float poster = span(fract(along / 1.7), 0.22, 0.66, far / 1.7) * span(at.y, 1.25, 2.1, far) * bar;
    float block = span(fract(along / 0.21), 0.1, 0.9, far / 0.21) * cut(-0.36 * (0.5 + 0.5 * h), -fract(at.y / 0.46) * 0.46, far) * step(0.22, h);
    vec3 goods = h > 0.8 ? mix(light, vec3(1.0), 0.45) : h > 0.5 ? light * 0.66 : light * vec3(0.46, 0.42, 0.52);
    col = light * wall * (1.0 - 0.38 * bar * cut(-0.95, -at.y, far));
    vec2 sheet = vec2((fract(along / 1.7) - 0.44) * 1.7, at.y - 1.7);
    float print = hash(vec2(floor(along / 1.7), id + 53.0));
    vec3 paper = print > 0.5 ? light * 0.46 : mix(light, vec3(1.0), 0.4);
    vec3 motif = print > 0.5 ? mix(light, vec3(1.0), 0.3) : light * 0.55;
    // A poster: a sun over its horizon, or a menu's heading and lines of writing.
    float line = floor((sheet.y + 0.36) / 0.1);
    float menu = max(span(sheet.y, 0.14, 0.28, far) * cut(-0.24, -abs(sheet.x), far), span(fract((sheet.y + 0.36) / 0.1), 0.2, 0.62, far / 0.1) * step(sheet.y, 0.06) * span(sheet.x, -0.26, 0.26 - 0.24 * hash(vec2(line, id)), far));
    float sun = max(cut(-0.17, -length(sheet - vec2(0.0, -0.06)), far) * cut(-0.06, sheet.y, far), cut(0.14, -sheet.y, far));
    paper = mix(paper, motif, fract(print * 7.0) > 0.5 ? menu : sun);
    col = mix(col, paper, poster);
    col = mix(col, light * wall * 0.9, shelved);
    col = mix(col, goods * (0.7 + 0.4 * wall), block * shelved);
    col = mix(col, light * 0.42, span(fract(at.y / 0.46) * 0.46, 0.42, 0.46, far) * shelved);
  }
  float lz = 1.5;
  if (bar > 0.5 && lz < hit.x) {
    vec2 l = from + s * lz;
    float lp = px * (1.0 + lz);
    vec2 p = vec2((fract(l.x / 1.15) - 0.5) * 1.15, l.y - size.y + 1.35);
    col = mix(col, light * 0.4, span(p.x, -0.012, 0.012, lp) * cut(0.1, p.y, lp));
    col = mix(col, mix(light, vec3(1.0), 0.65) * 1.1, cut(-0.17, -length(p * vec2(1.0, 1.25)), lp));
  }
  // The counter across the room, somebody at it, and the goods set out behind the pane.
  float cz = 2.3;
  if (cz < hit.x) {
    vec2 c = from + s * cz;
    float cp = px * (1.0 + cz);
    if (hash(vec2(id, 3.0)) > 0.35) col = mix(col, light * vec3(0.17, 0.12, 0.2), standing(c - vec2(size.x * (0.2 + 0.6 * hash(vec2(id, 4.0))), 0.12), cp));
    float counter = span(c.x, size.x * 0.12, size.x * 0.75, cp) * cut(-1.02, -c.y, cp);
    col = mix(col, light * mix(0.3, 0.66, cut(0.94, c.y, cp)), counter);
  }
  float dz = 0.42;
  if (dz < hit.x) {
    vec2 d = from + s * dz;
    float dp = px * (1.0 + dz);
    float good = floor(d.x / 0.34);
    float h = hash(vec2(good, id + 41.0));
    float tall = 0.14 + 0.4 * h;
    float shape = span(fract(d.x / 0.34), 0.14, 0.86 - 0.3 * step(0.6, h) * cut(pane.y + tall * 0.6, d.y, dp), dp / 0.34);
    float display = shape * cut(-pane.y - tall, -d.y, dp) * step(mix(0.3, 0.8, bar), h);
    col = mix(col, light * mix(vec3(0.24, 0.18, 0.3), vec3(0.5, 0.46, 0.56), step(0.7, h)), display);
  }
  return col;
}

/**
 * The glass of \`facadeGlass\` with a room behind it. wall = the wall's lit colour here, along = the world direction the
 * wall's first coordinate grows in, v = towards the eye; glow stays that of the pane and goes out on the reveal.
 */
vec3 facadeRoom(vec4 glass, vec3 wall, vec2 q, vec2 meta, vec3 n, vec3 v, vec3 along, float dist, float night, inout float glow) {
  float show = 1.0 - smoothstep(${f(L.near)}, ${f(L.far)}, dist);
  if (show <= 0.0 || glass.a < 0.5) return glass.rgb;
  float storey; float bay; float style; float shop; float seed;
  facadeDecode(meta, storey, bay, style, shop, seed);
  float ground = storey * 1.25;
  if (style > 3.5 && style < 4.5) return glass.rgb;
  bool front = q.y < ground && shop > 0.5;
  float wide = front && fract(seed * 3.1) <= 0.5 ? bay * 2.0 : bay;
  float c = floor(q.x / wide);
  float row = q.y < ground ? 0.0 : floor((q.y - ground) / storey) + 1.0;
  // The dark gate into the courtyard and a pulled shutter have no room behind them.
  if (!front && row < 0.5 && style < 1.5 && abs(c - 1.0) < 0.5 && hash(vec2(seed, 3.0)) >= 0.35) return glass.rgb;
  float shutter = front ? step(0.8, hash(vec2(c, seed * 7.0))) * night : 0.0;
  if (shutter > 0.5) return glass.rgb;
  float high = row < 0.5 ? ground : storey;
  vec2 size = vec2(wide, high);
  vec2 at = q - vec2(c * wide, row < 0.5 ? 0.0 : ground + (row - 1.0) * storey);
  // The hole in the wall, as facadeWindow and the shop fronts cut it.
  vec4 pane = front ? vec4(0.05 * wide, 0.45, 0.95 * wide, ground - 0.85) : style < 1.5 ? vec4(0.3 * wide, 0.24 * high, 0.7 * wide, 0.8 * high) : style < 2.5 ? vec4(0.1 * wide, 0.25 * high, 0.9 * wide, 0.84 * high) : style < 3.5 ? vec4(0.28 * wide, 0.2 * high, 0.72 * wide, 0.86 * high) : style < 5.5 ? vec4(0.04 * wide, 0.56 * high, 0.96 * wide, 0.8 * high) : vec4(0.2 * wide, 0.3 * high, 0.8 * wide, 0.76 * high);
  float facing = max(dot(v, n), 0.05);
  vec2 s = vec2(-dot(v, along), -v.y) / facing;
  // A pixel on the wall in metres, wider at a slant.
  float px = max(dist * 0.0014 / mix(1.0, facing, 0.7), 0.0015);
  float deep = front ? ${f(L.reveal[1])} : ${f(L.reveal[0])};
  float r = hash(vec2(c, row) + seed * 137.0);
  float lit = front ? 0.5 + 0.5 * night : glow > 0.5 ? 1.0 : 0.0;
  vec3 light = r > 0.96 ? vec3(1.0, 0.45, 0.8) : r > 0.9 ? vec3(0.55, 0.85, 1.0) : vec3(1.0, 0.72, 0.42);
  if (front) {
    float h = hash(vec2(c, seed * 53.0));
    light = h > 0.82 ? vec3(0.35, 0.92, 1.0) : h > 0.66 ? vec3(1.0, 0.42, 0.78) : h > 0.5 ? vec3(0.75, 1.0, 0.6) : vec3(1.0, 0.8, 0.52);
  }
  vec2 in2 = at + s * deep;
  vec3 col;
  float open = min(min(in2.x - pane.x, pane.z - in2.x), min(in2.y - pane.y, pane.w - in2.y));
  float self = 0.0;
  if (open < 0.0) {
    // The reveal: the lintel's underside in shadow, one jamb darker than the other, the sill catching the light.
    float tx = s.x > 0.0 ? (pane.z - at.x) / max(s.x, 1e-4) : (pane.x - at.x) / min(s.x, -1e-4);
    float ty = s.y > 0.0 ? (pane.w - at.y) / max(s.y, 1e-4) : (pane.y - at.y) / min(s.y, -1e-4);
    float t = min(tx, ty);
    float tone = ty < tx ? (s.y > 0.0 ? 0.3 : 1.15) : (s.x > 0.0 ? 0.62 : 0.42);
    col = wall * tone + light * lit * night * (ty < tx && s.y > 0.0 ? 0.2 : 0.12) * smoothstep(0.0, deep, t);
  } else {
    float id = floor(seed * 256.0) + c * 17.0 + row * 61.0;
    float day = 1.0 - night;
    // The pane's frame: the border, the mullion and the transom, lit along their upper edges.
    float mid = front ? 0.5 * wide : (pane.x + pane.z) * 0.5;
    float bar = front ? pane.w - 0.55 : 0.66 * high;
    float frame = cut(-0.055, -open, px);
    if (style < 3.5 || front) frame = max(frame, span(in2.x, mid - 0.03, mid + 0.03, px));
    if (style < 1.5 || front) frame = max(frame, span(in2.y, bar - 0.03, bar + 0.03, px));
    vec3 mirror = paneSky(in2, reflect(-v, n), floor(seed * 256.0) + c, px, day);
    float sheen = pow(1.0 - facing, 3.0);
    vec3 room = front ? shopRoom(in2, s, size, pane, light, id, px) : homeRoom(in2, s, size, pane, light, id, px);
    // Unlit: the room as a dim blue shape behind the sky's reflection.
    vec3 dim = (dot(room, vec3(0.3, 0.5, 0.2)) * vec3(0.1, 0.105, 0.15) + room * 0.02) * (0.6 + 0.9 * day);
    vec3 unlit = mix(dim, mirror, 0.5 + 0.4 * sheen);
    // The lintel's shadow on the pane.
    unlit *= 1.0 - 0.45 * cut(pane.w - 0.16, in2.y, px);
    vec3 bright = room * (1.0 - 0.35 * sheen) + mirror * (0.12 + 0.4 * sheen);
    col = mix(unlit, bright, front ? lit * lit : lit);
    vec3 wood = mix(vec3(0.03, 0.035, 0.045), wall * 0.32, 0.6);
    col = mix(col, wood, frame);
    self = 1.0 - frame;
  }
  glow *= mix(1.0, self, show);
  return mix(glass.rgb, col, show);
}
#endif
`;

/** The material's own lines, between `facadeGlass` and the glass laid over the wall. */
export const ROOMS_MAIN_GLSL = /* glsl */ `#ifdef ROOMS
  // Rooms behind the panes (ADR-0143): the way uv.x grows, read off the picture, whichever end the wall starts at.
  vec3 wallward = cross(vec3(0.0, 1.0, 0.0), n);
  wallward *= sign(dot(wallward, dFdx(vWorldPos)) * dFdx(vUV.x) + dot(wallward, dFdy(vWorldPos)) * dFdy(vUV.x) + 1e-12);
  glass.rgb = facadeRoom(glass, color, vUV, vUV2, n, v, wallward, dist, night, facadeGlow);
#endif
`;
