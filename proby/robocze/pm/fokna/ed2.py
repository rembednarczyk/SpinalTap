exec(open('/tmp/claude-0/s/999399459739/scratchpad/pm/fokna/ed.py').read().split("sub('src/npr/shop-fronts.ts'")[0])
sub('src/npr/toon-shops.ts',[
("in every other opening or fewer (over `share` by a roll with this salt: on the model street its first and its last window)","in two openings of five (by whole numbers: on the model street its first window and its last)"),
("share: 0.5, salt: 61 }","roll: [2, 5, 1.5] }"),
("hash(vec2(id + floor(pane.x), ${f(L.sheet.salt)})) > ${f(L.sheet.share)}) {","mod(id + ${f(L.sheet.roll[0])} * floor(pane.x), ${f(L.sheet.roll[1])}) < ${f(L.sheet.roll[2])}) {"),
])
sub('src/npr/toon-panes.ts',[("distance(light, vec3(${LAMPED.color.map(f).join(\", \")})) < 0.01","length(light - vec3(${LAMPED.color.map(f).join(\", \")})) < 0.01")])
sub('src/npr/door-panes.ts',[
("""  arm: { off: 0.35, deep: 0.3, top: 1.28, tone: 0.3 },
""","""  arm: { off: 0.35, deep: 0.3, top: 1.28, tone: 0.3 },
  /** A shop's door tells it by standing so far off its own middle (m), over half of it: no arm hangs behind it, and by night its glass is smoked, the light behind it deeper by its own colour and so much of it left; a pink one is deep as it is. */
  shop: { off: 100, smoked: 0.75 },
"""),
("""  return vec4(col, 1.0);
}
#endif
`;""","""  if (off > ${f(D.shop.off / 2)}) col *= mix(vec3(1.0), light * ${f(D.shop.smoked)}, night * (1.0 - rosy(light)));
  return vec4(col, 1.0);
}
#endif
`;"""),
])
sub('src/renderer/mapcity/facade2077/door-glass.ts',[
('import { doorPaneColor }','import { DOOR_PANES, doorPaneColor }'),
('import type { MeshSink } from "../../mesh-sink";','import { type MeshSink, hexColor } from "../../mesh-sink";'),
("""/** Far off the door's middle: no steel arm hangs behind these panes, that is the clinic's. */
const NO_ARM = 100;
""","""/**
 * The leaf under its lights is one smooth plate: a plinth, the line between its two halves and on each half two fields, every one in a
 * dark line. How far before the wall, a hair before the leaf's rails; the plinth from and to over the door's foot; how far a field keeps
 * off the edges and the other field, and how wide its line is (m).
 */
const FIELDS = { out: 0.126, over: 0.002, plinth: [0.03, 0.28], off: 0.07, line: 0.025 } as const;
const [LINE, FIELD, PLINTH] = ["#262a36", "#4d5468", "#343949"].map((c) => hexColor(c)) as [Rgba, Rgba, Rgba];
"""),
("[u + NO_ARM, y]","[u + DOOR_PANES.shop.off, y]"),
("""    if (!lite) pane(inner * LIGHTS.half, d.foot + leaf * LIGHTS.from, d.foot + leaf * LIGHTS.to);
""","""    if (!lite) {
      pane(inner * LIGHTS.half, d.foot + leaf * LIGHTS.from, d.foot + leaf * LIGHTS.to);
      fields(fr, d, inner, leaf * LIGHTS.from);
    }
"""),
("""export const doorGlass =""","""/** The fields of a leaf `inner` metres to each side of the door's middle and `high` up to its lights. */
const fields = (fr: Front, d: FrontDoor, inner: number, high: number): void => {
  const flat = (u0: number, u1: number, y0: number, y1: number, color: Rgba, over = 0): void => {
    const [a, b, y, z, out] = [d.u + u0, d.u + u1, d.foot + y0, d.foot + y1, FIELDS.out + over];
    fr.face([[a, y, out], [b, y, out], [b, z, out], [a, z, out]], [0, 0, 1], color);
  };
  const { plinth, off, line, over } = FIELDS;
  flat(-inner, inner, plinth[0], plinth[1], PLINTH);
  flat(-line / 2, line / 2, plinth[1], high, LINE);
  const each = (high - plinth[1] - 3 * off) / 2;
  for (const side of [-1, 1]) for (const k of [0, 1]) {
    const [a, b] = side < 0 ? [-inner + off, -off] : [off, inner - off];
    const y = plinth[1] + off + k * (each + off);
    flat(a, b, y, y + each, LINE);
    flat(a + line, b - line, y + line, y + each - line, FIELD, over);
  }
  fr.keep("door-glass", d.u - inner, d.u + inner, d.foot + plinth[0], d.foot + high, 0, FIELDS.out + over);
};

export const doorGlass ="""),
])
