p='packages/engine/src/renderer/clips/death-feet.ts';s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:70]); s=s.replace(a,b)
i=s.index("/** From when to when (s) the hips of one crouched go down over the knee"); j=s.index("/** How much of the way left to the ground it is brought down meanwhile")
s=s[:i]+'''/** The hips of one crouched that goes over its knees or aside are down so long after it died (s), at one pace: they hung for a quarter of a second and dropped in the next. */
const SINKS = 0.5;
/** Has them as high as that, from `high` (m) as it died to as it lies at last. */
export const sinkEvenly = (rig: CharacterRig, high: number, lies: Lies, t: number): void => {
  if (t < SINKS) rig.body.position.y += high + (lies.hips - high) * smooth(t / SINKS) - liesAt(rig).hips;
};

'''+s[j:]
r('(t - SINKS[1] + 0.1) / 0.1','(t - SINKS + 0.1) / 0.1')
r('goes: 2.4,','goes: 1.7,')
open(p,'w').write(s)
p='packages/engine/src/renderer/clips/death-clips.ts';s=open(p).read()
r(' toppleDown,','')
r('  if (lies && died?.crouched && kneels) sinkEvenly(rig, died.high, lies, died.last, rig.dying);\n','')
r('  if (lies && died?.crouched && aside) toppleDown(rig, died.high, lies, rig.dying);','  if (lies && died?.crouched && (aside || kneels)) sinkEvenly(rig, died.high, lies, rig.dying);')
r('''  const [pace, long] = at && fall.kneels ? [SINKS, SINKING] : at && fall.way === "side" ? [TOPPLES.pace, TOPPLES.long] : [1, 0];
''','''  const [pace, long] = !at ? [1, 0] : PACES[fall.way as keyof typeof PACES];
''')
i=s.index("/** One crouched goes down over its knees at this pace"); j=s.index("/** Seconds into its clip a figure is, so long after its death. */")
s=s[:i]+'''/** One crouched goes by its clip at this pace for so long (s), over its knees, aside and back: it is a short way down, and it was there in a fifth of a second. */
const PACES = { crouch: [0.5, 0.4], side: [0.65, 0.65], crouchFront: [0.75, 0.6] } as const;
/** ... aside from this second of its clip on, as the trunk begins to lean. */
const TOPPLES = 1.05;
'''+s[j:]
r('TOPPLES.from','TOPPLES')
open(p,'w').write(s)
