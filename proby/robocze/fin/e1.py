import re
R='src/npr/'
def sub(p, pairs):
  s=open(p).read()
  for a,b in pairs:
    assert s.count(a)==1,(p,s.count(a),a[:80]); s=s.replace(a,b)
  open(p,'w').write(s)
# --- coat
sub(R+'wall-coat.ts',[
(''' * The coat of the walls with a front of 2077 (ADR-0143 P3a-3): an even plaster with single strokes of a brush on it, most of them
 * upright, in four flat tones. Many of them hang''',''' * The coat of the walls with a front of 2077 (ADR-0143 P3a-3): an even plaster with single strokes of a brush on it, two thirds of
 * them upright and the others across, in flat tones, some of them thin: the wall shows through. Many of them hang'''),
('''  /** The light of the tones in linear light: the darkest, the dark, the wall's own, the pale one. Each is under 1.25 times the one before it on the screen. */
  tone: [0.94, 1.2, 1.55, 1.98],''','''  /** The light of the tones in linear light: the darkest, the dark, the wall's own, the pale one; how much of its tone a thin stroke has, and which share of the strokes is laid thick. */
  tone: [0.84, 1.12, 1.55, 2.12],
  thin: 0.45,
  thick: 0.6,'''),
('dark: [0.13, 0.5, 0.85],','dark: [0.24, 0.42, 0.7],'),
('light: [0.2, 0.36, 0.3],','light: [0.3, 0.3, 0.3],'),
('''  /** The strokes: how many to a tile, how long and wide (m), how far they lean (radians). */
  stroke: { cols: 13, rows: 5, long: [0.28, 0.72], wide: [0.1, 0.27], lean: 0.16 },''','''  /** The strokes: how many to a tile, how long and wide (m), how far an upright one leans; the share laid across and at which angles (radians); and how deep the tongues of a foot are (m). */
  stroke: { cols: 13, rows: 5, long: [0.3, 0.9], wide: [0.08, 0.35], lean: 0.16, across: 0.32, slant: [0.36, 1.04], tongue: [0.015, 0.045] },'''),
('''/** How much of a stroke there is at q when \\`share\\` of them are. */
float coatStroke(vec2 q, float share) {
  float v = texture2D(${sampler}, q).a * ${f(RANGE.to - RANGE.from)} + ${f(RANGE.from)} + share;
  float s = clamp(${f(C.edge)} * fwidth(v), 0.002, 0.4);
  return smoothstep(-s, s, v) * step(0.001, share);
}
'''.replace('\\\\','\\'),'''/** How far inside the strokes q is, less their turn; and how soft their edges are from here. */
vec2 coatRead(vec2 q) {
  float v = texture2D(${sampler}, q).a * ${f(RANGE.to - RANGE.from)} + ${f(RANGE.from)};
  return vec2(v, clamp(${f(C.edge)} * fwidth(v), 0.002, 0.4));
}

/** How much of a stroke there is when \\`share\\` of them are. */
float coatStroke(vec2 read, float share) {
  return smoothstep(-read.y, read.y, read.x + share) * step(0.001, share);
}

/** The same with the later ones of them thin. */
float coatLaid(vec2 read, float share) {
  return mix(${f(C.thin)}, 1.0, coatStroke(read, share * ${f(C.thick)})) * coatStroke(read, share);
}
'''),
('''  float dark = coatStroke(at, share);
  float deep = coatStroke(at, ''','''  vec2 read = coatRead(at);
  float dark = coatLaid(read, share);
  float deep = coatStroke(read, '''),
('float pale = coatStroke(q / ${f(C.size * C.pale)} + 1.7 * house + 0.37, clamp(','float pale = coatLaid(coatRead(q / ${f(C.size * C.pale)} + 1.7 * house + 0.37), clamp('),
('''    // Most of them upright, one in eight laid across at a slant and shorter.
    const slant = h(17.7) > 0.88;
    const lean = slant ? (h(19.1) > 0.5 ? 1 : -1) * (0.5 + 0.4 * h(23.3)) : (h(19.1) - 0.5) * 2 * F.lean;
    const half = [wide / 2, (slant ? 0.6 : 1) * (long / 2)] as const;''','''    const slant = h(17.7) < F.across;
    const lean = slant ? (h(19.1) > 0.5 ? 1 : -1) * (F.slant[0] + (F.slant[1] - F.slant[0]) * h(23.3)) : (h(19.1) - 0.5) * 2 * F.lean;
    const half = [wide / 2, long / 2] as const;'''),
('      // Paint that ran: its foot is in tongues, its head nearly straight, its sides waver a little.','      // The brush lifted: its foot is in short tongues, its head nearly straight, its sides waver a little.'),
('(0.03 + 0.09 * h(43.7) ** 2) * tongue','(F.tongue[0] + F.tongue[1] * h(43.7) ** 2) * tongue'),
])
# --- marks
sub(R+'worn-mark.ts',[
(''' * than `short` none, for round a corner it met the next wall's. The electronics keep `clear` off them.
 */''',''' * than `short` none, for round a corner it met the next wall's. The electronics keep `clear` off them.
 * A house of the table's `bare` ones (state from `open` on) has three broad ones instead: `side` along its pipe or its corner, `high` on
 * its first pier between the two upper storeys, `low` on the second one a storey lower. On a house of one storey they are under the
 * cornice and over the ledge, and the one by the pipe goes on along the ledge (`run`). A band is what the sills, the frames, the ledge
 * and the cornice leave (`off`, m); one lower than `least` stays whole. `pipe` = how far in from a drainpipe's end of the wall they begin.
 */'''),
('export const WORN_SPOTS = { kept: 0.06, aged: 0.4, whole: 0.99, short: 4, foot: { u: 0.4,','export const WORN_SPOTS = { kept: 0.06, aged: 0.4, open: 0.7, whole: 0.99, short: 4, pipe: 0.2, side: { u: 0.22, y: 1.35, half: [0.34, 0.8] }, run: { u: 0.8, half: 0.8 }, high: 0.64, low: 0.6, off: { sill: 0.19, head: 0.2, ledge: 0.31, cornice: 0.07 }, least: 0.25, foot: { u: 0.4,'),
('rag: 0.17, clear: 0.4 }','rag: 0.2, clear: 0.4 }'),
])
# --- spots
s=open(R+'wall-spots.ts').read()
i=s.index('/** How far inside a place without plaster'); 
s=s[:i]+'''/** What the frames leave of a wall between two storeys, over the ledge at line 0 and under the cornice at the last: x its middle over the ground floor, y half of its height (m). */
vec2 wearBand(float line, float storey, float floors, float sill, float head) {
  float low = line < 0.5 ? ${f(S.off.ledge)} : (line - 1.0) * storey + head + ${f(S.off.head)};
  float high = line > floors - 0.5 ? floors * storey + ${f(EAVES - S.off.cornice)} : line * storey + sill - ${f(S.off.sill)};
  return 0.5 * vec2(high + low, high - low);
}

/** The broad ones of a bare house: q from the wall's start and over the ground floor (m), u0 = from its end by the pipe or the corner, in = how far in from there they begin. */
float wearBroad(vec2 q, float u0, float in0, float bay, float storey, float floors, float sill, float head) {
  float d = wearOval(vec2(u0 - in0 - ${f(S.side.u)}, q.y - ${f(S.side.y)}), vec2(${S.side.half.map(f).join(", ")}));
  vec2 foot = wearBand(0.0, storey, floors, sill, head);
  if (floors < 1.5 && foot.y > ${f(S.least / 2)}) d = max(d, wearOval(vec2(u0 - in0 - ${f(S.run.u)}, q.y - foot.x + 0.3 * foot.y), vec2(${f(S.run.half)}, 1.5 * foot.y)));
  float line = min(floors, 3.0) - (floors < 1.5 ? 0.0 : 1.0);
  vec2 high = wearBand(line, storey, floors, sill, head);
  vec2 low = wearBand(line - 1.0, storey, floors, sill, head);
  if (high.y > ${f(S.least / 2)}) d = max(d, wearOval(q - vec2(bay, high.x), vec2(${f(S.high)}, high.y)));
  if (low.y > ${f(S.least / 2)}) d = max(d, wearOval(q - vec2(2.0 * bay, low.x), vec2(${f(S.low)}, low.y)));
  return d;
}

/** How far inside a place without plaster q is (m): under 0 on the plaster. ragged = a noise about 0.5; ends = 0 no pipe, 1 at the wall's start, 2 at its end; seed = the house's bin, 0..255; x0 = the window's start in its bay, sill and head = its foot and its top over its floor (m). */
float wearSpots(vec2 q, float ragged, float state, float bays, float bay, float ground, float storey, float floors, float ends, float seed, float x0, float sill, float head) {
  float wall = bays * bay;
  float over = q.y - ground - ${f(S.off.ledge)};
  if (state < ${f(S.kept)} || wall < ${f(S.short)} || over < -0.1) return -9.0;
  bool last = ends > 1.5 || (ends < 0.5 && mod(seed, 2.0) > 0.5);
  float side = last ? -1.0 : 1.0;
  float in0 = ends < 0.5 ? 0.0 : ${f(S.pipe)};
  float u0 = (last ? wall : 0.0) + side * in0;
  float rag = ${f(S.rag)} * (ragged - 0.5);
  if (state > ${f(S.open)}) return min(wearBroad(vec2(q.x, q.y - ground), last ? wall - q.x : q.x, in0, bay, storey, floors, sill, head) + rag, over + 0.4 * rag);
  if (state < ${f(S.aged)}) return ends < 0.5 ? -9.0 : ${oval(S.small, `vec2(u0 + side * ${f(S.foot.u)}, ground + ${f(S.foot.y)})`)} + 0.6 * rag;
  float d = ${oval(S.foot.half, `vec2(u0 + side * ${f(S.foot.u)}, ground + ${f(S.foot.y)})`)};
  if (floors > 1.5) d = max(d, ${oval(S.top.half, `vec2(u0 + side * ${f(S.top.u)}, ground + floors * storey - ${f(S.top.y)})`)});
  // Under the inner end of a sill in the bay at the other side, on the uppermost storey.
  float at = last ? bay - x0 - ${f(S.sill.u)} : wall - bay + x0 + ${f(S.sill.u)};
  d = max(d, ${oval(S.sill.half, `vec2(at, ground + (max(floors, 1.0) - 1.0) * storey + sill - ${f(S.sill.y)})`)});
  return min(d + rag, over + 0.4 * rag);
}
`;
'''
s=s.replace('import { WORN_SPOTS }','import { EAVES, WORN_SPOTS }')
s=s.replace('''by the drainpipe or a corner
 * and under one end of a sill, each an ellipse with a ragged edge.''','''by the drainpipe or a corner
 * and under one end of a sill, each an ellipse with a ragged edge; none runs in under the ledge.''')
