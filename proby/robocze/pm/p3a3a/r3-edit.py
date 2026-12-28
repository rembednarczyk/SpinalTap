import re
W='/home/user/SpinalTap/.claude/worktrees/malunek/packages/engine/src/'
p=W+'npr/wall-wear.ts'; s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:80]); s=s.replace(a,b)
r('import { WALL_PAINT } from "./wall-paint";','import { PAINT_SAMPLER, WALL_PAINT } from "./wall-paint";')
r('''lighter it is than they leave it; a red house, whose brick is near its plaster, loses more of it by `red`.''','''lighter it is than they leave it, how much of its hue is its own; a red house, whose brick is near its plaster, loses more of it by `red`.''')
r('lit: 0.1, night: 1.5, air: 0.9','lit: 0.1, night: 1.24, hue: 0.85, air: 0.9')
a=s.index('  /** The coat of the plaster,'); b=s.index('  /** The damp: how much')
s=s[:a]+'''  /** The coat of the plaster, laid on with a trowel: metres of a tile of the strokes (0.4 m wide, 1 m long) and how soft they are read, the weights of the strokes, of the two noises and of the runs in it, from, whole, its dark and its light, and how much of it there is by day and on a trim. */
  coat: { size: 3.4, soft: 1, weight: [0.5, 0.25, 0.15, 0.1], from: 0.26, to: 0.72, dark: 0.68, light: 1.36, day: 0.45, trim: 0.5 },
  /** The ochre of the deepest houses (blue over red in their paint, from and from which on not), which the neons turn to a dark red: a calm wall, with so much of the net and of the coat, so much less of its brick bare, and that brick so dark. */
  calm: { from: [0.5, 0.55], net: 0.25, coat: 0.65, less: 0.045, brick: 0.75 },
'''+s[b:]
r('and from the ends of the sills: past the jamb, half its width, its length (m). */','and from the ends of the sills: past the jamb, how far its edge wanders, the width it fades over, its length (m). */')
r('sill: 0.55, sillOff: 0.09, sillWide: 0.075, sillLong: [0.5, 1]','sill: 0.42, sillOff: 0.12, sillWander: 0.3, sillWide: 0.22, sillLong: [0.6, 1.2]')
a=s.index('  /** The net: metres of its tile'); b=s.index('  /** The stucco: how much of a grey')
s=s[:a]+'''  /**
   * The net: metres of its tile, from which height, on how many houses it is not, its rib and its field, the light on its edges,
   * and by night the power of all of it: the light of the neons and the dusk flatten a drawing to half. On the open wall it is
   * a worn ghost of itself: it shows in patches (their two noises, how far a stroke of the coat wipes their edge, from, whole),
   * soft by so many mipmaps, and ends before a window's frame (m from the glass; `hood` higher over the first storey's).
   */
  net: { size: 2.3, up: [4.4, 4.8], none: 0.2, rib: 1.13, field: 0.94, relief: 0.6, reach: 0.008, soft: 2.6, patch: [0.55, 0.45], wipe: 0.5, shown: [0.5, 0.6], keep: [0.2, 0.42], hood: 0.4, night: 1.9, seen: [1.2, 3], wide: 0.098 },
  /** The blocks of the ground floor and of the corners over it: a course and a block (m), the joint's half width and how far it wanders, its shade, the light of a block's upper edge and the shade of its lower one, how far apart the blocks' own tones are, how big a corner is knocked off (m), the tone of all, from how far they show, and to which height a jamb has them (m); how much of them is left where the shops' boards hang; and the corner's long and short stones (m). */
  block: { high: 0.42, long: 0.84, joint: 0.0125, wander: 0.014, dark: 0.55, edge: 0.035, light: 1.18, shade: 0.86, own: 0.2, chip: [0.03, 0.085], tone: 0.98, seen: [2, 5], sight: 0.19, foot: 2.3, board: 0.7, quoin: [0.34, 0.54] },
'''+s[b:]
r('''uniform sampler2D ${WEAR_SAMPLER};
''','''uniform sampler2D ${WEAR_SAMPLER};
#ifndef PAINTED
uniform sampler2D ${PAINT_SAMPLER};
#endif
''')
r('''vec3 wearBrick = vec3(1.0);
''','''vec3 wearBrick = vec3(1.0);
/** How dark that brick is on a calm house. */
float wearKiln = 1.0;
''')
r('''/** How much of the wall has lost''','''/** The hue of the bare brick, as bright as 1. */
vec3 wearHue() {
  return mix(vec3(1.0), wearBrick / max(dot(wearBrick, ${EYE}), 0.001), ${f(W.brick.hue)});
}

/** How much of the wall has lost''')
r('''float wearLoss(vec2 q, float house) {''','''float wearLoss(vec2 q, float house, float more) {''')
r('''q.y)) - ${f(W.brick.less)};
}''','''q.y)) - ${f(W.brick.less)} + more;
}''')
r('''  vec3 own = wearBrick / max(dot(wearBrick, ${EYE}), 0.001);
  vec3 seen = mix(own,''','''  vec3 seen = mix(wearHue(),''')
