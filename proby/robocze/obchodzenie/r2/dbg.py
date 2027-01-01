p='packages/sim/src/systems/ai/round-cars.ts'
s=open(p).read()
a="  // With a car on the steering's step from every corner too, the way"
s=s.replace("  if (to === last && open(from, last)) return to;\n", "").replace(a,"  (globalThis as any).__rc?.push([{raw: 'S' + (shut?1:0) + ':' + (gap?.ways.length ?? '-')}, {raw: cars.map((c) => c.gap(from).toFixed(3) + ',' + c.gap(last).toFixed(3)).join('|')}, {raw: (gap?.ways ?? []).map((w) => offPiece(from, w, last).toFixed(3)).join('|')}, ...[firstPiece(from, goal || shut ? corners : [...corners, last], last, open, onward, stand)].flatMap((w) => [{raw:'W'}, w?.x, w?.z]), {raw:'O'}, ...corners.filter((p) => open(p, last)).flatMap((p) => [p.x - last.x, p.z - last.z].map((v) => ({raw: +v.toFixed(2)}))), {raw: 'F'}, ...corners.filter((p) => open(from, p)).flatMap((p) => [p.x - last.x, p.z - last.z].map((v) => ({raw: +v.toFixed(2)})))]);\n"+a)
open(p,'w').write(s)
