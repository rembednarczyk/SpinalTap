"""Wariant 2 z portami, wersja poprawiona: gniazda równo ze skórą, niesymetrycznie, szew od górnego portu za ucho i na żuchwę. Osobno od v2.vrm."""
import sys,os;H=os.path.dirname(os.path.abspath(__file__))+'/';sys.path[:0]=[H]
import lib
from ark import *
sys.path.insert(0,H)
from ark_po import table,OUT
import porty as P0
A=P0.A;surf=P0.surf;lathe=P0.lathe
def port(x,y,r=1.,rot=0):
    z0,z1,z2=surf(x,y),surf(x,y+.02),surf(x,y-.02);dy=((z1 or z0)-(z2 or z0))/.04;c=np.array([x,y,z0-.0012]);n=np.array([np.sign(x)*.28,-dy,1.]);R=.0088*r
    o=[lathe(c,n,[(R,.0002),(R,.0014),(R*.90,.0018),(R*.66,.0018),(R*.60,.0004)],hx('#b9c0c4')),lathe(c,n,[(R*.61,.0002),(.0001,.0001)],hx('#0c1016'),unlit=.8),lathe(c,n,[(R*.26,.0002),(R*.24,.0014),(.0001,.0014)],hx('#d98a3a'))];return o
def onskin(q):
    """Punkt na skórze: promień od osi szyi/głowy w kierunku punktu q (x,z) na wysokości y."""
    ax=np.array([0,.01]);d=np.array([q[0],q[2]])-ax;d/=np.linalg.norm(d);k=np.abs(A[:,1]-q[1])<.007;r=A[k][:,[0,2]]-ax;l=r@d;c=np.abs(r[:,0]*d[1]-r[:,1]*d[0]);m=(c<.010)&(l>0)
    if not m.any(): return np.array(q)
    p=ax+d*np.percentile(l[m],85);return np.array([p[0],q[1],p[1]])
def tube(pts,r,col,k=6):
    P=[];pts=np.array(pts);t=np.gradient(pts,axis=0);t/=np.linalg.norm(t,axis=1,keepdims=True)
    for p,d in zip(pts,t): u=np.cross(d,[0,1,.2]);u/=np.linalg.norm(u);v=np.cross(d,u);a=np.linspace(0,2*np.pi,k,endpoint=False)[:,None];P.append(p+r*(np.cos(a)*u+np.sin(a)*v))
    P=np.concatenate(P);T=[]
    for i in range(len(pts)-1):
        for j in range(k): a,b=i*k+j,i*k+(j+1)%k;T+=[(a,b,a+k),(b,b+k,a+k)]
    N=P-np.repeat(pts,k,0);N/=np.linalg.norm(N,axis=1,keepdims=True);return Part('szew',P.astype(np.float32),N.astype(np.float32),np.zeros((len(P),2),np.float32),np.array(T,np.int32),Mat(col=col,kind='cloth',grp=1,ink=0,unlit=.9,cast=False))
def modyf():
    o=port(-.014,1.392)+port(.020,1.380,.82);g=[(-.022,1.396,.055),(-.045,1.408,.045),(-.060,1.425,.030),(-.066,1.432,.010),(-.064,1.424,-.010),(-.057,1.413,-.026)]
    from canvas import smooth
    q=np.array([smooth([(a[i],b[i]) for a,b in zip([(j,)*3 for j in range(len(g))],g)],8)[:,1] for i in range(3)]).T;S=np.array([onskin(p) for p in q]);from scipy.ndimage import gaussian_filter1d as gf;S=gf(S,2,axis=0,mode='nearest');out=S-[0,0,.01];out[:,1]=0;out/=np.linalg.norm(out,axis=1,keepdims=True);S=S+out*.0006
    o.append(tube(S,.0009,hx('#5a2a2c')))
    for i in range(3,len(S)-2,4): d=S[i+1]-S[i-1];w=np.cross(d/np.linalg.norm(d),out[i]);o.append(tube([S[i]-w*.0035+out[i]*.0003,S[i],S[i]+w*.0035+out[i]*.0003],.0006,hx('#5a2a2c')))
    print('szew',S[[0,8,16,24,32,-1]].round(3).tolist());return o
if __name__=='__main__':
    ps=P0.ps;m=modyf();full=ps+m;cut=P0.bez_tylu(ps)+m;y=1.425
    R=[[render(full,-48,size=560,ss=2,h=.26,target=(0,1.45,-.01)),render(cut,180,size=560,ss=2,h=.20,target=(0,y,.02)),render(cut,212,size=560,ss=2,h=.20,target=(0,y,.02))]]
    table(R,[('Od strony ucha','włosy bez zmian'),('Tył','dolne włosy odjęte na rysunku'),('Tył, trzy czwarte','dolne włosy odjęte na rysunku')],['2.\nPośrodku\n+ porty'],OUT+'arkusz_porty_po.png','Propozycja modyfikacji: dwa porty na karku i szew za ucho','Porty są w fabule (m3-echo.ink), ich kształt i szew to propozycja. Nie ma ich w pliku modelu.')
