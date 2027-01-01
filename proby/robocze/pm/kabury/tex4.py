src=open('tex2.py').read().split("            g=a.reshape")[0].replace("['seki.vrm','ganger.vrm'","['ganger.vrm'")
A={}; exec(src+"            A.setdefault(u,a)\n",{'A':A})
def L(c):
    r=[(x/255/12.92 if x/255<=.04045 else ((x/255+.055)/1.055)**2.4) for x in c]; Y=.2126*r[0]+.7152*r[1]+.0722*r[2]; return 116*Y**(1/3)-16 if Y>.0089 else 903.3*Y
us=list(A); print(us)
def cell(a,y,x): c=a[y*16:(y+1)*16,x*16:(x+1)*16].reshape(-1,3); return c.mean(0),c.std(0).max()
for p in [(.18,.68),(.164,.492),(.475,.05),(.008,.02)]: print(p,[(round(L(cell(A[u],int(p[1]*64),int(p[0]*64))[0]),1),list(map(int,cell(A[u],int(p[1]*64),int(p[0]*64))[0]))) for u in us])
res=[]
for y in range(1,63):
    for x in range(1,63):
        cs=[cell(A[u],y,x) for u in us]
        if max(c[1] for c in cs)<4: res.append((L(cs[0][0]),x,y,[(round(L(c[0]),1),list(map(int,c[0]))) for c in cs]))
res.sort(key=lambda r:r[0]); last=-9
for r in res:
    if r[0]-last>1.5: print('%.3f %.3f'%((r[1]+.5)/64,(r[2]+.5)/64),r[3]); last=r[0]
