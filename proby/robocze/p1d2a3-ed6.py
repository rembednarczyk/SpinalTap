p='packages/engine/src/npr/neon-look.ts'; s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a); s=s.replace(a,b)
r('plum: "#46284a", brushed: "#2d3d4c",','plum: "#4c2c45", brushed: "#0d3a4e", shade: [0.14, 0.3],')
r('shadows to plum, a grey one is `brushed`, or','shadows to plum, a grey one goes over to `brushed` in its shade (between these brightnesses), or')
r('mix(${hueOf(L.house.brushed)}, ${hueOf(L.house.slate)}, cold);','mix(${hueOf(L.house.brushed)}, ${hueOf(L.house.slate)}, max(cold, smoothstep(${L.house.shade.map(f).join(", ")}, seen0)));')
open(p,'w').write(s)
