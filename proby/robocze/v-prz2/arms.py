import json,math,sys
def rd(f):
    d={}
    for l in open(f):
        o=json.loads(l); d[(o['full'],o['who'],o['sp'],round(o['t'],3))]=o
    return d
def u(a,b):
    v=[b[i]-a[i] for i in range(3)]; n=math.sqrt(sum(x*x for x in v)); return [x/n for x in v]
def ang(a,b): return math.degrees(math.acos(max(-1,min(1,sum(x*y for x,y in zip(a,b))))))
def qa(a,b): return math.degrees(2*math.acos(min(1,abs(sum(x*y for x,y in zip(a,b))))))
A,B=rd(sys.argv[1]),rd(sys.argv[2])
for key in sorted({k[:3] for k in B},key=str):
    R={}
    for k in B:
        if k[:3]!=key or k not in A: continue
        p,q=A[k]['pos'],B[k]['pos']
        g=lambda n,v: R.setdefault(n,[]).append((v,k[3]))
        for s in 'LR':
            n=[x for x in p if x.startswith(s+'_')]
            U,Lo,H=f'{s}_UpperArm',f'{s}_LowerArm',f'{s}_Hand'
            g('ramie '+s,ang(u(p[U],p[Lo]),u(q[U],q[Lo]))); g('przedr '+s,ang(u(p[Lo],p[H]),u(q[Lo],q[H])))
            g('dlon cm '+s,100*math.dist(p[H],q[H]))
            e=lambda P: 180-ang(u(P[U],P[Lo]),u(P[Lo],P[H]))
            g('lokiec '+s,abs(e(p)-e(q)))
        for j in ('armL','armR','elbowL','elbowR','wristL','wristR'): g('wezel '+j,qa(A[k]['q'][j],B[k]['q'][j]))
        g('tulow',ang(u(p['C_Hips'],p['C_Head']),u(q['C_Hips'],q['C_Head'])))
    print(key,'; '.join(f'{n} {max(v)[0]:.0f}@{max(v)[1]:.2f}' for n,v in R.items()), '| dol',round(min(A[k]['low'] for k in A if k[:3]==key),3),round(min(B[k]['low'] for k in B if k[:3]==key),3),'| skok',round(max(A[k]['d'] for k in A if k[:3]==key and k[3]>.02),3),round(max(B[k]['d'] for k in B if k[:3]==key and k[3]>.02),3))
