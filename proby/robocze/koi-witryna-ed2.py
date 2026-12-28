p="packages/engine/src/npr/koi-pond.ts"
s=open(p).read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
r("  day: 0.65,\n","""  day: 0.65,
  /** A carp's size, its outline's units in metres: the least, and up to how much more. */
  carp: [1.65, 0.9],
  /** How far past the pane's edge a carp's middle goes before it comes in at the other one (m): out of sight, tail and all. */
  past: 0.8,
""")
r("float lap = size.x + 1.6;","float lap = size.x + ${f(2 * POND.past)};")
r("float big = 1.65 + 0.9 * roll;","float big = ${f(POND.carp[0])} + ${f(POND.carp[1])} * roll;")
open(p,"w").write(s)
