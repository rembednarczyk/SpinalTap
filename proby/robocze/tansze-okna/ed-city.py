import sys
base="/home/user/SpinalTap/.claude/worktrees/okna/packages/engine/src/npr/"
def edit(name, pairs):
    s=open(base+name).read()
    for a,b in pairs:
        assert s.count(a)==1,(name,a,s.count(a)); s=s.replace(a,b)
    open(base+name,"w").write(s)
edit("toon-city.ts",[
("""/**
 * Facades: uv = (along the wall""","""/** Glass with nobody behind it, in `facadeGlass`: a night blue, lighter the more aslant one looks. */
const DARK_GLASS = "vec3(0.04, 0.055, 0.08) + vec3(0.06, 0.08, 0.12) * pow(1.0 - abs(dot(n, v)), 2.0)";

/**
 * Facades: uv = (along the wall"""),
("""/** Glass of the windows and shop fronts: rgb, a = mask; glow = how much of it is self-lit. */
""","""/**
 * Glass of the windows and shop fronts: rgb, a = mask; glow = how much of it is self-lit. The wall between the panes leaves
 * before anything of a window is worked out, from afar with the windows' mean. Nothing here may take a derivative or read a
 * texture: past those returns the pixels of one quad go different ways, and the card would have no neighbour to measure by.
 */
"""),
("""  float detail = 1.0 - smoothstep(120.0, 240.0, dist);
  float ground = storey * 1.25;
  float graze = pow(1.0 - abs(dot(n, v)), 2.0);
  vec3 dark = vec3(0.04, 0.055, 0.08) + vec3(0.06, 0.08, 0.12) * graze;
  float church""","""  float ground = storey * 1.25;
  float church"""),
("""    float c = floor(q.x / sb);
    float u = fract(q.x / sb);
    float top = ground - 0.85;
    float vit = step(0.05, u) * step(u, 0.95) * step(0.45, q.y) * step(q.y, top);
""","""    float fronts = q.x / sb;
    float c = floor(fronts);
    float u = fract(fronts);
    float top = ground - 0.85;
    float vit = step(0.05, u) * step(u, 0.95) * step(0.45, q.y) * step(q.y, top);
    if (vit < 0.5) return vec4(0.0);
    vec3 dark = ${DARK_GLASS};
"""),
("""  float row = church > 0.5 ? 0.0 : floor((q.y - ground) / storey) + 1.0;
  float fy = church > 0.5 ? q.y / ground : (q.y < ground ? q.y / ground : fract((q.y - ground) / storey));
  if (church > 0.5 && q.y > ground) return vec4(0.0);
  float c = floor(q.x / bay);
  float u = fract(q.x / bay);
""","""  if (church > 0.5 && q.y > ground) return vec4(0.0);
  float storeys = (q.y - ground) / storey;
  float row = church > 0.5 ? 0.0 : floor(storeys) + 1.0;
  float fy = church > 0.5 || q.y < ground ? q.y / ground : fract(storeys);
  float bays = q.x / bay;
  float c = floor(bays);
  float u = fract(bays);
"""),
("""  if (row < 0.5 && church < 0.5 && style < 1.5) {
    float gate = step(abs(c - 1.0), 0.5) * step(0.35, hash(vec2(seed, 3.0)));
""","""  float gate = 0.0;
  if (row < 0.5 && style < 1.5 && abs(c - 1.0) < 0.5) {
    gate = step(0.35, hash(vec2(seed, 3.0)));
"""),
("""  float share = (0.34""","""  float detail = 1.0 - smoothstep(120.0, 240.0, dist);
  // The wall between the windows.
  if (rect < 0.5 && detail >= 1.0) return vec4(0.0);
  vec3 dark = ${DARK_GLASS};
  float share = (0.34"""),
("""  float floorOn = step(""","""  // Far away: the average glow of the grid instead of single windows.
  vec3 avg = mix(dark, vec3(1.0, 0.72, 0.42), share * 0.8);
  if (detail <= 0.0) {
    glow = share * 0.3;
    return vec4(avg, 0.3);
  }
  float floorOn = step("""),
("""  vec3 litCol = ${HOME_LIGHT};
  // Curtains and a half-drawn blind in some lit windows.
  litCol *= 1.0 - 0.45 * step(0.6, hash(vec2(c * 3.0, row))) * step(0.5, u);
#ifdef DUSK
  if (church < 0.5) litCol *= homeDim(c, row, seed, dist);
#endif
  float mx = abs(u - 0.5) * bay;
  float mullion = (1.0 - step(0.03, mx)) * step(style, 3.5);
  float transom = (1.0 - step(0.03 / storey, abs(fy - 0.66))) * step(style, 1.5);
#ifdef ${ROOMS}
  float passage = row < 0.5 && style < 1.5 ? step(abs(c - 1.0), 0.5) * step(0.35, hash(vec2(seed, 3.0))) : 0.0;
""","""  vec3 litCol = vec3(0.0);
  if (lit > 0.0) {
    litCol = ${HOME_LIGHT};
    // Curtains and a half-drawn blind in some lit windows.
    litCol *= 1.0 - 0.45 * step(0.6, hash(vec2(c * 3.0, row))) * step(0.5, u);
#ifdef DUSK
    if (church < 0.5) litCol *= homeDim(c, row, seed, dist);
#endif
  }
  float mx = abs(u - 0.5) * bay;
#ifdef ${ROOMS}
"""),
("if (lamped && passage < 0.5)","if (lamped && gate < 0.5)"),
("church + passage > 0.5","church + gate > 0.5"),
("  mullion = (1.0 - step(${FAR","  float mullion = (1.0 - step(${FAR"),
("  transom = ${FAR_PANES.bars};\n  if (passage < 0.5)","  float transom = ${FAR_PANES.bars};\n  if (gate < 0.5)"),
("""#else
  vec3 col = mix(dark, litCol, lit);
""","""#else
  float mullion = (1.0 - step(0.03, mx)) * step(style, 3.5);
  float transom = (1.0 - step(0.03 / storey, abs(fy - 0.66))) * step(style, 1.5);
  vec3 col = mix(dark, litCol, lit);
"""),
("""  // Far away: the average glow of the grid instead of single windows.
  vec3 avg = mix(dark, vec3(1.0, 0.72, 0.42), share * 0.8);
  float mask""","""  float mask"""),
("    glow = vit * lit * (1.0 - frame);\n    return vec4(col, vit);","    glow = lit * (1.0 - frame);\n    return vec4(col, 1.0);"),
])
edit("lit-homes.ts",[
("    float roll = mod(","    float bin = floor(seed * 256.0);\n    float roll = mod("),
("+ floor(seed * 256.0) * ${B}","+ bin * ${B}"),
("vec3(floor(seed * 256.0), c, row)","vec3(bin, c, row)"),
])
