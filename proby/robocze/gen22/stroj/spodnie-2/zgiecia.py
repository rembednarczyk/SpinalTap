"""Paski ochraniaczy w zgięciu kolana: jak głęboko pasek nad kolanem wchodzi w łydkę, a pasek pod kolanem w udo (mm, ujemne = wewnątrz)."""
from pomiar2 import *
import spodnie2 as S;from kroj import LCx,LCz
def test(n):
    v,o=p2.dane(H+n+'.vrm');D={k:x for x in o for k in('Bottoms','Accessory') if k in x[0]};x=D['Bottoms'];a=D['Accessory'];P,T=x[2],x[5];ua=np.unique(a[5]);ub=np.unique(T)
    A=a[2][ua];ph=np.arctan2(np.abs(A[:,0])-LCx(A[:,1]),-(A[:,2]-LCz(A[:,1])));r=A[:,0]>0
    for kt in(45,70,90,110,125):
        ps=zgiecie(kt);Q=p2.skin(v,x,ps);qa=p2.skin(v,a,ps)[ua];f=np.cross(Q[T[:,1]]-Q[T[:,0]],Q[T[:,2]]-Q[T[:,0]]);f/=np.linalg.norm(f,axis=1,keepdims=True)+1e-12;c=Q[T].mean(1);y=P[T][:,:,1].mean(1);xr=P[T][:,:,0].mean(1)>0;w=[]
        for q,opp in((S.YG,xr&(y<S.KOL)&(y>.25)),(S.YD,xr&(y>S.KOL)&(y<.78))):
            k=r&(np.abs(ph)>1.2)&(np.abs(A[:,1]-S.ypas(q,ph))<.014);d,i=cKDTree(c[opp]).query(qa[k]);s=((qa[k]-c[opp][i])*f[opp][i]).sum(1);s=np.where(d<.03,s,.03);w.append((round(s.min()*1000,1),round(float((s<-.001).mean())*100)))
        # ta sama miara dla samej nogawki: ile uda jest w łydce niezależnie od pasków
        g_=xr&(y>S.KOL)&(y<.62);h_=xr&(y<S.KOL)&(y>.30);d,i=cKDTree(c[h_]).query(c[g_]);s=((c[g_]-c[h_][i])*f[h_][i]).sum(1);s=np.where(d<.03,s,.03);print(n,'zgięcie',kt,'pasek nad:',w[0],'pasek pod:',w[1],'| sama nogawka',round(s.min()*1000,1))
if __name__=='__main__': test('ok')
