import sys;sys.path.insert(0,'.')
from lib import *
import wholebody as wb
d,(kind,P,N,J,W,T,UV)=pickle.load(open('stan.pkl','rb'))
print('y: tył nogi z | skos wewn. s=(z-x)/1.414 max | wewn. x min | zewn. x max | przód z')
for y in(.06,.08,.10,.12,.14,.18,.22,.26,.30,.34,.38,.42,.46,.50,.54,.58,.62,.66,.70,.74,.78):
    c=wb.slice_at(P,T,y);c=c[(c[:,0]>0)&(c[:,0]<.2)];print('(%.2f, %.4f) (%.2f, %.4f) %.3f %.3f %.3f'%(y,c[:,1].max(),y,((c[:,1]-c[:,0])/2**.5).max(),c[:,0].min(),c[:,0].max(),c[:,1].min()))
print('ręka u: tył z, przód z, góra, dół (od ARM)')
q=P[P[:,0]>0][:, [1,0,2]];
def cut(u):
    q=P[T]-[u,0,0];o=[]
    for a,b in((0,1),(1,2),(2,0)):
        A,B=q[:,a],q[:,b];k=(A[:,0]<0)!=(B[:,0]<0);o.append((A+(B-A)*(-A[:,0]/np.where(k,B[:,0]-A[:,0],1))[:,None])[k])
    o=np.concatenate(o);return o[o[:,1]>1.13]
for u in(.16,.18,.20,.22,.24,.26,.28,.30,.32,.34,.36,.38,.40):
    c=cut(u);print('%.2f  %.4f %.4f %.4f %.4f'%(u,c[:,2].max(),c[:,2].min(),c[:,1].max()-1.261,c[:,1].min()-1.261))
f=P[(P[:,1]<.07)&(P[:,2]<-.07)&(P[:,0]>0)];print('palce stóp z',f[:,2].min())
for z in(-.085,-.095,-.105,-.115,-.125,-.133):
    k=np.abs(f[:,2]-z)<.005;o=np.argsort(f[k,0]);print(z,' '.join('%d:%d'%(1000*a,1000*b) for a,b in f[k][o][:,:2] if b>.02))
