f='/home/user/SpinalTap/.claude/worktrees/postacie-drobne/packages/engine/test/phone-hold.test.ts'
s=open(f).read()
def r(a,b):
    global s
    assert s.count(a)==1,(a[:70],s.count(a)); s=s.replace(a,b)
r('''its screen.
 * Measured on the skin as drawn, in the frame of the phone's own box, all along the clips: women, men, an old woman and a child, each
 * in the three clips. The clip goes with the figure's number.
 */''','''its screen.
 * Typing is measured on the skin as drawn, in the frame of the phone's own box, all along the clip: women, a man and a child. A call is as
 * it was before (G-2174). The clip goes with the figure's number.
 */''')
i=s.index('const WHO = ['); j=s.index('const CLIPS = {')
s=s[:i]+'''const TYPISTS = [[1, "akane"], [5, "ume"], [6, "hina"], [8, "goro"]] as const;
/** Those in a call, with the middle of the phone in the hand bone's axes, in millimetres, as measured on main before G-2032. */
const CALLERS = [
  [2, "hana", "talks", [69.7, -3, -30.6]], [3, "takumi", "talks", [68.4, -3, -29.9]], [4, "genzo", "talks", [60.4, -2.6, -26.4]],
  [13, "setsuko", "talks", [87.1, -3.8, -38.2]], [16, "hina", "talks", [94.2, -4.1, -41.3]], [18, "kurosawa", "talks", [66.4, -2.9, -29]],
  [7, "hana", "paces", [69.7, -3, -30.6]], [10, "genzo", "paces", [60.4, -2.6, -26.4]], [11, "kurosawa", "paces", [66.4, -2.9, -29]],
  [15, "setsuko", "paces", [87.1, -3.8, -38.2]], [17, "hina", "paces", [94.2, -4.1, -41.3]],
] as const;
/** The ways along that phone and out of its screen in the same axes, the same for all of them within half a degree. */
const CALL_TURN = [[-0.999, 0.047, 0.008], [-0.008, 0.008, -1]] as const;
const WHO = [...TYPISTS.map(([id, cast]) => [id, cast, "types"] as const), ...CALLERS];
'''+s[j:]
r('''/** What the right hand does with the phone, in millimetres. */''','''/** What a typist's right hand does with the phone, in millimetres. */''')
i=s.index('beforeAll(async () => {')
s=s[:i]+'''/** How a caller's phone goes with the hand, and how far the fingers are from the clip's. */
interface Call {
  readonly at: Vector3;
  readonly turn: readonly Vector3[];
  /** The most of the right hand's bends, 1 a fist. */
  readonly fingers: number;
}

const callOf = (id: number, seconds: number): Call => {
  const phone = stage.scene.meshes.find((m) => m.name.startsWith(`e${id}-phone-`))!;
  const inHand = fresh(phone).multiply(Matrix.Invert(fresh(stage.scene.getTransformNodeByName(`e${id}-m-J_Bip_R_Hand`)!)));
  const clip = activityFrame(stage.views.rigOf(id)!, "phone", seconds)!.fingers!;
  return {
    at: inHand.getTranslation().scaleInPlace(1000),
    turn: [Vector3.Up(), Vector3.Forward()].map((v) => Vector3.TransformNormal(v, inHand).normalize()),
    fingers: Math.max(...bentOf(stage.scene, id, MODEL.get(id)!).slice(6).map((bent, i) => Math.abs(bent / FIST_DEGREES[i]! - clip[6 + i]!))),
  };
};

'''+s[i:]
i=s.index('const seen = new Map'); 
s=s[:i]+'''const seen = new Map<number, Hold[]>(TYPISTS.map(([id]) => [id, []]));
const calls = new Map<number, Call[]>(CALLERS.map(([id]) => [id, []]));
beforeAll(() => {
  for (let k = 0; k < SECONDS * 30; k++) {
    stage.views.update(1 / 30);
    if (k <= 45 || k % 24 !== 0) continue;
    for (const [id, all] of seen) all.push(holdOf(id));
    for (const [id, all] of calls) all.push(callOf(id, (k + 1) / 30));
  }
}, 60_000);
const of = <K extends keyof Hold>(id: number, k: K): Hold[K][] => seen.get(id)!.map((h) => h[k]);

describe("the phone in the hand (G-2032)", () => {
  it("has a figure of each clip", () => {
    for (const [id, , does] of WHO) expect(activityFrame(stage.views.rigOf(id)!, "phone", 0)!.head.asArray()).toEqual(sampleBody(CLIPS[does], figureSeed(stage.views.rigOf(id)!) * CLIPS[does].cycle, true).head.asArray());
  });

  it.each(TYPISTS)("%i, %s, who types: goes into neither the hand that holds it nor the head", (id, cast) => {
    // The child's small hand takes the same phone: its palm goes into the edge a little. Before: 6 mm (through half of the phone) for everyone.
    expect(Math.max(...of(id, "deep"))).toBeLessThan(cast === "hina" ? 2.1 : 1);
    expect(Math.max(...of(id, "head"))).toBeLessThan(0);
    expect(Math.max(...of(id, "knuckle"))).toBeLessThan(-6);
    // The other hand comes by in the clip: it may cross the phone now and then.
    expect(of(id, "left").filter((d) => d > 0).length).toBeLessThanOrEqual(9);
  });

  it.each(TYPISTS)("%i, %s, who types: it lies on the fingers, the thumb over its screen", (id) => {
    expect(Math.max(...of(id, "off").flatMap((o) => o.slice(0, 4)))).toBeLessThan(2.5);
    expect(Math.min(...of(id, "over"))).toBeGreaterThan(1.5);
    expect(Math.max(...of(id, "over"))).toBeLessThan(19);
    expect(Math.max(...of(id, "aside"))).toBeLessThan(4);
    expect(of(id, "eyes").reduce((a, b) => a + b) / seen.get(id)!.length).toBeGreaterThan(0.6);
  });

  it.each(CALLERS)("%i, %s, who %s: the phone and the fingers are as before", (id, _, __, spot) => {
    const all = calls.get(id)!;
    expect(all.length).toBeGreaterThan(40);
    for (const { at, turn, fingers } of all) {
      expect(Vector3.Distance(at, new Vector3(...spot))).toBeLessThan(0.2);
      turn.forEach((way, i) => expect(Vector3.Distance(way, new Vector3(...CALL_TURN[i]!))).toBeLessThan(0.01));
      expect(fingers).toBeLessThan(0.02);
    }
  });

  it("keeps the thumb's movement as far as the screen while typing", () => {
    expect(Math.min(...of(1, "root"))).toBeLessThan(0.1);
    expect(Math.max(...of(1, "root"))).toBeCloseTo(0.5, 2);
  });
});
'''
open(f,'w').write(s)

