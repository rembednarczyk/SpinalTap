B='/home/user/SpinalTap/.claude/worktrees/lampiony/packages/engine/test/'
def sub(f,prs):
    s=open(B+f).read()
    for a,b in prs:
        assert s.count(a)==1,(f,a,s.count(a)); s=s.replace(a,b)
    open(B+f,'w').write(s)
sub('lantern-look.test.ts',[
("larger about its own middle and as much dimmer, its frame spread over its pixel\"","larger about its own middle and as much dimmer, one even light over its body and its cap\""),
("""toBeCloseTo((p[k]! - at[k]!) * c.swell + n[k]!""","""toBeCloseTo((p[k]! - at[k]!) * c.swell * 1.15 + n[k]!"""),
("toBeCloseTo((-LANTERN.high / 2) * out[16]!.swell - 0.004","toBeCloseTo((-LANTERN.high / 2) * out[16]!.swell * 1.15 - 0.004"),
("""    // A frame at 8% of the pane stands sharp close by; from 100 m the pane goes softly dark towards its rim.
""","""    // A frame at 6% of the pane stands sharp close by; from 35 m there is none, nor a heart: one light all over the pane.
"""),
("""    expect(rim(0.001)[0]).toBeCloseTo(0, 3);
""","""    expect(rim(0.001)[0]).toBeLessThan(0.15);
"""),
("""    expect(rim(0.6)[0]).toBeGreaterThan(0.15);
    expect(rim(0.6)[2]! - rim(0.6)[0]!).toBeLessThan(0.45);
""","""    for (const x of rim(0.22)) expect(x).toBeCloseTo(1, 6);
"""),
("""    for (const uv of [[0.05, 0.5], [0.95, 0.5], [0.5, 0.05], [0.5, 0.95]]) expect(sum(light(uv)), `${uv}`).toBeCloseTo(0, 6);
""","""    // The frame: an eighth of its colour, its own light.
    for (const uv of [[0.04, 0.5], [0.96, 0.5], [0.5, 0.04], [0.5, 0.96]]) light(uv).forEach((v, k) => expect(v / red[k]!, `${uv}`).toBeCloseTo(0.12, 3));
"""),
("""    // The heart: over a third of the way from its colour to cream; the rest its colour, half as bright.
""","""    // The heart: a fifth of the way from vermilion to cream, or it would go coral; the rest its colour, less bright.
"""),
("toBeLessThan(sum(mid!) * 0.6)","toBeLessThan(sum(mid!) * 0.75)"),
("a third of its light at night\"","half of its light at night\""),
("toBeLessThan(sum(night) * 0.12)","toBeLessThan(sum(night) * 0.25)"),
])
