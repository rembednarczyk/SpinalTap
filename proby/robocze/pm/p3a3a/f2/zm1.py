import re
def sub(p, prs):
  s=open(p).read()
  for a,b in prs:
    assert s.count(a)==1,(p,s.count(a),a[:90]); s=s.replace(a,b)
  open(p,'w').write(s)
W='src/npr/wall-wear.ts'
sub(W,[
 ('noon: [1.01, 0.89, 0.8], warm: [1.2, 0.93, 0.9]','noon: [1, 0.97, 0.9], noonHue: 0.92, warm: [1.08, 0.97, 0.98]'),
 ("By day all of it is turned by `noon`, and by night on a warm house by `warm`, or it was olive.","By day all of it is turned by `noon` and keeps so much of that hue in the picture (`noonHue`), or the violet light of a house's shade made it crimson; by night on a warm house it is turned by `warm`, or it was olive."),
 ('calm: { from: [0.5, 0.55], coat: 1.2,','calm: { from: [0.5, 0.55], coat: [1.2, 0.95],'),
 ('a calm wall, with so much of the coat, and by night','a calm wall, with so much of the coat in its light strokes and in its dark ones, and by night'),
 ('day: { plaster: 0.8, stucco: 1, overlit: 3, shade: { plaster: 1, stucco: 1.9, brick: 0.92, warm: 0.76 } }','day: { plaster: 0.8, stucco: 1, overlit: 3, brick: 0.8, shade: { plaster: 1, stucco: 1.9, brick: 0.82, warm: 0.72 } }'),
 ('back over it. In the shade','back over it; the brick a tone down too. In the shade'),
 ('a brick so much of the plaster at the least, `warm` of a warm one.','a brick so much of the plaster at the least, `warm` of a warm one, its joints lighter by as much as the brick is.'),
 ('/** How dark that brick is on a warm house and on a calm one. */','/** How much of what is bare is brick, not steel. */\nfloat wearClay = 0.0;\n/** How dark that brick is on a warm house and on a calm one. */'),
 ('mix(${f(WALL_COAT.day)}, 1.0, night) * mix(1.0, ${f(W.calm.coat)}, calm))','mix(${f(WALL_COAT.day)}, 1.0, night) * mix(1.0, laid.x > ${f(WALL_COAT.tone[2])} ? ${f(W.calm.coat[0])} : ${f(W.calm.coat[1])}, calm))'),
 ('  if (few) loss = edge +','''  // It ends off a field and off a frame with the same broken edge, not in a haze.
#ifdef ${WORN_LITE}
  if (few) inside = min(inside, min(off2 - ${f(W.kept.off)}, open - ${f(W.stucco.keep)}));
#else
  if (few) inside = min(inside, min(off2 - ${f(W.kept.off)}, open - 0.04));
#endif
  if (few) loss = edge +'''),
 ("line: 0.45, ink: 0.5, damp: 0.45 }","line: 0.45, ink: 0.5, damp: 0.45, off: 0.12 }"),
 ("and how much of the damp is left at state 0. */","how much of the damp is left at state 0, and how far a place keeps off a field of the net (m). */"),
 ('  float crack = ${tex(`q /','  float whole = few ? (1.0 - blocks) * (tracks ? 0.0 : 1.0) : bare;\n  float crack = ${tex(`q /'),
 ('${f(W.kept.bright)}, bare * smoothstep','${f(W.kept.bright)}, whole * smoothstep'),
 ('float off = bare * smoothstep','float off = whole * smoothstep'),
 ('  wearBare = off;\n','  wearBare = off;\n  wearClay = off;\n'),
 ('* plaster / max(dot(brick, ${EYE}), 0.001)), 1.0, night), 1.0), off);','* plaster / ${f(BRICK_LIGHT)}), 1.0, night), mix(${f(W.day.brick ** (1 / FILM.gamma))}, 1.0, night)), off);'),
 ('const EYE = `','/** How light the bare brick is on the screen, without its joints: by them too its shade by day was one flat red. */\nconst BRICK_LIGHT = [W.brick.dim, W.brick.pale].reduce((s, hex) => s + SEEN.reduce((t, k, i) => t + (k * parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16)) / 255, 0) / 2, 0);\nconst EYE = `'),
 ('/** After the mist: the brick\'s own hue through it. */','/** After the mist: the brick\'s own hue through it, and by day out of the light of the house\'s shade. */'),
 ('''#if defined(${WORN}) && defined(FACADE)
  color = mix(color, wearGlow.rgb''','''#if defined(${WORN}) && defined(FACADE)
  color = mix(color, wearHue() * dot(color, ${EYE}), ${f(W.brick.noonHue)} * wearClay * (1.0 - clamp(selfLit * 2.0 - 1.0, 0.0, 1.0)) * (1.0 - glass.a) * (1.0 - smoothstep(${two(W.brick.airFar)}, dist)));
  color = mix(color, wearGlow.rgb'''),
])
sub('src/npr/wall-coat.ts',[
 ('dark: [0.16, 0.38, 0.65]','dark: [0.18, 0.32, 0.4]'),
 ('* broad ** 0.7]','* broad]'),
])
sub('src/npr/wall-net.ts',[('sight: [0.044, 0.06], frame: [0.052, 0.075]','sight: [0.062, 0.085], frame: [0.07, 0.1]')])
sub('src/npr/worn-mark.ts',[
 ('pipe: 0.2, side: { u: 0.22, y: 1.35, half: [0.34, 0.8] }, run: { u: 0.8, half: 0.8 }, high: 0.64, low: 0.6,','pipe: 0.2, side: { u: 0.34, y: 1.5, half: [0.35, 0.68], lean: 0.12 }, run: { u: 0.8, half: 0.8, lean: 0.5 }, high: { u: 0.1, half: 0.68, lean: 0.55 }, low: { u: -0.25, half: 0.42, lean: -0.8 },'),
 ('A band is what the sills','Each leans (`lean`, metres along to a metre up). A band is what the sills'),
])
sub('src/npr/wall-spots.ts',[
 ('/** What the frames leave of a wall',"""/** One of the broad ones: hs its halves, lean = how far it leans, with three bays bitten out of its edge and three flakes off beside it. */
float wearTorn(vec2 p, vec2 hs, float lean) {
  p.x = lean < 0.0 ? lean * p.y - p.x : p.x - lean * p.y;
  vec2 e = p / hs;
  // By its real distance: the oval's own is short at its ends, and they were smooth and their edge wide.
  float d = (1.0 - length(e)) * max(length(e), 0.0001) / max(length(e / hs), 0.0001);
  d = min(d, -wearOval(p - hs * vec2(0.4, 1.0), vec2(0.24, 0.55) * hs));
  d = min(d, -wearOval(p - hs * vec2(-0.5, -0.92), vec2(0.2, 0.5) * hs));
  d = min(d, -wearOval(p - hs * vec2(-1.0, 0.3), vec2(0.34, 0.26) * hs));
  d = max(d, wearOval(p - hs * vec2(1.0, 0.55) - vec2(0.09, 0.0), vec2(0.07, 0.05)));
  d = max(d, wearOval(p - hs * vec2(-0.95, 0.75) - vec2(-0.05, 0.0), vec2(0.06, 0.075)));
  return max(d, wearOval(p - hs * vec2(1.0, -0.6) - vec2(0.05, 0.0), vec2(0.05, 0.04)));
}

/** What the frames leave of a wall"""),
 ('wearOval(vec2(u0 - in0 - ${f(S.side.u)}, q.y - ${f(S.side.y)}), vec2(${S.side.half.map(f).join(", ")}))','wearTorn(vec2(u0 - in0 - ${f(S.side.u)}, q.y - ${f(S.side.y)}), vec2(${S.side.half.map(f).join(", ")}), ${f(S.side.lean)})'),
 ('wearOval(vec2(u0 - in0 - ${f(S.run.u)}, q.y - foot.x + 0.3 * foot.y), vec2(${f(S.run.half)}, 1.5 * foot.y))','wearTorn(vec2(u0 - in0 - ${f(S.run.u)}, q.y - foot.x + 0.3 * foot.y), vec2(${f(S.run.half)}, 1.5 * foot.y), ${f(S.run.lean)})'),
 ('wearOval(q - vec2(bay, high.x), vec2(${f(S.high)}, high.y))','wearTorn(q - vec2(bay + ${f(S.high.u)}, high.x), vec2(${f(S.high.half)}, high.y), ${f(S.high.lean)})'),
 ('wearOval(q - vec2(2.0 * bay, low.x), vec2(${f(S.low)}, low.y))','wearTorn(q - vec2(2.0 * bay + ${f(S.low.u)}, low.x), vec2(${f(S.low.half)}, low.y), ${f(S.low.lean)})'),
])