f='/home/user/SpinalTap/.claude/worktrees/postacie-drobne/packages/engine/test/finger-pose.test.ts'
s=open(f).read()
r('''the thumb's movement kept between two bends, under a hold"''','''the thumb's root bent no further than it allows, under a hold"''')
i=s.index('    const round = (thumb'); j=s.index('    // What the arm goes by, and what the hand')
s=s[:i]+'''    const round = (thumb: number, w = 1) => gripFlat(rig, { fingers: [0.7, 0.1, 0.8, 0.3], thumb }, w);
    round(0.1);
    near(drawn(), [...CLIP.slice(0, 6), 0.1, CLIP[7]!, 0.7, 0.1, 0.8, 0.3]);
    round(0.9);
    expect(drawn()[6]).toBeCloseTo(CLIP[6]!, 9);
    round(0.05, 0.25);
    near(drawn().slice(6), [0.2, 0.2, 0.4, 0.325, 0.575, 0.525]);
'''+s[j:]
r('''    round([0, 0.1]);
''','''    round(0.1);
''')
open(f,'w').write(s)
f='/home/user/SpinalTap/.claude/worktrees/postacie-drobne/packages/engine/test/hats-in-view.test.ts'
s=open(f).read()
r('''    scan(views, new ScanHighlight());
    expect(hats(views).map((m) => m.renderOverlay)).toEqual([true]);
''','''    const lights = scan(views, new ScanHighlight());
    expect(hats(views).map((m) => m.renderOverlay)).toEqual([true]);
    // And the figure under it.
    const { meshes } = views.rigOf(WHO)!;
    expect(meshes.length).toBeGreaterThan(5);
    for (const m of meshes) {
      expect(lights, m.name).toContain(m);
      expect(m.renderOverlay, m.name).toBe(true);
    }
''')
open(f,'w').write(s)
