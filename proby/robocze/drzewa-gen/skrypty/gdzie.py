import json,glob,math
T=[]
for f in glob.glob('/home/user/SpinalTap/.claude/worktrees/drzewa/packages/app/public/map/*.props.json'):
    for ch,k in json.load(open(f))['props'].items():
        a=k.get('tree',[])
        for i in range(0,len(a),5): T.append((a[i],a[i+1],a[i+2],a[i+4],ch))
print(len(T),[t for t in T if abs(t[0]-316)<.2 and abs(t[2]+79.9)<.2])
def h(x,z):
    v=math.sin(math.floor(x*10+.5)*12.9898+math.floor(z*10+.5)*78.233)*43758.5453; return v-math.floor(v)
L=[t for t in T if h(t[0],t[2])>=.35]; print('liściaste',len(L))
sp=lambda v:(v-0xf580)%5 if v>=0xf580 else 3+(v-0xf400)%2 if v>=0xf400 else v%3
for cx,cz,n in [(150,-120,'plac'),(302,-80,'klinika')]:
    c=sorted(L,key=lambda t:math.hypot(t[0]-cx,t[2]-cz))[:14]; print(n,[(t[0],t[1],t[2],sp(t[3])) for t in c])
print('dęby',[(t[0],t[1],t[2]) for t in L if sp(t[3])==3][:12]); print('topole',[(t[0],t[1],t[2]) for t in L if sp(t[3])==4][:6])
# gęste miejsca do 500 m
best=sorted(((sum(math.hypot(t[0]-u[0],t[2]-u[2])<22 for u in L),t[:3]) for t in L if abs(t[0])<450 and abs(t[2])<300),reverse=True)[:12]; print(best)
