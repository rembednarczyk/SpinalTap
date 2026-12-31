import re
R='packages/engine/src/'
def ed(p,*prs):
    s=open(R+p).read()
    for a,b in prs:
        assert s.count(a)==1,(p,s.count(a),a[:70]); s=s.replace(a,b)
    open(R+p,'w').write(s)
ed('npr/door-panes.ts',
("""   * A phone's shop door is one pane over all of it, painted whole (m over its foot, its own middle at nought): how far before the wall;
   * a leaf `leaf` high with a lighter frame over it up to `over`; its plinth; three lights between `from` and `to`, so far off the edge and
   * from one another; two fields on each half under them, off its edges and off each other; half the slit between the halves and half a line's width; how much of the lights is the even glow `even` of their light, for in so low a band the dark goods left little of it; and the steels.
   */""",
"""   * A phone's shop door is one pane over all of it, painted whole (m over its foot, its own middle at nought): how far before the wall;
   * a leaf `leaf` high with a lighter frame over it up to `over`; its plinth; two lights on each half between `from` and `to`, so far off the
   * edge, off the slit (`mid`) and from one another; two fields on each half under them, off its edges and off each other; half the slit
   * between the halves, over all the leaf, and half a line's width; how much of the lights is the even glow `even` of their light, for the dark goods left little of it; and the steels.
   * Under a lintel that left less than `least` metres of fanlight the leaf is only `low.leaf` high and its pane stands before the
   * door's own transom, which would cross the glass; its lights keep `low.tone` of their brightness.
   */"""),
("from: 1.25, to: 1.65, side: 0.14, apart: 0.07,","from: 1.25, to: 1.9, side: 0.14, mid: 0.08, apart: 0.07,"),
("    steel: { plate:","    least: 0.3, low: { leaf: 2.02, out: 0.185, tone: 0.9 },\n    steel: { plate:"),
("one with the fanlight's bars, a phone's whole door, and both. */\nexport const SHOP_PANES = { pane: 1, barred: 2, phone: 3, phoneBarred: 4 } as const;",
 "one with the fanlight's bars, a phone's whole door, both, and a phone's with the lower leaf (an even one has the bars). */\nexport const SHOP_PANES = { pane: 1, barred: 2, phone: 3, phoneBarred: 4, phoneLow: 5 } as const;"),
("/** The steel of a phone's shop door at d (m from its middle and over its foot), half its width; a","/** The steel of a phone's shop door at d (m from its middle and over its foot), half its width, its leaf's height; a"),
("vec4 phoneLeaf(vec2 d, float half2, float px) {","vec4 phoneLeaf(vec2 d, float half2, float top, float px) {"),
("cut(${f(H.leaf + H.over)}, d.y, px);","cut(top + ${f(H.over)}, d.y, px);"),
("""  float wide = (2.0 * (half2 - ${f(H.side)}) + ${f(H.apart)}) / 3.0;
  float pane = cut(-0.5 * (wide - ${f(H.apart)}), -abs(d.x - wide * clamp(floor(d.x / wide + 0.5), -1.0, 1.0)), px) * span(d.y, ${f(H.from)}, ${f(H.to)}, px);
""","""  // How far inside the edge of the nearer of a half's two lights.
  float wide = 0.5 * (half2 - ${f(H.side + H.mid + H.apart)});
  float across = x - ${f(H.mid)} - step(${f(H.mid + H.apart / 2)} + wide, x) * (wide + ${f(H.apart)});
  across = min(across, wide - across);
  float pane = cut(0.0, across, px) * span(d.y, ${f(H.from)}, ${f(H.to)}, px);
"""),
("cut(${f(H.leaf)}, d.y, px)));","cut(top, d.y, px)));"),
(" * span(d.y, ${f(H.plinth)}, ${f(H.from - H.off / 2)}, px));"," * (1.0 - cut(top, d.y, px)));"),
("cut(-0.5 * (wide - ${f(H.apart)}) - ${f(2 * H.line)}, -abs(d.x - wide * clamp(floor(d.x / wide + 0.5), -1.0, 1.0)), px)","cut(-${f(2 * H.line)}, across, px)"),
("  float behind = phone ? -${f(H.out)} : told.g;","  bool low = kind > ${f(SHOP_PANES.phoneLow - 0.5)};\n  float behind = low ? -${f(H.low.out)} : phone ? -${f(H.out)} : told.g;"),
("    if (phone && d.y < ${f(H.leaf)}) col = mix(col, light * mix(vec3(0.4), light * ${f(H.even)}, night), ${f(H.soft)});\n    vec4 leaf = phone ? phoneLeaf(d, told.g, thin) : vec4(0.0);",
 "    float top = low ? ${f(H.low.leaf)} : ${f(H.leaf)};\n    if (phone && d.y < top) col = mix(col, light * mix(vec3(0.4), light * ${f(H.even)}, night), ${f(H.soft)}) * (low ? ${f(H.low.tone)} : 1.0);\n    vec4 leaf = phone ? phoneLeaf(d, told.g, top, thin) : vec4(0.0);"),
)
ed('renderer/mapcity/facade2077/door-glass.ts',
("    if (d.width < SHOP_DOOR.least || (lite && d.far)) continue;","    if (d.width < SHOP_DOOR.least) continue;"),
("    const kind = to - from > BARRED ? (lite ? SHOP_PANES.phoneBarred : SHOP_PANES.barred) : lite ? SHOP_PANES.phone : SHOP_PANES.pane;",
 "    const low = lite && to - from < DOOR_PANES.phone.least;\n    const kind = low ? SHOP_PANES.phoneLow : to - from > BARRED ? (lite ? SHOP_PANES.phoneBarred : SHOP_PANES.barred) : lite ? SHOP_PANES.phone : SHOP_PANES.pane;"),
("lite ? DOOR_PANES.phone.out : SHOP_DOOR.out];","low ? DOOR_PANES.phone.low.out : lite ? DOOR_PANES.phone.out : SHOP_DOOR.out];"),
)
ed('renderer/mapcity/facade2077/family.ts',("""  /** A phone leaves a shop's door here as the street's own dark leaf: its triangles for the fronts are all spent on those by the clinic. */
  readonly far?: true;
""",""))
ed('renderer/mapcity/facade2077/assigned.ts',(", foot: -0.14, far: true }",", foot: -0.14 }"))
ed('renderer/mapcity/facade2077/trim.ts',
('  if (look.under !== "teeth") teeth(','  if (look.under !== "teeth" && !(lite && fr.w.length < JOG)) teeth('),
("/** A row of teeth on the frieze under the slab,","/** A wall shorter than so is a jog of the outline (m): a phone leaves the teeth out there, eleven metres up. */\nconst JOG = 1;\n\n/** A row of teeth on the frieze under the slab,"),
)
ed('npr/lit-homes.ts',
("""  by: [50, 21, 2, 57, 23, 97, 17],
""","""  by: [50, 21, 2, 57, 23, 97, 17],
  /** Single windows lit besides, by the seed's bin, the bay and the storey: down the street from the clinic a front had but one. */
  more: [[219, 0, 1], [255, 1, 2]],
"""),
("const [CC, RR","/** Whether that window is one of the single ones. */\nexport const homeMore = (bin: number, c: number, row: number): boolean => LIT_HOMES.more.some(([b, cc, r]) => b === bin && cc === c && r === row);\n\nconst [CC, RR"),
("    lit = max(lit, step(roll + 0.5, ${LIT_HOMES.lit}.0 * night));\n","""    lit = max(lit, step(roll + 0.5, ${LIT_HOMES.lit}.0 * night));
    vec3 home = vec3(floor(seed * 256.0), c, row);
    if (${LIT_HOMES.more.map((m) => `distance(home, vec3(${m.map((n) => n.toFixed(1)).join(", ")})) < 0.5`).join(" || ")}) lit = max(lit, step(0.5, night));
"""),
)
ed('renderer/mapcity/tree-plan.ts',
("""export interface LeafDensity {
  readonly perCluster: number;
  readonly leaf: number;
}""","""export interface LeafDensity {
  readonly perCluster: number;
  readonly leaf: number;
  /** By night its leaves hold some of the street's light (`npr/leaf-light.ts`). */
  readonly lit?: true;
}"""),
("leaf: LEAF * 1.35 };","leaf: LEAF * 1.35, lit: true };\n/** The same trees on a phone: not half the leaves, half again as long. At twice the length the crown's top was loose scraps. */\nexport const PHONE_LEAVES: LeafDensity = { perCluster: 15, leaf: LEAF * 1.5, lit: true };"),
("      leaf(sink, p, out, density.leaf * (0.8 + 0.45 * hash(ci, k, 5, 17)), shade(base[crowns.indexOf(crown)]!, light));",
"""      const [r, g, b, solid] = shade(base[crowns.indexOf(crown)]!, light);
      leaf(sink, p, out, density.leaf * (0.8 + 0.45 * hash(ci, k, 5, 17)), [r, g, b, density.lit ? leafAlpha(0.5 * depth + 0.5 * hash(ci, k, 6, 18)) : solid]);"""),
)
s=open(R+'renderer/mapcity/tree-plan.ts').read()
i=s.index('import ');s=s[:i]+'import { leafAlpha } from "../../npr/leaf-light";\n'+s[i:]
open(R+'renderer/mapcity/tree-plan.ts','w').write(s)
ed('renderer/mapcity/prop-models.ts',
("import { MID_LEAVES, THICK_LEAVES }","import { PHONE_LEAVES, THICK_LEAVES }"),
('quality === "low" ? MID_LEAVES : THICK_LEAVES','quality === "low" ? PHONE_LEAVES : THICK_LEAVES'),
("in leaves on the phones too: a third as many triangles there, some 2 000 a tree.","in leaves on the phones too: half as many triangles there, some 3 000 a tree."),
)
ed('npr/neon-air.ts',("""/** The street in the neons' light, before the haze. */
export const NEON_STREET_GLSL = /* glsl */ `#if""","""/** The street in the neons' light, and what the leaves of the trees on it hold, before the haze. */
export const NEON_STREET_GLSL = /* glsl */ `${LEAF_LIGHT_GLSL}#if"""))
s=open(R+'npr/neon-air.ts').read()
i=s.index('import ');s=s[:i]+'import { LEAF_LIGHT_GLSL } from "./leaf-light";\n'+s[i:]
open(R+'npr/neon-air.ts','w').write(s)
