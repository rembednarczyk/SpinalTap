import json,zlib,struct,math
B='/home/user/SpinalTap/.claude/worktrees/pas/data/'
def png(p):
    d=open(p,'rb').read();i=8;z=b'';
    while i<len(d):
        n,=struct.unpack('>I',d[i:i+4]);t=d[i+4:i+8];c=d[i+8:i+8+n];i+=12+n
        if t==b'IHDR': w,h,bd,ct=struct.unpack('>IIBB',c[:10])
        if t==b'IDAT': z+=c
    r=zlib.decompress(z);bpp={0:1,2:3,3:1,6:4}[ct]*bd/8;st=math.ceil(w*bpp);b=max(1,int(bpp));out=[];pv=bytearray(st);k=0
    for y in range(h):
        f=r[k];l=bytearray(r[k+1:k+1+st]);k+=1+st
        for x in range(st):
            a=l[x-b] if x>=b else 0;u=pv[x];c=pv[x-b] if x>=b else 0
            if f==1:l[x]=(l[x]+a)&255
            elif f==2:l[x]=(l[x]+u)&255
            elif f==3:l[x]=(l[x]+(a+u)//2)&255
            elif f==4:
                q=a+u-c;pa,pb,pc=abs(q-a),abs(q-u),abs(q-c);l[x]=(l[x]+(a if pa<=pb and pa<=pc else u if pb<=pc else c))&255
        out.append(l);pv=l
    return w,h,bd,ct,out
C={}
def cov(n):
    if n not in C:
        m=json.load(open(B+f'orto/{n}.cover.json'));C[n]=(m,png(B+f'orto/{n}.cover.png'))
    return C[n]
m,(w,h,bd,ct,o)=cov('niecala');print(w,h,bd,ct)
def at(n,x,z):
    m,(w,h,bd,ct,o)=cov(n);i=int((x-m['x0'])/m['step']);j=int((m['z1']-z)/m['step'])
    if not(0<=i<w and 0<=j<h): return '?'
    v=o[j][i] if bd==8 else (o[j][i*bd//8]>>(8-bd-(i*bd%8)))&((1<<bd)-1)
    if ct==0 and bd==8 and v>7: v=v
    return m['classes'][v] if v<len(m['classes']) else str(v)
S={'none':'.','green':'g','paving':'p','asphalt':'A','shadow':'s','unknown':'u','canopy':'C','canopyHard':'H'}
def cut(n,a,nn): return ''.join(S.get(at(n,a[0]+nn[0]*k*.25,a[1]+nn[1]*k*.25),'?') for k in range(-24,25))
def ax(l,s):
    p=list(zip(l[::2],l[1::2]))
    for a,b in zip(p,p[1:]):
        L=math.dist(a,b)
        if s<=L: u=((b[0]-a[0])/L,(b[1]-a[1])/L);return (a[0]+u[0]*s,a[1]+u[1]*s),(u[1],-u[0])
        s-=L
print('prawa strona dodatnia (wsch. dla osi rosnacej w z); znak co .25 m, -6..6')
A=[-187.6,160,-177,227.8,-176.8,229.8]
for s in range(44,69,2):
    c,n=ax(A,s);print('cicha z=%.0f'%c[1],cut('niecala',c,n))
D=[329.8,-270,329.4,-242.5,330.1,-206.1,330.4,-200.3,332.5,-189.8,334,-183.6]
for s in [68+i*.75 for i in range(12)]:
    c,n=ax(D,s);print('dpm z=%.1f'%c[1],cut('krakowskie',c,n))
for n,x0,z0 in (('niecala',63.5,313.5),('podzamcze',859.5,602.5)):
    print(n)
    for k in range(10,-11,-1): print('%.1f'%(z0+k*.5),''.join(S.get(at(n,x0+i*.5,z0+k*.5),'?') for i in range(-20,21)))
    best=min(((math.hypot(i,k)*.5,(x0+i*.5,z0+k*.5)) for i in range(-80,81) for k in range(-80,81) if at(n,x0+i*.5,z0+k*.5) in('canopy','canopyHard')),default=None);print('korona',best)
