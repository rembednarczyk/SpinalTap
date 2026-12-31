import re
def sub(p, pairs):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==1,(p,s.count(a),a[:90]); s=s.replace(a,b)
    open(p,'w').write(s)
sub('src/npr/shop-fronts.ts',[
(''' * On the clinic's front, of 2077 or among the neons (ADR-0143 P3a-3), the second front, which the door of the game stands in, has the light of the
 * first one, by night and by day: the pane on the door's one side was yellow, on its other side and in the door pink, one room.
 */
export const CLINIC_LIGHT = { front: 1, as: 0 } as const;''',
''' * On the clinic's wall, of 2077 or among the neons (ADR-0143 P3a-3), every front has the light of this one, by night and by day: the
 * pane on the door's one side was yellow, on its other side and in the door pink, one room, and by day the far windows were brown.
 */
export const CLINIC_LIGHT = 0;'''),
(re.search(r"/\*\*\n \* Walls whose pink.*?\nconst warmWall = .*?\n", open('src/npr/shop-fronts.ts').read(), re.S).group(0),
'''/**
 * Houses of the model street with two pink windows at most by night: by the seed's bin and where they stand (world m: x from and to, z
 * from and to), only the fronts to the street (they face -z) up to the front `last` stay pink, the others are warm. A front is told by its
 * wall's direction and its number, never by a place on it: a line through a pane left it with two colours. The rings' shop, and the Siec,
 * whose door stands in its third front between two warm windows.
 */
const WARM = [
  { bin: 199, at: [350, 372, -88, -63], last: 9 },
  { bin: 215, at: [324, 345, -73, -47], last: 0 },
] as const;
const STREET = -0.9;
/** Whether the front `c` is one of those that are not pink, on a wall that faces `nz` along z, by any place on it: here, and in GLSL. */
export const warmFront = (seed: number, c: number, x: number, z: number, nz: number): boolean =>
  WARM.some(({ bin, at: [a, b, from, to], last }) => Math.floor(seed * 256) === bin && x > a && x < b && z > from && z < to && (nz > STREET || c > last));
const warmHere = WARM.map(({ bin, at: [a, b, from, to], last }) => `(abs(floor(seed * 256.0) - ${f(bin)}) < 0.5 && vWorldPos.x > ${f(a)} && vWorldPos.x < ${f(b)} && vWorldPos.z > ${f(from)} && vWorldPos.z < ${f(to)} && (vNormal.z > ${f(STREET)} || c > ${f(last + 0.5)}))`).join(" || ");
'''),
('''  // The clinic's: the same rolls once more, by the other front's number.''','''  // The clinic's: the same rolls once more, by the one front's number.'''),
(''' && abs(c - ${f(CLINIC_LIGHT.front)}) < 0.5) ${l''',''') ${l'''),
('f(CLINIC_LIGHT.as)','f(CLINIC_LIGHT)'),
('&& (${warmWall}))','&& (${warmHere}))'),
('as `CLINIC_LIGHT` has it, on a `warm` wall (`onWarmWall`) never pink','as `CLINIC_LIGHT` has it, a `warm` one (`warmFront`) never pink'),
('clinic && c === CLINIC_LIGHT.front ? CLINIC_LIGHT.as : c','clinic ? CLINIC_LIGHT : c'),
])
sub('src/renderer/mapcity/neon-sources.ts',[
('import { onWarmWall, shopLight, shopWide }','import { shopLight, shopWide, warmFront }'),
('onWarmWall(w.a.x + (w.b.x - w.a.x) * t, w.a.z + (w.b.z - w.a.z) * t)','warmFront(seed, c, w.a.x + (w.b.x - w.a.x) * t, w.a.z + (w.b.z - w.a.z) * t, w.nz)'),
])
sub('src/npr/toon-rooms.ts',[
("""  /** The steel of a home's frame and its bars, and what is left of it before a lit room; the two bars across at these shares of the pane's height, so a tenement's window has six fields. */
  steel: { color: [0.315, 0.345, 0.405], lit: 0.41, bars: [0.64, 0.32] },""",
"""  /** The steel of a home's frame and its bars, and what is left of it before a lit room; the two bars across at these shares of the pane's height, so a tenement's window has six fields; half as thick as so (m): the two upper ones and the lower one. */
  steel: { color: [0.381, 0.417, 0.49], lit: 0.34, bars: [0.64, 0.32], half: [0.036, 0.024] },"""),
("""  /** The clinic's portal of 2077 (world m along x, `portal.ts`): an opening it leaves""","""  /** The clinic's portal of 2077 (world m along x, `portal.ts`), and its door without one: an opening it leaves"""),
("""export const LAMPED = { color: [0.8, 0.518, 0.192], hex""","""export const LAMPED = { color: [0.8, 0.518, 0.192], most: 0.56, hex"""),
("they are panes of its own (`STORY`). */","they are panes of its own (`STORY`). Nothing in them is lighter than `most`: a white lamp stood out of so small a pane. */"),
("""), 0.03 / storey)`)""","""), ${f(L.steel.half[0])} / storey)`)"""),
("""/** Somebody seen against the room: head, neck""","""/** A room of the \\`LAMPED\\` light with its lamps and its palest things down to its own tone. */
vec3 lampLit(vec3 room, vec3 light) {
  float k = min(${f(LAMPED.most)} / max(dot(room, vec3(0.2126, 0.7152, 0.0722)), 1e-3), 1.0);
  return mix(light, room * k, k * k);
}

/** Somebody seen against the room: head, neck"""),
("""#ifdef WORN
    float least = ${f(L.portal.least)};
#else
    float least = 0.01;
#endif
""",""),
("< least) return true;","< ${f(L.portal.least)}) return true;"),
("""and beside its portal of 2077 no sliver""","""and beside it no sliver"""),
("""      frame = cut(-0.04, -open, px);""","""      float thick = front ? 0.03 : ${f(L.steel.half[0])};
      frame = cut(-0.04, -open, px);"""),
("mid - 0.03, mid + 0.03","mid - thick, mid + thick"),
("bar - 0.03, bar + 0.03","bar - thick, bar + thick"),
("low - 0.02, low + 0.02","low - ${f(L.steel.half[1])}, low + ${f(L.steel.half[1])}"),
("lamped ? shopRoom(in2, s, size, pane, light, id, 1.0, px, dist)","lamped ? lampLit(shopRoom(in2, s, size, pane, light, id, 1.0, px, dist), light)"),
])
sub('src/npr/toon-panes.ts',[
('import { ROOM_LOOK } from "./toon-rooms";','import { LAMPED, ROOM_LOOK } from "./toon-rooms";'),
("""px, dist, night) * stain;
""","""px, dist, night) * stain;
      if (distance(light, vec3(${LAMPED.color.map(f).join(", ")})) < 0.01) room = lampLit(room, light);
"""),
])
sub('src/npr/toon-city.ts',[
("""  transom = ${FAR_PANES.bars};""","""  mullion = (1.0 - step(${FAR_PANES.half}, mx)) * step(style, 3.5);
  transom = ${FAR_PANES.bars};"""),
])
sub('src/npr/toon-rooms.ts',[("""  steel: `${vec3(L.steel.color)}""","""  half: f(L.steel.half[0]),
  steel: `${vec3(L.steel.color)}""")])
