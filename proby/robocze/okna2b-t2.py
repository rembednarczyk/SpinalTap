f='packages/ui/test/pad-rows.test.tsx'
s=open(f).read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
r('"goes over to the other where its own has nothing within reach"','"goes on in its own, however far aside, and over to the other only from its end"')
r('expect(go("cell", "down")).toBe("legs");','expect(go("cell", "down")).toBe("sort");')
r('toEqual(["$a", "a2", "$b"])','toEqual(["$a", "a2", "end"])')
r('expect([go("line", "down"), go("next", "up")]).toEqual(["next", "line"]);','expect(go("line", "down")).toBe("next");')
open(f,'w').write(s)
f='packages/sim/test/vehicle-exit-prompt.test.ts'
s=open(f).read()
r('straight off a side, or up to it','slantwise off a side, or up to it')
r('{ x: 3.5, z: 0 }];','{ x: 3.5, z: 0.9 }];')
open(f,'w').write(s)
