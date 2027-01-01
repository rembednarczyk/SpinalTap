exec(open('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ed.py').read().split("N='packages")[0])
N='packages/engine/src/npr/'
ed(N+'koi-pond.ts',[("gain: 0.35, pale: 0.25","gain: 0.6, pale: 0.35")])
ed(N+'neon-field.ts',[("venue: [0, 5],","venue: [0, 4.4],")])
ed(N+'wet-mirror.ts',[
 ("dark: 0.5, more: 0.62 },","dark: 0.55, more: 0.55 },"),("  lit: 0.84,","  lit: 0.76,"),
 ("  /** And over whatever is mirrored so many times that light in the brightest of the brush's bands, from and to which roll on: faint strokes across the whole street, whose middle mirrors but dark walls and the sky. */\n  faint: { more: 1.5, from: [0.5, 0.72] },",
  "  /** And where what is mirrored is darker so many times that light in thin streaks towards the eye, so many to a radian and so long (1/m), from and to which roll on: faint ones over the whole street, whose middle mirrors but dark walls and the sky. */\n  faint: { more: 2, many: 24, long: 0.16, from: [0.45, 0.8] },"),
 ("  light += air * ${f(L.faint.more)} * smoothstep(${L.faint.from.map(f).join(\", \")}, roll);\n",
  "  light = max(light, air * ${f(L.faint.more)} * smoothstep(${L.faint.from.map(f).join(\", \")}, wetNoise(vec2(atan(look.y, look.x) * ${f(L.faint.many)}, away * ${f(L.faint.long)})) * (0.7 + 0.6 * roll)));\n"),
])