sub('src/npr/toon-shops.ts',[
("""  /** The clinic's sheet on the glass, one in the middle of an opening over `least` metres wide: its plum, a white cross on it; half its size, how high its middle is and how far behind the pane (m). */
  sheet: { color: [0.24, 0.13, 0.32], half: 0.3, high: 1.62, deep: 0.05, least: 0.95 },""",
"""  /**
   * The clinic's sheet on the glass, in every other opening or fewer (over \\`share\\` by a roll with this salt: on the model street its first and its last window), of those over
   * \\`least\\` metres wide: its plum, a white cross on it; half its size, how far off the opening's middle bar, how high its middle is and how far behind the pane (m).
   */
  sheet: { color: [0.24, 0.13, 0.32], half: 0.24, off: 0.3, high: 1.62, deep: 0.01, least: 0.95, share: 0.5, salt: 61 },""".replace('\\`','`')),
("pane.z - pane.x > ${f(L.sheet.least)}) {","pane.z - pane.x > ${f(L.sheet.least)} && hash(vec2(id + floor(pane.x), ${f(L.sheet.salt)})) > ${f(L.sheet.share)}) {"),
("// Never cut by a pier: it hangs on the glass.","// Cut by no pier and no bar: it hangs on the glass of one half."),
("vec2(0.5 * (pane.x + pane.z), ","vec2(0.5 * (pane.x + pane.z) + ${f(L.sheet.off)}, "),
])
