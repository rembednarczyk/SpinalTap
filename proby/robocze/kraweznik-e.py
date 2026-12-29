import re
p='/tmp/claude-0/s/999399459739/scratchpad/kraweznik-mutgen.py'; s=open(p).read()
s=s.replace("M=[]\n","M=[]\nHU=[T+'police-unit-golden.test.ts',T+'police-chase.test.ts',T+'police-pursuit.test.ts',T+'police-solids.test.ts',T+'police-turn-back.test.ts']\n")
s=s.replace("'overForSolids(u.path, u.along)',SO)","'overForSolids(u.path, u.along)',HU)")
s=s.replace("m('G-2186: podłączenie kierunku","m('G-2186: kierunek także w pościgu',G,'tessenHunts(ctx.state.domain.heat) ? null : attitude(car.q).yaw','attitude(car.q).yaw',HU)\nm('G-2186: podłączenie kierunku")
open(p,'w').write(s)
t='packages/sim/test/police-solids.test.ts'; s=open(t).read()
a='''    // Between two of the places it is read at along its side.
    expect(overAt(north(), 20, post(1.12 + 0.02, 20.2))).not.toBe(0);
'''
assert a in s
s=s.replace(a,'''    // Between two of the places it is read at, 0.2 m apart at most: along its side, across its nose.
    expect(overAt(north(), 20, post(1.12 + 0.02, 20.2))).not.toBe(0);
    for (const x of [0.93, 0.84, 0.75, 0.65]) expect(overAt(north(), 20, post(x, 20 + 2.3 + 0.1))).not.toBe(0);
''')
open(t,'w').write(s)
