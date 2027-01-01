p='packages/sim/src/content/traffic-net.ts'
s=open(p).read()
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:60]); s=s.replace(a,b)
rep('''from the point where a street of the network ends on it to its end, where the next street of the line goes on (Rondo
 * Cybulskiego: Mełgiewska in at its western point, out east at its southern). A street carries them all along but for a''','''from the point where the street they come in by ends on it to the one where the street they go out by starts (Rondo
 * Cybulskiego: Mełgiewska in at its western point, out east at its southern); that street carries them on however short it
 * is (Lwowska, 47 m to the map's edge, G-1638). Any other carries them all along but for a''')
rep('''  if (TROLLEY_RINGS.has(c.name)) {
    const k = pts.findIndex((p, i) => i < pts.length - 1 && lines.some((q) => meets(p, q.points[q.points.length - 1]!)));
    return k < 0 ? null : pts.slice(k);
  }
  if (!TROLLEY_STREETS.has(c.name) || len < MIN_TROLLEY) return null;
''','''  const ring = TROLLEY_RINGS.get(c.name);
  if (ring) {
    const k = pts.findIndex((p) => lines.some((q) => q.name === ring.from && meets(p, q.points[q.points.length - 1]!)));
    const out = pts.findIndex((p, i) => i > k && lines.some((q) => q.name === ring.to && meets(p, q.points[0]!)));
    return k < 0 || out < 0 ? null : pts.slice(k, out + 1);
  }
  if (!TROLLEY_STREETS.has(c.name)) return null;
  if (len < MIN_TROLLEY) return all.some((q) => TROLLEY_RINGS.get(q.name)?.to === c.name && q.points.some((p) => meets(p, pts[0]!))) ? pts : null;
''')
rep('''    // A whole street's line has a trolleybus at least. One along part of it (a roundabout, the way off a stub) by its own
''','''    // A whole street's line has a trolleybus at least. One along part of it or a stub (a roundabout, the way off it) by its own
''')
rep("const own = line === c.points ? Math","const own = trolley && line === c.points ? Math")
open(p,'w').write(s)
p='packages/sim/src/content/traffic-merges.ts'
s=open(p).read()
rep('''const TURN_RADIUS = 4;
''','''const TURN_RADIUS = 4;
/** A trolleybus's turn bends no tighter than this (m): a 12 m bus's own circle, 10.5-12 m at its front corner. */
const TROLLEY_TURN_RADIUS = 8;
''')
rep('''  for (const [cut, along] of TURN_TRIES) {
''','''  const radius = r.use === "trolley" ? TROLLEY_TURN_RADIUS : TURN_RADIUS;
  for (const [cut, along] of TURN_TRIES) {
''')
rep("tightest(arc) >= TURN_RADIUS","tightest(arc) >= radius")
rep("Is a car's way along","Is a vehicle's way along")
rep('''into, turned into the nearest one it can (`turnArc`), two side by side into one where there is no other. The trolleybuses
 * turn nowhere their wires do not.
''','''into, turned into the nearest one it can (`turnArc`), two side by side into one where there is no other. A trolleybus turns
 * so only into another trolleybus line: Aleja Tysiąclecia's westbound one, on batteries (plan §6), ended on Lubartowska's
 * northbound lanes, under its wires again, and the first of it stood there in the cars' way (G-2326).
''')
rep("Then each car lane's end still left","Then each lane's end still left")
rep('''if (out[i]!.then || routes[i]!.use !== "cars") continue;''','''if (out[i]!.then) continue;''')
open(p,'w').write(s)