open(R+'wall-spots.ts','w').write(s)
# --- net
sub(R+'wall-net.ts',[
('  least: 0.9,\n','  least: 0.9,\n  /** From how many metres to a pixel its two edges go, and are gone: from 12 m off the face alone is left. */\n  fine: [0.019, 0.032],\n'),
('  mean: 1.0,\n','  mean: 1.0,\n  /** The belt over the shop fronts, by metres to a pixel of its middle, all of it at once: until when its ribs are whole and when they are gone, and the same of its frame, which is no thinner than so many pixels. */\n  belt: { sight: [0.044, 0.06], frame: [0.052, 0.075], least: 1.3 },\n'),
('/** A field at p: x what is seen','/** A field at p, so much of its ribs and of its frame seen, its edges gone from px0 metres to a pixel on: x what is seen'),
('vec2 netField(vec2 p, vec2 hs, float motif, vec2 way, vec2 lamp, vec2 px2, vec2 qx, vec2 qy) {','vec2 netSeen(vec2 p, vec2 hs, float motif, vec2 way, vec2 lamp, vec2 px2, vec2 qx, vec2 qy, float px0, float seen, float framed) {'),
('  float seen = smoothstep(${two(N.sight)}, 0.085 * motif / px);\n',''),
('''  float edge = max(${f(N.edge)}, ${f(N.least)} * px);
  float lit = 1.0 - netRaised(p + lamp * edge, hs, motif, way, px, dx, dy);
  float dim = 1.0 - netRaised(p - lamp * edge, hs, motif, way, px, dx, dy);
  tone = mix(tone, mix(mix(${f(N.face)}, ${f(N.dark)}, dim * (1.0 - lit)), ${f(N.bright)}, lit), here);
#endif
  return vec2(mix(mix(1.0, ${f(N.mean)}, inside), tone, seen), max(inside, over * seen));
}
''','''  float cut = 1.0 - smoothstep(${two(N.fine)}, px0);
  float face = ${f(N.face)};
  if (cut > 0.0) {
    float edge = max(${f(N.edge)}, ${f(N.least)} * px);
    float lit = 1.0 - netRaised(p + lamp * edge, hs, motif, way, px, dx, dy);
    float dim = 1.0 - netRaised(p - lamp * edge, hs, motif, way, px, dx, dy);
    face = mix(face, mix(mix(face, ${f(N.dark)}, dim * (1.0 - lit)), ${f(N.bright)}, lit), cut);
  }
  tone = mix(tone, face, here);
#endif
  // The frame outlives the ribs.
  float band = max(${f(F.frame)}, ${f(N.belt.least)} * px0);
  float rim = inside * (1.0 - smoothstep(-s, s, -max(out2.x, out2.y) - band));
  float plain = mix(mix(1.0, ${f(N.mean)}, inside), ${f(N.face)}, rim * framed);
  return vec2(mix(plain, tone, seen), max(inside, over * seen));
}

/** A field between the windows, by its own pixels. */
vec2 netField(vec2 p, vec2 hs, float motif, vec2 way, vec2 lamp, vec2 px2, vec2 qx, vec2 qy) {
  float px = max(px2.x, px2.y);
  return netSeen(p, hs, motif, way, lamp, px2, qx, qy, px, smoothstep(${two(N.sight)}, 0.085 * motif / px), 0.0);
}
'''),
('float from = i == 1 ? 0.13 : 0.05;\n    line = min(line, max(d, from - t));','float from = i == 1 ? 0.13 : 0.05;\n    // It comes out of the frame.\n    line = min(line, max(d, -0.02 - t));'),
('/** The belt over the shop fronts: p = metres from its middle, count = its motifs. */\nvec2 netBelt(vec2 p, float count, vec2 lamp, vec2 px, vec2 qx, vec2 qy) {\n  return netField(','/** The belt over the shop fronts: p = metres from its middle, count = its motifs, px0 = metres to a pixel there. */\nvec2 netBelt(vec2 p, float count, vec2 lamp, vec2 px, vec2 qx, vec2 qy, float px0) {\n  return netSeen('),
('vec2(0.25 * count, 0.25), lamp, px, qx, qy);\n}\n`;','vec2(0.25 * count, 0.25), lamp, px, qx, qy, px0, 1.0 - smoothstep(${two(N.belt.sight)}, px0), 1.0 - smoothstep(${two(N.belt.frame)}, px0));\n}\n`;'),
])
# --- wear
sub(R+'wall-wear.ts',[
('dim: "#5a2a30", pale: "#8a3c3c", joint: "#70606c", tile: [0.26, 0.075], gap: [0.003, 0.009],','dim: "#54372d", pale: "#805646", joint: "#8f8078", tile: [0.26, 0.075], gap: 0.006, thin: 0.4, far: [0.2, 0.32], gone: [0.3, 0.45], noon: [1, 1, 1],'),
('kept: { rise: 0.6, ','kept: { rise: 0.6, rim: 0.02, bright: 1.5, '),
('coat: 0.95, tone: 0.55','coat: 1.4, tone: 0.55'),
('sight: 0.19, foot: 2.3, board: 0.7,','sight: 0.19, foot: 2.3, board: 0.4,'),
('  belt: 1.4,\n','  belt: 1.4,\n  /** How deep in the wall\'s own colour the ground floor is, its blocks and the belt alike. */\n  low: 0.3,\n'),
('''/** Bricks in a running bond, their joints gone where they are too fine to draw. */
vec3 wearBricks(vec2 q, vec2 px) {
  vec2 p = q / vec2(${two(W.brick.tile)});
  p.x += 0.5 * mod(floor(p.y), 2.0);
  vec2 e = min(fract(p), 1.0 - fract(p)) * vec2(${two(W.brick.tile)});
  float seen = 1.0 - smoothstep(0.12, 0.35, max(px.y / ${f(W.brick.tile[1])}, px.x / ${f(W.brick.tile[0])}));
  float joint = (1.0 - smoothstep(${f(W.brick.gap[0])}, ${f(W.brick.gap[1])} + 0.5 * max(px.x, px.y), min(e.x, e.y))) * seen;
  vec3 c = mix(${screen(W.brick.dim)}, ${screen(W.brick.pale)}, mix(0.5, hash(floor(p) + 3.0), seen));
  return mix(c, ${screen(W.brick.joint)}, joint);
}
''','''/** Bricks of a tile in a running bond: x a joint, y the brick's own turn. A joint is no thinner than a pixel. */
vec2 wearBond(vec2 q, vec2 tile, float px) {
  vec2 p = q / tile;
  p.x += 0.5 * mod(floor(p.y), 2.0);
  vec2 e = min(fract(p), 1.0 - fract(p)) * tile;
  float wide = max(${f(W.brick.gap)}, ${f(W.brick.thin)} * px);
  return vec2(1.0 - smoothstep(wide - 0.5 * px, wide + 0.5 * px, min(e.x, e.y)), hash(floor(p) + 3.0));
}

/** The bare brick; where its joints are too fine to draw every second one is left, and then none. */
vec3 wearBricks(vec2 q, vec2 px) {
  vec2 tile = vec2(${two(W.brick.tile)});
  float many = max(px.y / tile.y, px.x / tile.x);
  float fine = max(px.x, px.y);
  vec2 far = mix(wearBond(q, 2.0 * tile, fine), vec2(0.0, 0.5), smoothstep(${two(W.brick.gone)}, 0.5 * many));
  vec2 b = mix(wearBond(q, tile, fine), far, smoothstep(${two(W.brick.far)}, many));
  return mix(mix(${screen(W.brick.dim)}, ${screen(W.brick.pale)}, b.y), ${screen(W.brick.joint)}, b.x);
}
'''),
('    vec2 belt = netBelt(at, floor(bay * 4.0 + 0.5), lamp, px, qx, qy);\n    wearWall = 1.0;\n    wearDeep = 0.45;','''    // How big a pixel is at its middle: it fades all at once.
    vec3 mid = vWorldPos - vec3(-n.z, 0.0, n.x) * at.x - vec3(0.0, at.y, 0.0);
    float px0 = px.y * length(cameraPosition - mid) / max(length(cameraPosition - vWorldPos), 0.01);
    vec2 belt = netBelt(at, floor(bay * 4.0 + 0.5), lamp, px, qx, qy, px0);
    wearWall = 1.0;
    wearDeep = ${f(W.low)};'''),
('    albedo = wearStucco(albedo);\n    wearDeep = 0.3;','    albedo = wearStucco(albedo);\n    wearDeep = ${f(W.low)};'),
('ends, seed0, x0, pane.y * storey) : -9.0;','ends, seed0, x0, pane.y * storey, pane.z * storey) : -9.0;'),
('ends, seed0, x0, pane.y * storey) : wearLoss','ends, seed0, x0, pane.y * storey, pane.z * storey) : wearLoss'),
('* bare * smoothstep(${two(W.kept.crack)}, inside);','* bare * smoothstep(${two(W.kept.crack)}, inside);\n    // The plaster\'s broken edge is pale.\n    float rim = max(${f(W.kept.rim)}, 0.9 * max(px.x, px.y));\n    k *= mix(1.0, ${f(W.kept.bright)}, bare * smoothstep(-1.3 * rim, -0.9 * rim, inside));'),
('  float soft = max(0.5 * fwidth(loss), few ? 0.001 : ','  // By the pixel, not by the loss: that leaps where the places begin, and drew a red line there.\n  float soft = few ? max(${f(0.6 * W.kept.rise)} * max(px.x, px.y), 0.001) : max(0.5 * fwidth(loss), '),
('  wearBrick = brick;\n  wearKiln','  wearBrick = brick;\n  brick *= mix(vec3(${two(W.brick.noon)}), vec3(1.0), night);\n  wearKiln'),
])
# plan
sub('src/renderer/mapcity/facade2077/state.ts',[
('import type { FacadeFrame } from "../facade-frame";\n','import type { FacadeFrame } from "../facade-frame";\nimport { designOf } from "./assigned";\n'),
('/** A kept street:','/** The state of a house with broad places of bare brick (`FacadeDesign.bare`). */\nexport const BARE_STATE = 0.75;\n\n/** A kept street:'),
('  return center === 0 ?','  if (center > 0 && designOf(f)?.bare) return BARE_STATE;\n  return center === 0 ?'),
])
sub('src/renderer/mapcity/facade2077/family.ts',[('  /** Dried herbs','  /** Its walls have broad places without plaster, to be read from the street (`npr/wall-spots.ts`). */\n  readonly bare?: true;\n  /** Dried herbs')])
s=open('src/renderer/mapcity/facade2077/assigned.ts').read()
for i in ('w67499276','w67499277','w67499278'):
  s=re.sub(r'(id: "%s", family: "\w+", layout: \d, accent: "#\w+",)'%i, r'\1 bare: true,', s)
assert s.count('bare: true')==3; open('src/renderer/mapcity/facade2077/assigned.ts','w').write(s)
