base="/home/user/SpinalTap/.claude/worktrees/okna/packages/engine/src/npr/"
def edit(name, pairs):
    s=open(base+name).read()
    for a,b,*n in pairs:
        assert s.count(a)==(n[0] if n else 1),(name,a,s.count(a)); s=s.replace(a,b)
    open(base+name,"w").write(s)
edit("shop-fronts.ts",[
("""/** The colour of a front's light by its roll `h`, as GLSL. */
export const SHOP_LIGHT = LIGHTS.map(([from, c]) => (from > -1 ? `h > ${f(from)} ? vec3(${c.map(f).join(", ")})` : `vec3(${c.map(f).join(", ")})`)).join(" : ");
""","""const colour = (c: readonly number[]): string => `vec3(${c.map(f).join(", ")})`;
const over = ([from, c]: (typeof LIGHTS)[number]): string => `h > ${f(from)} ? ${colour(c)} :`;
const [PINKEST, CYAN, ROSE, GREEN, WARMTH, NONE] = LIGHTS;

/** The colour of a front's light by its roll `h`, as GLSL, on lines of its own: the deep pink is only the neons', the grey only of the looks whose rolls can be `GREY`. */
export const SHOP_LIGHT = `
#ifdef NEON
  ${over(PINKEST)}
#endif
  ${[CYAN, ROSE, GREEN].map(over).join(" ")}
#if defined(WORN) || defined(NEON)
  ${over(WARMTH)} ${colour(NONE[1])}
#else
  ${colour(WARMTH[1])}
#endif
`;
"""),
("""const rolled = ([a, b, k, parts]: readonly [number, number, number, number]): string => `mod(floor(seed * 256.0) * ${f(a)} + c * ${f(b)} + ${f(k)}, ${f(parts)}) / ${f(parts)}`;
""","""/** A roll of the front whose number is in `c`, as GLSL. */
const rolled = ([a, b, k, parts]: readonly [number, number, number, number], c: string): string => `mod(floor(seed * 256.0) * ${f(a)} + ${c} * ${f(b)} + ${f(k)}, ${f(parts)}) / ${f(parts)}`;
"""),
("""const LIGHT_ROLL = rolled(SHOP_ROLL.light);
const NEW = { light: `(${LIGHT_ROLL} > ${PINK} && ${LIGHT_ROLL} <= ${CLEAR} ? (mod(c, 2.0) < 0.5 && (c < 3.5 || ${LIGHT_ROLL} < ${SHOP_ROLL.pinkLast.toFixed(5)}) ? ${LIGHT_ROLL} + ${f(DEEP)} : 0.0) : ${LIGHT_ROLL})`, shutter: `(${rolled(SHOP_ROLL.shutter)})` } as const;

/** In GLSL: whether it is night enough for a front to have its light among the neons. */
const dark = (night: string): string => `${night} > mix(${SHOP_ROLL.from.map(f).join(", ")}, hash(vec2(c, seed * 31.0)))`;

/** A line of GLSL that rolls a front's light or its shutter with the shader's `hash` (c = the front along the wall), and by `SHOP_ROLL` among the neons; `night`: how much of it there is (0..1), as GLSL. */
export const shopLine = (line: string, night?: string): string => {
  const neon = (["light", "shutter"] as const).reduce((l, k) => l.replace(OLD[k], night ? `(${dark(night)} ? ${NEW[k]} : ${OLD[k]})` : NEW[k]), line);
  const both = (a: string, b: string): string => `#ifdef NEON\\n${a}\\n#else\\n${b}\\n#endif`;
  if (!line.includes(OLD.light)) return both(neon, line);
  // The clinic's: the same rolls once more, by the one front's number.
  const by = (l: string): string => `  if (${clinicWall("vWorldPos")}) ${l.trim().replace("float ", "").replace(/\\bc\\b/g, f(CLINIC_LIGHT))}`;
  const warm = `  if (h > ${f(DEEP)} && (${warmHere})) h = 0.0;`;
  const grey = night ? `\\n  if (!(${dark(night)}) && (${greyHere})) h = ${f(GREY)};` : "";
  return `${both(neon, line)}\\n#if defined(WORN) || defined(NEON)\\n${both(`${by(neon)}\\n${warm}`, by(line))}${grey}\\n#endif`;
};
""","""const LAST = SHOP_ROLL.pinkLast.toFixed(5);

/** In GLSL: whether it is night enough for the front `c` to have its light among the neons. */
const dark = (night: string, c = "c"): string => `${night} > mix(${SHOP_ROLL.from.map(f).join(", ")}, hash(vec2(${c}, seed * 31.0)))`;

/** GLSL that asks once, into the bool `its`, what both of a front's lines ask (`shopLine`'s `known`); `when`: a condition without which nobody asks. */
export const shopDark = (its: string, night: string, when = ""): string => `#if defined(WORN) || defined(NEON)\\n  bool ${its} = ${when && `${when} && `}${dark(night)};\\n#endif`;

/**
 * The light's roll among the neons, worked out once however many limits it is held against. The clinic's fronts all take the one
 * front's number before the roll, not a second roll after it.
 */
const neonLight = (night?: string, known?: string): string => {
  const one = f(CLINIC_LIGHT);
  const roll = `float roll = ${rolled(SHOP_ROLL.light, "by")};
      h = roll > ${PINK} && roll <= ${CLEAR} ? (mod(by, 2.0) < 0.5 && (by < 3.5 || roll < ${LAST}) ? roll + ${f(DEEP)} : 0.0) : roll;`;
  return `  float h;
  {
    float by = c;
${night ? `    bool on = ${known ?? dark(night)};\\n` : ""}    if (${clinicWall("vWorldPos")}) {
      by = ${one};
${night ? `      on = ${dark(night, one)};\\n` : ""}    }
    ${night ? "if (on) " : ""}{
      ${roll}
    }${night ? ` else h = ${OLD.light.replace("(c,", "(by,")};` : ""}
  }
  if (h > ${f(DEEP)} && (${warmHere})) h = 0.0;`;
};

/**
 * A line of GLSL that rolls a front's light (into `h`) or its shutter with the shader's `hash` (c = the front along the wall), and by
 * `SHOP_ROLL` among the neons; `night`: how much of it there is (0..1), as GLSL; `known`: the bool that has the answer of `shopDark` already.
 */
export const shopLine = (line: string, night?: string, known?: string): string => {
  const both = (a: string, b: string): string => `#ifdef NEON\\n${a}\\n#else\\n${b}\\n#endif`;
  if (!line.includes(OLD.light)) {
    const shutter = `(${rolled(SHOP_ROLL.shutter, "c")})`;
    return both(line.replace(OLD.shutter, night ? `(${known ?? dark(night)} ? ${shutter} : ${OLD.shutter})` : shutter), line);
  }
  const clinic = `  if (${clinicWall("vWorldPos")}) h = ${OLD.light.replace("(c,", `(${f(CLINIC_LIGHT)},`)};`;
  const grey = night ? `\\n#if defined(WORN) || defined(NEON)\\n  if ((${greyHere}) && !(${known ?? dark(night)})) h = ${f(GREY)};\\n#endif` : "";
  return `${both(neonLight(night, known), line)}\\n#if defined(WORN) && !defined(NEON)\\n${clinic}\\n#endif${grey}`;
};
"""),
])
edit("toon-city.ts",[
("import { SHOP_LIGHT, shopLine }","import { SHOP_LIGHT, shopDark, shopLine }"),
("""${shopLine("    float h = hash(vec2(c, seed * 53.0));", "night")}""","""${shopDark("its", "night")}
${shopLine("    float h = hash(vec2(c, seed * 53.0));", "night", "its")}"""),
("""seed * 7.0))) * night;", "night")}""","""seed * 7.0))) * night;", "night", "its")}"""),
])
edit("toon-rooms.ts",[
("import { SHOP_LIGHT, shopLine }","import { SHOP_LIGHT, shopDark, shopLine }"),
("""${shopLine("  bool closed = gate || (front && step(0.8, hash(vec2(c, seed * 7.0))) * night > 0.5);", "night")}""","""${shopDark("its", "night", "front")}
${shopLine("  bool closed = gate || (front && step(0.8, hash(vec2(c, seed * 7.0))) * night > 0.5);", "night", "its")}"""),
("""${shopLine("    float h = hash(vec2(c, seed * 53.0));", "night")}""","""${shopLine("    float h = hash(vec2(c, seed * 53.0));", "night", "its")}"""),
])