r('''${f(W.brick.night)} * seen''','''${f(W.brick.night)} * wearKiln * seen''')
a=s.index('/** A block across its joint'); b=s.index('/** The tones of a wall by day')
s=s[:a]+'''/** A block: at.y metres over the nearest level joint, at.x from the nearest upright one, id = which block, rough = a noise, seen = how much of its drawing is left from here. A thin joint that wanders, corners knocked off, the light on the upper edge, the shade on the lower one, and a tone of its own. */
float wearBlock(vec2 at, vec2 id, float rough, float px, float seen) {
  float wander = (rough - 0.5) * ${f(2 * W.block.wander)};
  float joint = 1.0 - smoothstep(${f(W.block.joint)}, ${f(W.block.joint)} + px, min(abs(at.y + wander), at.x + wander));
  joint = max(joint, 0.6 * smoothstep(0.5, 0.62, rough) * (1.0 - smoothstep(${two(W.block.chip)}, length(at) + wander)));
  float edge = at.y < 0.0 && at.y > -${f(W.block.edge)} ? ${f(W.block.light)} : at.y > 0.0 && at.y < ${f(W.block.edge)} ? ${f(W.block.shade)} : 1.0;
  return mix(1.0, mix(edge * (1.0 + ${f(W.block.own)} * (hash(id + 11.0) - 0.5)), 1.0 - ${f(W.block.dark)}, joint), seen);
}

'''+s[b:]
a=s.index('#ifdef ${WORN_LITE}\n/** 1 on a window over'); b=s.index('/** The wear of a wall or a trim')
s=s[:a]+s[b:]
a=s.index('  float coat = mix('); b=s.index('  // The damp at the foot')
s=s[:a]+'''  float stroke = texture2D(${PAINT_SAMPLER}, q / ${f(W.coat.size)} + house, ${f(W.coat.soft)}).g;
  float calm = 1.0 - smoothstep(${two(W.calm.from)}, hue.b / max(hue.r, 0.001));
  float coat = mix(${f(W.coat.dark)}, ${f(W.coat.light)}, smoothstep(${f(W.coat.from)}, ${f(W.coat.to)}, ${f(W.coat.weight[0])} * stroke + ${f(W.coat.weight[1])} * s1.g + ${f(W.coat.weight[2])} * s2.r + ${f(W.coat.weight[3])} * runs));
  coat = mix(1.0, coat, mix(${f(W.coat.day)}, 1.0, night) * mix(1.0, ${f(W.calm.coat)}, calm));
'''+s[b:]
r('''    // The plinth band: stones of the house, no stucco; metal down there is only damp.''','''    // The plinth band: stones of the house, no stucco; the board under a shop window is smooth. No streaks on either.''')
r('smoothstep(${two(W.block.seen)}, ${f(8 * W.block.joint)} / px.y)','smoothstep(${two(W.block.seen)}, ${f(W.block.sight)} / px.y)')
r('''    k *= mix(1.0, wearBlock(jy, jx, max(px.x, px.y)), lined);''','''    k *= wearBlock(vec2(jx, jy), floor(vec2(band ? q.x / ${f(W.block.long)} + 0.5 * mod(floor(q.y / ${f(W.block.high)}), 2.0) : 0.0, q.y / ${f(W.block.high)})), s2.g, max(px.x, px.y), lined);''')
r('mix(vec3(1.0), streaked, ${f(W.streak.trim)});','mix(vec3(1.0), streaked, band ? 0.0 : ${f(W.streak.trim)});')
a=s.index('  float ground = storey * 1.25;\n  // On a phone'); b=s.index('  float blocks = storey')
s=s[:a]+'''  float ground = storey * 1.25;
  // Over the ground floor: how far from the glass of its window (m), and the same with the hoods of the first storey.
  float open = 9.0;
  float hooded = 9.0;
  vec2 cell = vec2(q.x / max(bay, 0.05), (q.y - ground) / max(storey, 0.05));
  vec4 pane = style < 1.5 ? vec4(0.2, 0.24, 0.8, 1.0) : style < 2.5 ? vec4(0.4, 0.25, 0.84, 1.0) : vec4(0.22, 0.2, 0.86, 1.0);
  bool windows = style < 3.5 && q.y > ground && bay > 0.05;
  if (windows) {
    float high = fract(cell.y);
    float past = (abs(fract(cell.x) - 0.5) - pane.x) * bay;
    open = max(past, max(pane.y - high, high - pane.z) * storey);
    hooded = max(past, max((pane.y - high) * storey, (high - pane.z) * storey - (cell.y < 1.0 ? ${f(W.net.hood)} : 0.0)));
  }
  // Neither the brick nor the net runs over a frame: on a phone it is only painted.
#ifdef ${WORN_LITE}
  float free = step(${f(W.stucco.keep)}, open);
#else
  float free = smoothstep(0.03, 0.05, open);
#endif
  float red = ${f(W.brick.red)} * smoothstep(${two(W.brick.redFrom)}, hue.r / max(hue.g, 0.001)) * (1.0 - smoothstep(0.8, 0.88, hue.b / max(hue.r, 0.001))) - ${f(W.calm.less)} * calm;
  float loss = ${f(W.brick.weight[0])} * s1.r + ${f(W.brick.weight[1])} * s2.g + ${f(W.brick.foot)} * (1.0 - smoothstep(0.0, ${f(W.brick.footTo)}, q.y)) - ${f(W.brick.less)} + red;
'''+s[b:]
a=s.index('  // The net over the ground floor, its ribs'); b=s.index('  // The damp down the drainpipe')
s=s[:a]+'''  // The mark of the wall: how many bays long it is, and at which end its drainpipe runs.
  float bays = floor((more - 1.0) / 3.0);
  float ends = more - 1.0 - 3.0 * bays;
  float fromEnd = min(q.x, bays > 0.5 ? bays * bay - q.x : 99.0);

  // The stones of the house's corners, long and short by turns.
  float course = floor(q.y / ${f(W.block.high)});
  float jy = (fract(q.y / ${f(W.block.high)} + 0.5) - 0.5) * ${f(W.block.high)};
  float stone = min(mix(${two(W.block.quoin)}, mod(course, 2.0)), max(0.3 * bay - 0.2, 0.0));
  float quoin = windows && calm < 0.5 ? 1.0 - smoothstep(0.0, max(px.x, 0.01), fromEnd - stone) : 0.0;
  float drawn = smoothstep(${two(W.block.seen)}, ${f(W.block.sight)} / max(px.x, px.y));

  // What is left of the net over the ground floor, its ribs lit from above.
  float up = max(${f(W.net.up[0])}, ground);
  float shown = ${f(W.net.patch[0])} * s1.g + ${f(W.net.patch[1])} * s2.r + ${f(W.net.wipe)} * (stroke - 0.5);
  float has = step(${f(W.net.none)}, fract(seed * 41.3)) * smoothstep(up, up + ${f(W.net.up[1] - W.net.up[0])}, q.y) * smoothstep(${two(W.net.shown)}, shown);
  has *= smoothstep(${two(W.net.keep)}, hooded) * smoothstep(0.05, 0.25, fromEnd - stone) * free * mix(1.0, ${f(W.calm.net)}, calm);
  float fine = smoothstep(${two(W.net.seen)}, ${f(W.net.wide)} / max(px.x, px.y));
  vec2 nq = q / ${f(W.net.size)};
  float rib = smoothstep(0.06, 0.4, ${tex("nq", W.net.soft)}.a);
  float net = mix(1.0, mix(${f(W.net.field)}, ${f(W.net.rib)}, rib), has * fine);
#ifndef ${WORN_LITE}
  net *= 1.0 + ${f(W.net.relief)} * has * fine * (${tex(`nq - ${f(W.net.reach)} * vec2(0.5, 0.86)`, W.net.soft)}.a - ${tex(`nq + ${f(W.net.reach)} * vec2(0.5, 0.86)`, W.net.soft)}.a);
#endif
  k *= net;

  // The blocks of the ground floor.
  if (blocks > 0.5) {
    vec2 b = vec2(q.x / ${f(W.block.long)} + 0.5 * mod(course, 2.0), course);
    // A shop's board is glass on some fronts: a joint would run through its letters.
    if (shop > 0.5) drawn *= mix(${f(W.block.board)}, 1.0, smoothstep(${f(WALL_PAINT.board.half)}, ${f(WALL_PAINT.board.half + WALL_PAINT.board.edge)}, abs(q.y - ground + ${f(WALL_PAINT.board.under)})));
    k *= ${f(W.block.tone)} * wearBlock(vec2((0.5 - abs(fract(b.x) - 0.5)) * ${f(W.block.long)}, jy), floor(b), s2.g, max(px.x, px.y), drawn);
    albedo = wearStucco(albedo);
  } else if (quoin > 0.0) {
    k *= mix(1.0, wearBlock(vec2(max(stone - fromEnd, 0.0), jy), vec2(floor(q.x / bay + 0.5), course), s2.g, max(px.x, px.y), drawn), quoin);
    albedo = mix(albedo, wearStucco(albedo), quoin);
  }

'''+s[b:]
r('float pipe = more < 1.5 ? -99.0 : more < 2.5 ? ${f(W.damp.pipeOff)} : (more - 2.0) * bay - ${f(W.damp.pipeOff)};','float pipe = ends < 0.5 ? -99.0 : ends < 1.5 ? ${f(W.damp.pipeOff)} : bays * bay - ${f(W.damp.pipeOff)};')
a=s.index('  if (style < 3.5 && q.y > ground && bay > 0.05) {\n    vec2 pane'); b=s.index('  k *= 1.0 - damp * vec3(${two(W.damp.tint)});\n\n  // The cracks')
s=s[:a]+'''  if (windows) {
    float under = (pane.y - fract(cell.y)) * storey;
    float side = fract(cell.x) - 0.5;
    float past = (abs(side) - pane.x) * bay - ${f(W.damp.sillOff)} + (0.6 * s2.g + 0.4 * runs - 0.5) * ${f(2 * W.damp.sillWander)};
    float run = mix(${two(W.damp.sillLong)}, hash(floor(cell) + vec2(step(0.0, side) * 7.0, house)));
    damp = max(damp, ${f(W.damp.sill)} * smoothstep(0.0, 0.1, under) * (1.0 - smoothstep(0.2 * run, run, under + 0.5 * (s2.r - 0.5))) * (1.0 - smoothstep(0.03, ${f(W.damp.sillWide)}, abs(past))));
  }
'''+s[b:]
r('wearLoss(q + vec2(-0.4, 1.0) * ${f(W.lip.high)}, house)','wearLoss(q + vec2(-0.4, 1.0) * ${f(W.lip.high)}, house, red)')
r('''  wearBrick = brick;
''','''  wearBrick = brick;
  wearKiln = mix(1.0, ${f(W.calm.brick)}, calm);
''')
r('color = mix(color, wearBrick / max(dot(wearBrick, ${EYE}), 0.001) * dot(color, ${EYE}),','color = mix(color, wearHue() * dot(color, ${EYE}),')
r('const tex = (at: string): string => `texture2D(${WEAR_SAMPLER}, ${at})`;','const tex = (at: string, soft = 0): string => `texture2D(${WEAR_SAMPLER}, ${at}${soft ? `, ${f(soft)}` : ""})`;')
open(p,'w').write(s)

