import re
src=open('tex2.py').read().split("            g=a.reshape")[0].replace("'mori.vrm']","'mori.vrm','kurosawa.vrm','base-female.vrm']")
src=src.replace("    for m in j['materials']:","    for m in j['materials']:",1)
ns={}; A={}
code=src+"            A.setdefault(u,a)\n"
exec(code,{'A':A})
def cell(a,y,x): 
    c=a[y*16:(y+1)*16,x*16:(x+1)*16].reshape(-1,3); return c.mean(0),c.std(0).max()
import itertools
us=[u for u in A if u not in('seki.vrm',)]
print(us)
res=[]
for y in range(64):
    for x in range(64):
        cs=[cell(A[u],y,x) for u in us]
        if max(c[1] for c in cs)<4: res.append((min(c[0].sum() for c in cs),x,y,[tuple(c[0].round().astype(int)) for c in cs]))
res.sort(reverse=True,key=lambda r:r[0])
for r in res[:14]: print('%.3f %.3f'%((r[1]+.5)/64,(r[2]+.5)/64),r[0],[list(map(int,c)) for c in r[3]])
for p in [(.475,.05),(.508,.07)]: print(p,[list(map(int,cell(A[u],int(p[1]*64),int(p[0]*64))[0])) for u in us])
