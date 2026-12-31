# różnice gruntu przed/po: gdzie dalej niż ~1 m od biegu
import json,struct,math,array
S='/tmp/claude-0/s/999399459739/scratchpad/'
def R(p):
    a=array.array('f'); a.frombytes(open(p,'rb').read()); return a
ia=json.load(open(S+'v-schody3/grunt-przed/v-grunt.json'))['idx']; ib=json.load(open(S+'v-schody3c/v-grunt/v-grunt.json'))['idx']
a,b=R(S+'v-schody3/grunt-przed/grunt.f32'),R(S+'v-schody3c/v-grunt/grunt.f32')
print(len(a),len(b),ia==ib)
import glob
runs={}
rings=[]
for f in glob.glob(S+'v-schody3c-po/packages/app/public/map/*.chunks.json'):
    def w(o):
        if isinstance(o,dict):
            if o.get('surface')=='steps' and 'outline' in o: rings.append(o['outline'])
            for v in o.values(): w(v)
        elif isinstance(o,list) and o and isinstance(o[0],(dict,list)):
            for v in o: w(v)
    w(json.load(open(f)))
print('ringi',len(rings))
def dist(x,z):
    best=1e9
    for o in rings:
        n=len(o)//2
        if abs(o[0]-x)>80 or abs(o[1]-z)>80: continue
        s=False;d=1e9
        for i in range(n):
            ax,az=o[2*i],o[2*i+1];bx,bz=o[2*((i+1)%n)],o[2*((i+1)%n)+1]
            if (az>z)!=(bz>z) and x<(bx-ax)*(z-az)/(bz-az)+ax: s=not s
            dx,dz=bx-ax,bz-az;t=max(0,min(1,((x-ax)*dx+(z-az)*dz)/((dx*dx+dz*dz) or 1)));d=min(d,math.hypot(x-ax-dx*t,z-az-dz*t))
        best=min(best,0 if s else d)
    return best
N=0;far=[]
for c,x0,z0,nx,nz,n0 in ib:
    for j in range(nz):
        for i in range(nx):
            k=n0+j*nx+i
            if abs(a[k]-b[k])>0.003:
                N+=1;x,z=x0+.37+i,z0+.41+j;d=dist(x,z)
                if d>1.0: far.append((round(d,2),round(x,1),round(z,1),round(b[k]-a[k],2),c))
print('ruszone punkty',N,'dalej niż 1 m',len(far));far.sort(key=lambda t:-abs(t[3]))
for f in far[:25]: print(f)
print('najdalej',sorted(far)[-10:])
