exec(open('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ed.py').read().split("N='packages")[0])
import re
N='packages/engine/src/npr/';T='packages/engine/test/'
ed(N+'koi-pond.ts',[("how much more light its water gives there, for the panes seen edge on are darker than the bar's light was, and how much of its colour it loses: at full it outshone the bar. */","how much of its light its water gives there and how much of its colour it loses: at full it outshone the bar. */"),("gain: 0.1, pale","gives: 0.8, pale")])
ed(N+'neon-field.ts',[("venue: 5, shop: 2.4","venue: 3.8, shop: 2.4")])
ed(N+'wet-mirror.ts',[
 ("* (1.0 + ${f(POND.street.gain)} * pond);","* mix(1.0, ${f(POND.street.gives)}, pond);"),
 ("and from and to how far off what is mirrored stands (m): faint ones over the middle of the street, which mirrors but far walls and the sky. Before a front they would fill the dark between its panes. */","from and to how far off what is mirrored stands (m), and from and to how far from the eye they go out (m): faint ones over the middle of the street, which mirrors but far walls and the sky. Before a front they would fill the dark between its panes, and far off the street has enough to mirror. */"),
 ("past: [6, 12] },","past: [6, 12], far: [10, 26] },"),
 (", hit) * smoothstep(",", hit) * (1.0 - smoothstep(${L.faint.far.map(f).join(\", \")}, away)) * smoothstep("),
])
ed(T+'koi-pond.test.ts',[("gain, pale }","gives, pale }"),("expect([gain, pale]).toEqual([0.1, 0.35]);","expect([gives, pale]).toEqual([0.8, 0.35]);"),("shines 1.1 times as bright in the puddles under the windows by night, as it is by day, and no brighter beside them","shines 0.8 times as bright in the puddles under the windows by night, as it is by day, and as bright beside them"),("toBeCloseTo(1 + gain, 2)","toBeCloseTo(gives, 2)"),("toBeCloseTo(1 + gain / 2, 2)","toBeCloseTo((1 + gives) / 2, 2)")])
ed(T+'wet-light.test.ts',[("venue: 5, shop","venue: 3.8, shop"),("power: 3 / 5 /","power: 3 / 3.8 /")])
ed(T+'wet-trace.test.ts',[
 ("const wall = (color: P3, night = 1, grid = true, z = 30)","const wall = (color: P3, night = 1, grid = true, z = 50)"),
 ("return 3.5 * ease(0.45","return 3.5 * (1 - ease(10, 26, away)) * ease(0.45"),
 ("[0.2 + 0.0068 * i, 0.3 + 0.0014 * ((i * 17) % 90)] as const","[0.2 + 0.0068 * i, 0.27 + 0.0021 * ((i * 17) % 90)] as const"),
])
s=open(S:='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/mut.py').read()
s=s.replace("rod: 1.2','5','2.5','15'","rod: 1.2','3.8','1.9','11'").replace("num('akwarium w bruku: ile jaśniej','koi-pond.ts','gain: §, pale','0.1','0.05','0.3'","num('akwarium w bruku: ile światła','koi-pond.ts','gives: §, pale','0.8','0.4','1.6'")
s=s.replace("m('smugi środka: także","num('smugi środka: gasną od',W,'12], far: [§, 26]','10','5','20','wet-trace')\nnum('smugi środka: gasną do',W,'12], far: [10, §]','26','14','78','wet-trace')\nm('smugi środka: także")
open(S,'w').write(s)
