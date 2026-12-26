"""Obwody ciała i spodni: przekrój poziomy (dla uda jedna noga), otoczka wypukła w cm (jak miara krawiecka)."""
import sys
from krawiec import *
from scipy.spatial import ConvexHull
def przekroj(V_,T,y,noga=0):
    if noga: T=T[(V_[T][:,:,0]*noga>-.002).all(1)]
    p=V_[T];s=p[:,:,1]-y;o=[]
    for i in range(3):
        j=(i+1)%3;k=s[:,i]*s[:,j]<0;t=s[k,i]/(s[k,i]-s[k,j]);o.append(p[k,i]*(1-t[:,None])+p[k,j]*t[:,None])
    return np.concatenate(o)[:,[0,2]]
def obw(V_,T,y,noga=0,xm=.30):
    q=przekroj(V_,T,y,noga);q=q[np.abs(q[:,0])<xm]
    if len(q)<4: return np.nan,np.nan,np.nan,np.nan
    return ConvexHull(q).area*100,np.ptp(q[:,0])*100,q[:,1].min()*100,q[:,1].max()*100
def tab(n,V_,T):
    print('==',n);print(' y    obwód szer przód tył | udo obw szer przód tył')
    for y in np.arange(1.10,.30,-.04): print(f'{y:.2f}',*[f'{a:6.1f}' for a in obw(V_,T,y)],'|',*[f'{a:6.1f}' for a in obw(V_,T,y,1)])
if __name__=='__main__':
    b=base();T_=b['T'];q=b['P'];k=(np.abs(q[:,0])<.012)&(q[:,1]>.6)&(q[:,1]<.95);print('krok ciała y',q[np.unique(T_)][(np.abs(q[np.unique(T_)][:,0])<.004)&(q[np.unique(T_)][:,1]>.6)][:,1].min().round(4),'wzrost ciało y max',b['v'].A[b['v'].J['meshes'][1]['primitives'][0]['attributes']['POSITION']][:,1].max());tab('ciało',b['P'],b['T'])
    v=V(H+'ok.vrm')if len(sys.argv)<2 else V(sys.argv[1])
    for q in v.J['meshes'][1]['primitives']:
        n=v.J['materials'][q['material']]['name']
        if 'Bottoms' in n: tab(n,v.A[q['attributes']['POSITION']].astype(float),v.A[q['indices']].reshape(-1,3).astype(int))
    J=v.J
    for n in J['nodes']:
        if n.get('name','') in('J_Bip_C_Hips','J_Bip_C_Spine','J_Bip_C_Chest','J_Bip_L_UpperLeg','J_Bip_L_LowerLeg','J_Bip_L_Foot','J_Bip_C_Head','J_Bip_L_UpperArm'): print(n['name'],np.round(v.wpos(J['nodes'].index(n)),3))
