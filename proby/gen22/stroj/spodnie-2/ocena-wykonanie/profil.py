from kontrola1 import *
def cut(P,T,y):
    A=P[T];q=[]
    for i,j in((0,1),(1,2),(2,0)):
        a,b=A[:,i],A[:,j];k=(a[:,1]-y)*(b[:,1]-y)<0;t=(y-a[k,1])/(b[k,1]-a[k,1]);q.append(a[k]+(b[k]-a[k])*t[:,None])
    return np.concatenate(q)
D={}
for k,p in(('przed','ostatni-kurs/seki-ostatni-kurs_po.vrm'),('po','spodnie-2/seki.vrm')):
    m=M(R+p);G=[]
    for s in('Tops','Bottoms','Accessory'):
        n,nm,q=[x for x in m.prims() if s in x[1]][0];D[k,s]=(m.a(q['attributes']['POSITION']).astype(float),m.a(q['indices']).reshape(-1,3))
print('y     spodnie tył z przed/po (mm)   przód przed/po  szer przed/po |x|<.16')
for y in np.arange(.70,1.12,.02):
    r=[]
    for k in('przed','po'):
        q=np.concatenate([cut(*D[k,s],y+1e-4) for s in(('Bottoms',) if y<.92 else('Tops','Bottoms'))]);q=q[np.abs(q[:,0])<.2]
        ax=q[np.abs(q[:,0])<.006]
        r.append((q[:,2].min()*1000,q[:,2].max()*1000,np.ptp(q[:,0])*1000,ax[:,2].min()*1000 if len(ax) else np.nan))
    print('%.2f'%y,'tył %.0f %.0f | przód %.0f %.0f | szer %.0f %.0f | oś tył %.0f %.0f'%(r[0][0],r[1][0],r[0][1],r[1][1],r[0][2],r[1][2],r[0][3],r[1][3]))
