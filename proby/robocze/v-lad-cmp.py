import sys
def rd(f): return {tuple(l.split('|')[:6]):l.strip().split('|')[6:] for l in open(f)}
a,b=rd(sys.argv[1]),rd(sys.argv[2]); n=g=0; mx={}
rows=[]
for k,y in b.items():
    x=a.get(k)
    if not x: continue
    n+=1; d=float(y[0])-float(x[0]); q=(k[0],k[1],k[2],k[4]); m=mx.setdefault(q,[0,0,0,0]); m[0]=max(m[0],float(x[0])); 
    if float(y[0])>m[1]: m[1]=float(y[0]); m[2]=k[5]
    m[3]=min(m[3],float(y[2]))
    if d>.005 or float(y[2])<float(x[2])-.01: g+=1; rows.append((d,k,x,y))
print('n',n,'gorsze',g)
for r in sorted(rows,key=lambda r:-r[0])[:int(sys.argv[3]) if len(sys.argv)>3 else 25]: print(f'{r[0]:+.3f}',*r[1],'main',r[2],'zm',r[3])
print('maks');
for q,m in mx.items():
    print(*q,f'main {m[0]:.3f} zm {m[1]:.3f} @{m[2]} dol {m[3]:.3f}')
