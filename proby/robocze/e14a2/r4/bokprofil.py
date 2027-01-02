"""Profil z boku: zewnętrzna krawędź obrysu wzoru minus pół linii, siatka ze stan.pkl; przesunięcie osi jedno na widok."""
import sys;sys.path.insert(0,'.')
from lib import *
import wholebody as wb
REF=np.asarray(Image.open('/root/wzor-seki/bielizna/d6cb31ac-image.jpg').convert('L')).astype(float)
Y=np.arange(.62,1.041,.02)
def wz(y,way,cx=695):
    r=REF[int(round(512-y/.0035))-0];q=REF[max(int(512-y/.0035)-1,0):int(512-y/.0035)+2].mean(0)
    a=cx-60 if way<0 else cx+52;i=a;bg=np.median(q[a:a+8] if way<0 else q[a-8:a]);h=(bg+30)/2
    while q[i]>h: i+=1 if way<0 else -1
    j=i-1 if way<0 else i+1;u=i+(h-q[i])/(q[j]-q[i])*(j-i);return (u-cx)*3.5-way*2.0
d,(kind,P,N,J,W,T,UV)=pickle.load(open(sys.argv[1] if len(sys.argv)>1 else 'stan.pkl','rb'))
R=[];
for y in Y:
    c=wb.slice_at(P,T,y);c=c[np.abs(c[:,0])<.19];R.append((-c[:,1].max()*1000,-c[:,1].min()*1000,wz(y,-1),wz(y,1)))
R=np.array(R);D=np.c_[R[:,0]-R[:,2],R[:,1]-R[:,3]];s=(D.max()+D.min())/2;sh=float(sys.argv[2]) if len(sys.argv)>2 else s
print('przesunięcie osi najlepsze %.1f, użyte %.1f'%(s,sh));
for y,r,e in zip(Y,R,D): print('%.2f ciało %5.0f %4.0f wzór %5.0f %4.0f  różnica tył %5.1f przód %5.1f'%(y,*r,*(e-sh)))
