import numpy as np,os,json
B='/tmp/claude-0/s/999399459739/scratchpad/v-schody3d/'
C=['x','y','z','yaw','vx','vy','vz','s','v','aside','route']
for f in sorted(os.listdir(B+'slad-po')):
    if not f.endswith('.bin'): continue
    a,b=[np.fromfile(B+d+'/'+f).reshape(-1,14) for d in('slad-przed','slad-po')]
    if a.shape!=b.shape or not (a[:,:3]==b[:,:3]).all(): print(f,'INNY UKLAD',a.shape,b.shape); continue
    if (a==b).all(): print(f,'bez zmian'); continue
    for k,n in((0,'pojazd'),(1,'cialo')):
        m=a[:,1]==k; d=np.abs(a[m,3:]-b[m,3:]); w=d.max(0); 
        if d.max()==0: continue
        rows=np.where(d.max(1)>0)[0]; A=a[m][rows]
        print(f,n,'wierszy',len(rows),'z',m.sum(),{c:float('%.4g'%x) for c,x in zip(C,w) if x>0},'id',len(set(A[:,2])),'x',A[:,3].min().round(1),A[:,3].max().round(1),'z',A[:,5].min().round(1),A[:,5].max().round(1),'|dy|>0.01:',(d[:,1]>0.01).sum())
def walk(p,q,path,out):
    if type(p)!=type(q) and not(isinstance(p,(int,float)) and isinstance(q,(int,float))): out.append((path,p,q)); return
    if isinstance(p,dict):
        for k in set(p)|set(q): walk(p.get(k),q.get(k),path+'.'+k,out)
    elif isinstance(p,list):
        if len(p)!=len(q): out.append((path+'#',len(p),len(q)))
        for i,(x,y) in enumerate(zip(p,q)): walk(x,y,path+('[]' if len(p)>4 else f'[{i}]'),out)
    elif p!=q: out.append((path,p,q))
for f in('far','noway'):
    from collections import defaultdict
    D=defaultdict(lambda:[0,0,None]); 
    A,Z=[open(B+d+'/'+f+'.jsonl') for d in('slad-przed','slad-po')]
    n=0
    for i,(l,m) in enumerate(zip(A,Z)):
        n+=1
        if l==m: continue
        o=[]; walk(json.loads(l),json.loads(m),'',o)
        for p,x,y in o:
            e=D[p]; e[0]+=1; e[2]=e[2] or (i+1,x,y)
            if isinstance(x,(int,float)) and isinstance(y,(int,float)): e[1]=max(e[1],abs(x-y))
            else: e[1]=e[1] or 'typ'
    print(f,'krokow',n); [print('  ',k,v) for k,v in sorted(D.items())]
