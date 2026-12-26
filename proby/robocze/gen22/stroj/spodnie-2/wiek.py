"""Próba do decyzji: głowa z włosami w skali 0,95 wokół stawu głowy. Kości włosów przesuwane razem, reszta postaci bez zmian."""
from zloz import *
def skala(src,dst,s=.95):
    v=V(src);J=v.J;par={c:i for i,x in enumerate(J['nodes']) for c in x.get('children',[])};N=J['nodes'];hd=[i for i,x in enumerate(N) if x.get('name')=='J_Bip_C_Head'][0]
    def wsp(i):
        p=np.zeros(3)
        while i is not None: p=p+np.array(N[i].get('translation',[0,0,0]));assert not any(abs(np.array(N[i].get('rotation',[0,0,0,1]))-[0,0,0,1])>1e-5);i=par.get(i)
        return p
    c=wsp(hd);des={hd};st=[hd]
    while st:
        for q in N[st.pop()].get('children',[]): des.add(q);st.append(q)
    for i in des-{hd}:
        if 'translation' in N[i]: N[i]['translation']=[float(x*s) for x in N[i]['translation']]
    done={}
    for mi,m in enumerate(J['meshes']):
        jn=J['skins'][[x for x in N if x.get('mesh')==mi][0]['skin']]['joints'];isd=np.array([j in des for j in jn])
        for q in m['primitives']:
            a=q['attributes'];k=a['POSITION']
            if k not in done:
                P=v.A[k];w=(v.A[a['WEIGHTS_0']]*isd[v.A[a['JOINTS_0']].astype(int)]).sum(1)[:,None];done[k]=v.add(np.ascontiguousarray(P+(c+(P-c)*s-P)*w,np.float32),'VEC3',minmax=True) if 'minmax' in V.add.__code__.co_varnames else v.add(np.ascontiguousarray(P+(c+(P-c)*s-P)*w,np.float32),'VEC3')
            a['POSITION']=done[k]
            for t in q.get('targets',[]):
                z=t['POSITION']
                if z not in done: done[z]=v.add(np.ascontiguousarray(v.A[z]*s,np.float32),'VEC3')
                t['POSITION']=done[z]
    for sk in J['skins']: # macierze odwrotne: kości bez obrotów, więc przesunięcie = -położenie
        M=v.A[sk['inverseBindMatrices']].copy().reshape(-1,16)
        for i,j in enumerate(sk['joints']):
            if j in des: M[i]=np.eye(4).ravel();M[i,12:15]=-wsp(j)
        sk['inverseBindMatrices']=v.add(np.ascontiguousarray(M.reshape(-1,4,4) if v.A[sk['inverseBindMatrices']].ndim==3 else M,np.float32),'MAT4')
    v.prune();v.save(dst);print(dst,round(os.path.getsize(dst)/1e6,2))
if __name__=='__main__': skala(H+'ok.vrm',H+'wiek.vrm')
