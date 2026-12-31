import sys
root=sys.argv[1]
p=root+'/tools/animations/src/porownaj/takes.ts'
s=open(p).read()
s=s.rstrip(); assert s.endswith('];')
s=s[:-2]+'''  { name: "oz-krawedz", before: 1.5, seconds: 1.3, doing: (t) => (t < 0 ? { speed: 5 } : t < 0.7 ? { speed: 3.3, crouch: 1, moves: { roll: t } as never } : { speed: 3.3, crouch: Math.max(0, 1 - (t - 0.7) / 0.22), air: -20 * (t - 0.7) }), source: () => null },
  { name: "oz-chod", before: 1.5, seconds: 1.3, doing: (t) => (t < 0 ? { speed: 5 } : t < 0.45 ? { speed: 3.3, crouch: 1, moves: { roll: t } as never } : { speed: 2, crouch: 1 }), source: () => null },
  { name: "oz-zawrot", before: 1.5, seconds: 1.4, doing: (t) => { const c = (a: number, k: number) => ({ crouch: Math.min(1, Math.max(0, k)), ...(a > 0 ? { cover: { amount: a, lateral: 0, low: true } } : {}) }); return t < 0 ? {} : t < 0.375 ? c(t / 0.5 + 1e-3, t / 0.3) : c(0.75 - (t - 0.375) / 0.4, 1 - (t - 0.375) / 0.3); }, source: () => null },
  { name: "oz-znika", before: 3, seconds: 1.4, doing: (t) => (t < -2 ? {} : t < 0.3 ? { cover: { amount: Math.min(1, (t + 2.01) / 0.5), lateral: 0, low: true } } : {}), source: () => null },
  { name: "oz-chwyt", before: 3, seconds: 1.4, doing: (t) => (t < -2 ? {} : t < 0.3 ? { crouch: 1, cover: { amount: Math.min(1, (t + 2.01) / 0.5), lateral: 0, low: true } } : { grab: "hold" }), source: () => null },
];
'''
open(p,'w').write(s)
p=root+'/tools/animations/src/porownaj/film/shots.ts'
s=open(p).read()
i=s.index('export const CAST_SHOTS'); j=s.index('];',i)
s=s[:i]+'''export const CAST_SHOTS: readonly Shot[] = ([["oz-krawedz", undefined, "przewrót, zejście z krawędzi, 3 razy wolniej", 0.4, 0.9], ["oz-chod", undefined, "przewrót przerwany do chodu, 3 razy wolniej", 0.2, 0.9], ["oz-zawrot", "ganger", "zawrót w wejściu za osłonę, 3 razy wolniej", 0, 1.1], ["oz-znika", "ganger", "osłona znika, 3 razy wolniej", 0.1, 1], ["oz-chwyt", "ganger", "chwyt w osłonie, 3 razy wolniej", 0.1, 1]] as const).map(([take, who, name, from, seconds]) => ({ take, ...(who ? { who } : {}), name, from, seconds, slow: 3, camera: { from: [3.8, 1.2, 1.2], to: [0, 0.8, 0], fov: 0.62 } as const, close: true as const }));
'''.rstrip()+s[j+2:]
open(p,'w').write(s)
