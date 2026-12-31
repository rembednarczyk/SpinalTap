import re
def sub(p,prs):
    s=open(p).read()
    for a,b in prs:
        assert s.count(a)==1,(p,s.count(a),a)
        s=s.replace(a,b)
    open(p,'w').write(s)
N='src/npr/'
sub(N+'shop-fronts.ts',[
('''/** The short wall at the corner of the rings' shop (world m: x from and to, z from and to), its third pink one: warm, so the house has two. Too short to light the air (`neon-sources.ts`), so the shader alone knows it. */
const RINGS_CORNER = [350.9, 352.4, -79.6, -77.2] as const;
''','''/**
 * Walls whose pink fronts are warm by night, so a house of the model street has two pink ones at most (world m: x from and to, z from and
 * to): the rings' shop but for its two walls along the street, and the Siec's round the corner from its front.
 */
const WARM = [[350.9, 371, -79.45, -64.6], [358.85, 359.45, -84, -80.65], [337.75, 343.5, -71.55, -52.5]] as const;
/** Whether this place (world m) is on one of them: here, and in GLSL. */
export const onWarmWall = (x: number, z: number): boolean => WARM.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
const warmWall = WARM.map(([a, b, c, d]) => `vWorldPos.x > ${f(a)} && vWorldPos.x < ${f(b)} && vWorldPos.z > ${f(c)} && vWorldPos.z < ${f(d)}`).join(" || ");
'''),
('''  const [x0, x1, z0, z1] = RINGS_CORNER.map(f);
  const corner = `  if (vWorldPos.x > ${x0} && vWorldPos.x < ${x1} && vWorldPos.z > ${z0} && vWorldPos.z < ${z1}) h = 0.0;`;
  return `${both(neon, line)}\\n#ifdef WORN\\n${both(`${by(neon)}\\n${corner}`, by(line))}\\n#endif`;
''','''  const warm = `  if (h > ${f(DEEP)} && (${warmWall})) h = 0.0;`;
  return `${both(neon, line)}\\n#if defined(WORN) || defined(NEON)\\n${both(`${by(neon)}\\n${warm}`, by(line))}\\n#endif`;
'''),
('''on the clinic's own (`clinic`) as `CLINIC_LIGHT` has it; null with its shutter down. */
export const shopLight = (seed: number, c: number, clinic = false)''','''on the clinic's own (`clinic`) as `CLINIC_LIGHT` has it, on a `warm` wall (`onWarmWall`) never pink; null with its shutter down. */
export const shopLight = (seed: number, c: number, clinic = false, warm = false)'''),
('const h = !pink ? its : by % 2 === 0 &&','const h = !pink ? its : !warm && by % 2 === 0 &&'),
(''' * On the clinic's front of 2077 (ADR-0143 P3a-3) the second front,''',''' * On the clinic's front, of 2077 or among the neons (ADR-0143 P3a-3), the second front,'''),
])
sub('src/renderer/mapcity/neon-sources.ts',[
('import { shopLight, shopWide }','import { onWarmWall, shopLight, shopWide }'),
('const clinic = countsOn !== null && countsOn(f) && onClinicWall(','const clinic = countsOn !== null && onClinicWall('),
('''        const light = shopLight(seed, c, clinic);
        return light ? [{ f, w, from: Math.max(start, zero + c * wide), to: Math.min(zero + (c + 1) * wide, end), light }] : [];
''','''        const [from, to] = [Math.max(start, zero + c * wide), Math.min(zero + (c + 1) * wide, end)];
        const t = (from + to) / 2 / w.length;
        const light = shopLight(seed, c, clinic, onWarmWall(w.a.x + (w.b.x - w.a.x) * t, w.a.z + (w.b.z - w.a.z) * t));
        return light ? [{ f, w, from, to, light }] : [];
'''),
])
sub(N+'toon-shops.ts',[
('''  /** A room in pink light: what is left of its light on the back wall, and of the white in its palest things; the plum of a clinic's sheets, white crosses on them. */
  rose: { back: 0.8, pale: 0.35 },
  sheet: [0.24, 0.13, 0.32],
''','''  /** A room in pink light: what is left of its light on the back wall, on the clinic's, and of the white in its palest things. */
  rose: { back: 0.8, clinic: 0.95, pale: 0.35 },
  /** The clinic's sheet on the glass, one in the middle of an opening over `least` metres wide: its plum, a white cross on it; half its size, how high its middle is and how far behind the pane (m). */
  sheet: { color: [0.24, 0.13, 0.32], half: 0.36, high: 1.62, deep: 0.05, least: 0.95 },
'''),
('''    // The clinic: white cabinets over a counter's height of boxes, a cross between them.
''','''    // The clinic: white cabinets over a counter's height of boxes.
'''),
('''    vec2 c = vec2((fract(q.x / 2.9 + 0.3) - 0.5) * 2.9, q.y - 1.62);
    float sheet = cut(-0.42, -max(abs(c.x), abs(c.y)), px.x);
    float cross2 = max(cut(-0.28, -abs(c.x), px.x) * cut(-0.1, -abs(c.y), px.y), cut(-0.1, -abs(c.x), px.x) * cut(-0.28, -abs(c.y), px.y));
    goods.a *= 1.0 - sheet;
    board *= 1.0 - sheet;
    // White on plum, never red on white nor white on red.
    col = mix(col, mix(vec3(${L.sheet.map(f).join(", ")}), vec3(1.0, 0.96, 1.0), cross2), sheet);
''',''),
('''    else col *= mix(1.0, ${f(L.rose.back)}, rosy(light));''','''    else col *= mix(1.0, kind < 0.5 ? ${f(L.rose.clinic)} : ${f(L.rose.back)}, rosy(light));'''),
('''    col = mix(col, pale, cut(-0.16, -length(to - ray * dot(to, ray)), lp));''','''    // No lamp is brighter than its light.
    col = mix(col, pale * max(light.r, max(light.g, light.b)), cut(-0.16, -length(to - ray * dot(to, ray)), lp));'''),
('''      col = mix(col, h > 0.85 ? light * 0.8 : dusk(light, 0.42), shape * cut(-pane.y - tall, -d.y, dp) * step(few, h));
    }
  }
''','''      col = mix(col, h > 0.85 ? light * 0.8 : dusk(light, 0.42), shape * cut(-pane.y - tall, -d.y, dp) * step(few, h));
    }
  }
  if (kind < 0.5 && pane.y > 0.0 && pane.z - pane.x > ${f(L.sheet.least)}) {
    // Never cut by a pier: it hangs on the glass. White on plum, never red on white nor white on red; a door's glass has crosses of its own.
    vec2 c = abs(from + s * ${f(L.sheet.deep)} - vec2(0.5 * (pane.x + pane.z), ${f(L.sheet.high)}));
    float arm = ${f(L.sheet.half)} * 0.68;
    float white = max(cut(-arm, -c.x, px) * cut(-0.095, -c.y, px), cut(-0.095, -c.x, px) * cut(-arm, -c.y, px));
    col = mix(col, mix(vec3(${L.sheet.color.map(f).join(", ")}), vec3(1.0, 0.96, 1.0), white), cut(-${f(L.sheet.half)}, -max(c.x, c.y), px));
  }
'''),
])
sub(N+'toon-rooms.ts',[
('import { SHOPS_GLSL } from "./toon-shops";\n','import { SHOPS_GLSL } from "./toon-shops";\nimport { clinicWall } from "./worn-mark";\n'),
('''  /** A home's pane with its lamps out, by night: its colour, a share more or less from field to field, and one slanting glint over it: how strong and half how wide (m). */
  unlit: { glass: [0.15, 0.17, 0.21], uneven: 0.12, glint: [0.4, 0.09] },
''','''  /** A home's pane with its lamps out: its colour, a share more or less from field to field, and one slanting glint over it: how strong and half how wide (m); by night the street's light on its reveal. */
  unlit: { glass: [0.15, 0.17, 0.21], uneven: 0.12, glint: [0.4, 0.09], reveal: [0.055, 0.06, 0.08] },
'''),
('steel: { color: [0.26, 0.285, 0.335], lit: 0.5,','steel: { color: [0.36, 0.395, 0.465], lit: 0.36,'),
('''at: [[317.6, 338, -77, -71], [350, 369.5, -90, -76.5]] },
} as const;
''','''at: [[317.6, 338, -77, -71], [350, 369.5, -90, -76.5]] },
  /** The clinic's portal of 2077 (world m along x, `portal.ts`): an opening it leaves less than \\`least\\` metres of to see is wall. */
  portal: { from: 320.095, to: 322.705, least: 0.8 },
} as const;

/** The ground floor of the Stary Buks (world m: x from and to, z from and to), its windows lit by night in the bar's light; with the fronts of 2077 they are panes of its own (\\`STORY\\`). */
export const LAMPED = { color: [0.8, 0.518, 0.192], hex: "#cc8431", at: [325.7, 334.6, -95.95, -94.2] } as const;
'''.replace('\\`','`')),
('''  glass: `mix(dark, ${vec3(L.unlit.glass)}, night)`,
''','''  glass: vec3(L.unlit.glass),
'''),
('''const P = ROOM_LOOK.parted;
''','''const P = ROOM_LOOK.parted;

/** Whether a window of the lowest row is one of `LAMPED`'s; never with the fronts of 2077. */
export const LAMPED_GLSL = /* glsl */ `#ifndef WORN
  bool lamped = row < 0.5 && ${["x", "z"].map((k, i) => `vWorldPos.${k} > ${f(LAMPED.at[2 * i]!)} && vWorldPos.${k} < ${f(LAMPED.at[2 * i + 1]!)}`).join(" && ")};
#else
  const bool lamped = false;
#endif`;
'''),
('''  vec2 opening = shopOpening(x, wide);
  return x < opening.x''','''  vec2 opening = shopOpening(x, wide);
#ifdef WORN
  // Beside the clinic's portal no sliver of a window looks out from behind its column.
  if (${clinicWall("vWorldPos")}) {
    vec2 o = opening + vWorldPos.x - x;
    float left = max(min(o.y, ${f(L.portal.from)}) - o.x, 0.0) + max(o.y - max(o.x, ${f(L.portal.to)}), 0.0);
    if (left > 0.0 && left < ${f(L.portal.least)}) return true;
  }
#endif
  return x < opening.x'''),
('''  else light *= homeDim(c, row, seed, dist);
#endif
''','''  else light *= homeDim(c, row, seed, dist);
#endif
${LAMPED_GLSL}
  if (lamped) light = ${vec3(LAMPED.color)};
'''),
('smoothstep(-0.5 * deep, deep, min(tx, ty));\n','smoothstep(-0.5 * deep, deep, min(tx, ty));\n  if (!front && !closed) col += ${vec3(L.unlit.reveal)} * night * (1.0 - lit);\n'),
('px, dist) : homeRoom(in2, s, size, pane, light, id, px, dist);\n      seen','px, dist) : lamped ? shopRoom(in2, s, size, pane, light, id, 1.0, px, dist) : homeRoom(in2, s, size, pane, light, id, px, dist);\n      seen'),
('(1.0 - 0.3 * cut(pane.w - 0.16, in2.y, px)), night * (1.0 - lit));','(1.0 - 0.3 * cut(pane.w - 0.16, in2.y, px)), 1.0 - lit);'),
('seen = mix(seen, mix(bars, wall * 0.32, 0.6 * day), frame);','seen = mix(seen, mix(bars, wall * 0.32, (front ? 0.6 : 0.3) * day), frame);'),
])
sub(N+'toon-city.ts',[
('import { FAR_PANES, HOME_LIGHT, ROOMS }','import { FAR_PANES, HOME_LIGHT, LAMPED, LAMPED_GLSL, ROOMS }'),
('''  float passage = row''','''${LAMPED_GLSL}
  if (lamped) {
    lit = night;
    litCol = vec3(${LAMPED.color.join(", ")});
  }
  float passage = row'''),
('mix(col, mix(vec3(0.03, 0.035, 0.045), ${FAR_PANES.steel}, night), max(','mix(col, ${FAR_PANES.steel}, max('),
])
sub(N+'door-panes.ts',[
('''export const DOOR_PANES_GLSL = /* glsl */ `
#ifdef PANES
''','''export const DOOR_PANES_GLSL = /* glsl */ `
#if defined(PANES) || defined(${ROOMS})
'''),
('DOOR_PANES_MAIN_GLSL = /* glsl */ `#ifdef PANES','DOOR_PANES_MAIN_GLSL = /* glsl */ `#if defined(PANES) || defined(${ROOMS})'),
])
sub('src/renderer/mapcity/facade2077/story.ts',[
('import type { Hood } from "./parts";','import { LAMPED } from "../../../npr/toon-rooms";\nimport type { Hood } from "./parts";'),
('lamps: "#cc8431"','lamps: LAMPED.hex'),
])
sub('src/renderer/prop-views.ts',[('materials.cityLook.facades && isClinicDoor(view, at)','(materials.cityLook.facades || materials.cityLook.rooms) && isClinicDoor(view, at)')])