p=W+'npr/worn-mark.ts'; s=open(p).read()
s='''/**
 * Over the style in uv2.y, above the monuments' 32: a worn wall. More of it tells on a wall how many bays long it is and where
 * its drainpipe runs down: 1 + 3 for a bay (none past `WORN_BAYS`), + 1 for a pipe at the wall's start, + 2 at its end; on a
 * trim 2 is a stucco darker than its plaster (`FacadeDesign.overlit`), 3 the plinth band, 4 the metal under the shop windows.
 */
export const WORN_MARK = 64;
/** The longest wall whose length the mark tells. */
export const WORN_BAYS = 20;
'''+s[s.index('/** What is over the marks'):]
open(p,'w').write(s)

p=W+'renderer/mapcity/facade2077/worn.ts'; s=open(p).read()
r('import { WORN_MARK }','import { WORN_BAYS, WORN_MARK }')
a=s.index('  /** The part of the mark'); b=s.index('  for (let i = from; i < sink')
s=s[:a]+'''  /** The mark of the wall a vertex lies on: its length and its pipe. */
  const wallMark = (i: number): number => {
    const [x, z] = [sink.positions[3 * i]!, sink.positions[3 * i + 2]!];
    const [nx, nz] = [sink.normals[3 * i]!, sink.normals[3 * i + 2]!];
    const lies = (w: Wall): boolean => w.nx * nx + w.nz * nz > 0.999 && Math.abs((x - w.a.x) * w.nx + (z - w.a.z) * w.nz) < NEAR.plane;
    const w = f.walls.find((v) => lies(v) && within(v, x, z));
    const bays = w && Number.isFinite(w.length / w.bay) ? Math.round(w.length / w.bay) : 0;
    if (!w || bays > WORN_BAYS) return 1;
    const pipe = pipes.find((p) => p.wall === w);
    return 1 + 3 * bays + (!pipe ? 0 : pipe.u < w.length / 2 ? 1 : 2);
  };
'''+s[b:]
r('wall ? pipeOn(i) : 1','wall ? wallMark(i) : 1')
r('import { type FacadeFrame, metaStorey }','import { type FacadeFrame, type Wall, metaStorey }')
r('''/**
 * Marks the vertices''','''/** Whether a point over a wall's line is between its ends. */
const within = (w: Wall, x: number, z: number): boolean => {
  const u = ((x - w.a.x) * (w.b.x - w.a.x) + (z - w.a.z) * (w.b.z - w.a.z)) / w.length;
  return u > -NEAR.plane && u < w.length + NEAR.plane;
};

/**
 * Marks the vertices''')
r('''On a wall the mark says where its drainpipe
 * runs down,''','''On a wall the mark says how long it is and where its
 * drainpipe runs down,''')
open(p,'w').write(s)

p=W+'npr/toon-material.ts'; s=open(p).read()
r('const paint = this.cityLook.paint && city ?','const paint = city && (this.cityLook.paint || (this.cityLook.facades && p.city === "facade")) ?')
open(p,'w').write(s)

p=W+'npr/toon-city.ts'; s=open(p).read()
r('''  k -= 0.09 * step(0.6, vnoise(vec2(q.x * 0.7 + seed * 40.0, q.y * 0.07)));
''','''#ifdef WORN
  // A worn wall has its own streaks, blocks and sills (\\`wall-wear.ts\\`).
  if (meta.y > ${WORN_MARK - 0.5} && meta.y < ${WORN_TOP}.0) return albedo * k;
#endif
  k -= 0.09 * step(0.6, vnoise(vec2(q.x * 0.7 + seed * 40.0, q.y * 0.07)));
''')
open(p,'w').write(s)
