import re
R='packages/engine/src/npr/'
def ed(f,subs):
    s=open(R+f).read()
    for a,b in subs:
        assert s.count(a)==1,(f,s.count(a),a[:80]); s=s.replace(a,b)
    open(R+f,'w').write(s)
ed('ink-reach.ts',[
("""/** Pixels each way that are as the tile where its neighbours are flat too, and where theirs are: a tile or two and the ring. */""",
 """/** Pixels in a direction that are as the tile where its neighbour there is flat too, and where the next one is: a tile or two and the ring. */"""),
(""" * Pass 2, as large: x how many tiles each way along the picture's axes round this one are flat, 0, 1 or 2 in halves, and y 1
 * where none next to it, corners too, has a floor. Nothing at the picture's edge, where a read past it gets the last pixel again.
""",""" * Pass 2, as large: how many tiles next to a flat one are flat too, 0, 1 or 2, to the right and to the left in x and up and down
 * in y, a pair in one number as in base 3, over 8; z 1 where none next to it, corners too, has a floor. Nothing at the picture's
 * edge, where a read past it gets the last pixel again.
"""),
("""/** The least of the four tiles, or pairs of them, so far off along the axes. */
vec2 round4(float far) { return min(min(flatAt(-far, 0.0), flatAt(far, 0.0)), min(flatAt(0.0, -far), flatAt(0.0, far))); }
""",""),
("""  vec2 one = min(flatAt(0.0, 0.0), round4(1.0));
  if (one.y > 0.0) one.y = min(one.y, min(min(flatAt(-1.0, -1.0).y, flatAt(1.0, -1.0).y), min(flatAt(-1.0, 1.0).y, flatAt(1.0, 1.0).y)));
  one = step(1.0, one);
  float two = wide > 0.0 && room >= 3.0 && one.x > 0.0 ? step(1.0, round4(1.5).x) : 0.0;
  gl_FragColor = vec4(0.5 * (one.x + two), one.y, 0.0, 1.0);
""","""  vec2 mid = flatAt(0.0, 0.0);
  vec2 right = flatAt(1.0, 0.0);
  vec2 left = flatAt(-1.0, 0.0);
  vec2 up = flatAt(0.0, 1.0);
  vec2 down = flatAt(0.0, -1.0);
  float bare = min(mid.y, min(min(right.y, left.y), min(up.y, down.y)));
  if (bare > 0.0) bare = min(bare, min(min(flatAt(-1.0, -1.0).y, flatAt(1.0, -1.0).y), min(flatAt(-1.0, 1.0).y, flatAt(1.0, 1.0).y)));
  vec4 far = step(1.0, vec4(right.x, left.x, up.x, down.x)) * step(1.0, mid.x);
  if (wide > 0.0 && room >= 3.0 && mid.x > 0.0) far += far * step(1.0, vec4(flatAt(1.5, 0.0).x, flatAt(-1.5, 0.0).x, flatAt(0.0, 1.5).x, flatAt(0.0, -1.5).x));
  gl_FragColor = vec4((far.xz * 3.0 + far.yw) / 8.0, step(1.0, bare), 1.0);
"""),
("""/** For a pass that asks, with the size of a pixel of the picture: x how many of them each way of this one are one plane, y 1 where nothing near it is a floor. */
""","""/**
 * For a pass that asks. `reachHere`: this pixel's tile, with the size of a pixel of the picture; its z is 1 where nothing near is a
 * floor. `inkClear`: from that, how many pixels to the right, to the left, up and down of this one are one plane with it.
 */
"""),
("""vec2 reachHere(vec2 pixel) {
  vec2 r = texture2D(reachSampler, (floor(vUV / (pixel * ${f(INK_TILE)})) + 0.5) / tiles).xy;
  return vec2(r.x > 0.75 ? ${f(INK_CLEAR[1])} : r.x > 0.25 ? ${f(INK_CLEAR[0])} : 0.0, step(0.5, r.y));
}
""","""vec4 reachHere(vec2 pixel) {
  return texture2D(reachSampler, (floor(vUV / (pixel * ${f(INK_TILE)})) + 0.5) / tiles);
}
vec4 inkClear(vec4 told) {
  vec2 pair = floor(told.xy * 8.0 + 0.5);
  vec2 first = floor((pair + 0.5) / 3.0);
  vec2 second = pair - first * 3.0;
  vec4 far = vec4(first.x, second.x, first.y, second.y);
  return step(0.5, far) * ${f(INK_CLEAR[0])} + step(1.5, far) * ${f(INK_CLEAR[1] - INK_CLEAR[0])};
}
"""),
])
ed('contact-shade.ts',[("reachHere(texel * 0.5).y > 0.0","reachHere(texel * 0.5).z > 0.0")])
ed('line-art.ts',[
("if (reach.y > 0.0) return 0.0;","if (reach.z > 0.0) return 0.0;"),
("""float depthAt(vec2 uv) { return texture2D(depthSampler, uv).r; }
${NORMAL_DECODE_GLSL}
vec3 normalAt(vec2 uv) { return decodeNormal(texture2D(normalSampler, uv)); }
#ifdef PAINTED_INK
${INK_REACH_GLSL}
vec2 reach = vec2(0.0);
#endif
""","""${BUFFER_READS_GLSL}
#ifdef PAINTED_INK
${INK_REACH_GLSL}
vec4 reach = vec4(0.0);
#endif
"""),
("""/**
 * With `SHADED` defined, the input""","""/**
 * The geometry buffer's depth and normal. The painted ink reads them behind branches that not every pixel of a quad takes, where a
 * plain read has no neighbours to take its anisotropy from and gave the lines stray points: it names the only level there is, so
 * a read is the same wherever it stands and may be left out alone (ADR-0079). WebGL1 cannot, and today's line reads as ever.
 */
const PLAIN_READS_GLSL = /* glsl */ `
float depthAt(vec2 uv) { return texture2D(depthSampler, uv).r; }
vec3 normalAt(vec2 uv) { return decodeNormal(texture2D(normalSampler, uv)); }
`;
const BUFFER_READS_GLSL = /* glsl */ `
${NORMAL_DECODE_GLSL}
#if defined(PAINTED_INK) && defined(WEBGL2)
float depthAt(vec2 uv) { return textureLod(depthSampler, uv, 0.0).r; }
vec3 normalAt(vec2 uv) { return decodeNormal(textureLod(normalSampler, uv, 0.0)); }
#else
${PLAIN_READS_GLSL}
#endif
`;

/**
 * With `SHADED` defined, the input"""),
("normalAt(vUV), d, reach.x), 1.0)","normalAt(vUV), d, inkClear(reach)), 1.0)"),
])
ed('painted-ink.ts',[
("vec2 paintedLine(vec3 n, float d, float facing, float weight, float stepPx) {","""/** clear: so many pixels to the right, to the left, up and down are one plane with this one (ink-reach.ts), and a ring within them has no line there. */
vec2 paintedLine(vec3 n, float d, float facing, float weight, float stepPx, vec4 clear) {"""),
("""      float da = depthAt(vUV + a);
      float db = depthAt(vUV - a);
""","""      vec2 free = axis == 0 ? clear.xy : clear.zw;
      if (r * stepPx <= min(free.x, free.y)) continue;
      // The finer rings are a crease's alone, which asks for a depth only where a face turns.
      float da = cover > 0.0 ? depthAt(vUV + a) : d;
      float db = cover > 0.0 ? depthAt(vUV - a) : d;
"""),
("""        float dn = side == 0 ? da : db;
        // Across a step in depth the crease is the nearer surface's silhouette, drawn above.
        float gap = abs(dn - d);
        if (gap > 0.08 * d + 0.05) continue;
""","""        if (r * stepPx <= (side == 0 ? free.x : free.y)) continue;
        float dn = side == 0 ? da : db;
        // Across a step in depth the crease is the nearer surface's silhouette, drawn above.
        if (abs(dn - d) > 0.08 * d + 0.05) continue;
"""),
("""        if (c <= 0.0 || abs(inkKind(markAt(vUV + to)) - 1.0) < 0.5) continue;
""","""        if (c <= 0.0 || abs(inkKind(markAt(vUV + to)) - 1.0) < 0.5) continue;
        if (cover <= 0.0) dn = depthAt(vUV + to);
        float gap = abs(dn - d);
        if (gap > 0.08 * d + 0.05) continue;
"""),
(" clear: so many pixels each way are one plane with this one (ink-reach.ts). */"," clear: as `paintedLine` has it. */"),
("float d, float clear) {","float d, vec4 clear) {"),
("""  // All rings of the heaviest hand on one plane: no line. Some of them alone are not left out: that moved a pixel or two (ADR-0079).
  if (min(5.0, inkWeight(d, 1.0) * ${f(INK.crease[1])}) <= floor(clear / lineParams.x))""","""  // All rings of the heaviest hand on one plane, whichever way: no line.
  if (min(5.0, inkWeight(d, 1.0) * ${f(INK.crease[1])}) <= floor(min(min(clear.x, clear.y), min(clear.z, clear.w)) / lineParams.x))"""),
("facing, weight, lineParams.x);","facing, weight, lineParams.x, clear);"),
])
