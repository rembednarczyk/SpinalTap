import sys,re,math,json
f,a,b=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]); prev=None
for l in open(f):
    if l[0]!='"': continue
    l=json.loads(l); m=re.match(r't([\d.]+) (\S) (\w+) ([\d.]+)/\S+ \((-?[\d.]+),(-?[\d.]+)\) y(-?[\d.]+) v(-?[\d.]+) in (\S+)',l)
    t,L,st,s,x,z,y,v=m.group(1,2,3,4,5,6,7,8); t,s,x,z,y,v=map(float,(t,s,x,z,y,v)); bok=re.search(r'bok(\S+)',l).group(1)
    if prev and a<=t<=b:
        dt=t-prev[0] or .1; dx,dz=x-prev[1],z-prev[2]; head=math.atan2(dx,dz); ym=(y+prev[3])/2
        w=lambda q:math.atan2(math.sin(q),math.cos(q))
        print(f"t{t} {L} s{s} ({x},{z}) v{v:.1f} in {m.group(9)} bok {bok} rate {w(y-prev[3])/dt:.2f} slip {w(head-ym):.2f}")
    prev=(t,x,z,y)
