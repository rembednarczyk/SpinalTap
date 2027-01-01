p='packages/engine/src/renderer/clips/cut-blow.ts'; s=open(p,encoding='utf-8').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
r('speed: number, low: boolean): "now" | "on" | "legs" | null => {','speed: number, low: boolean): "now" | "on" | "legs" | "thrown" | null => {')
r('  if (inLandingRoll(rig) && !landsInRoll(rig)) return null;\n','''  // But a kick begun as it lands takes the body out of it some frames after it has gone over to that: the head went 28 cm aside in one.
  if (inLandingRoll(rig) && !landsInRoll(rig)) return rig.swing?.move === "kick" && !s.cut ? "thrown" : null;
''')
r('(begun || speed < STANDS ||','(begun || turn === "thrown" || speed < STANDS ||')
r('''    const jumps = (): boolean => {
''','''    const jumps = (): boolean => {
      if (turn === "thrown") return HEAD_HIPS.some((i) => apart(now!, shown, i) > ROLL_IN * dt);
''')
r('if (s.seen && fade !== null && !squat && (turn === null || turn === "now" ||','if (s.seen && fade !== null && !squat && (turn === null || turn === "now" || turn === "thrown" ||')
r('until: begun ? Math.max(readyIn(sw, quick), dt) : Infinity,','until: begun ? Math.max(readyIn(sw, quick), dt) : turn === "thrown" && sw!.elapsed < sw!.windup ? Math.max(sw!.windup - sw!.elapsed, dt) : Infinity,')
open(p,'w',encoding='utf-8').write(s)
