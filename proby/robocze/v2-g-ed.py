S='/tmp/claude-0/s/999399459739/scratchpad'
p=S+'/v2-g-klin.ts'; s=open(p).read()
i=s.find('  for (const gap of [0.62'); j=s.find('  void input;')
if i>=0: s=s[:i]+s[j:]
s=s.replace('  void input;','''  for (const gap of [0.62, 0.66, 0.7, 0.74]) for (const type of ["hebi_brawler", "hebi_thug"]) { const c = besideCar(3); c.wall([c.half.x + gap, c.half.x + gap + 0.4], [-4, 4]); c.stand(c.half.x + gap / 2, -c.half.z - 1.5); for (let i = 0; i < 200 && c.local(c.sim.player()!.position as never).fwd < 0; i++) c.sim.step(input({ moveZ: 1 } as never)); const l = c.local(c.sim.player()!.position as never); graj(`weszla sama w ${gap} (fwd ${l.fwd.toFixed(2)}, od auta ${(Math.abs(l.lat) - c.half.x).toFixed(3)})`, c.sim, type, c.at(c.half.x + gap / 2, -9), 3); }
  void input;''',1).replace('of [3, 5]) {','of [3]) {')
open(p,'w').write(s)
p=S+'/v2-g-k2.sh'; s=open(p).read().replace('V_LV=5 ','V_LV=3 '); open(p,'w').write(s)
p=S+'/v2-g-jam.ts'; s=open(p).read(); print('V_LV' in s)
