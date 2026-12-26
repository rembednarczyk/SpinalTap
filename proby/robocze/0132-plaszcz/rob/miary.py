"""miary.py NAME(kuro12) [WZOR(wzor8)] : numbers of the review, engine beside the pattern"""
import json,sys,os
sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob')
import wz,numpy as np,garmentcheck as gc
from scipy.spatial import cKDTree
O=wz.O; f=sys.argv[1]; who='kuro' if f.startswith('kuro') else 'ume'; W=(sys.argv[2] if len(sys.argv)>2 else 'wzor8')+'-'+who
b=wz.body(O+f+'.vrm'); belt=json.load(open(O+f+'.json'))['pasek_m']; P=next(iter(json.load(open(O+f+'.poz.json')).values()))
c=b.layer=='plaszcz'; rest=b.p; low=rest[np.unique(b.t[c]),1].min()
idx=lambda s:(lambda v:v[rest[v,1]<belt-.01])(np.unique(b.t[c&np.isin(b.piece,('przod_'+s,'plecy_'+s))]))
E={s:idx(s) for s in 'LR'}
def spots(p,own):  # hem points, vent-edge and front-edge points of a flap by the rest shape
    q=p[own]; lo=q[:,1]<q[:,1].min()+.004; return own[lo]
hem={s:spots(rest,E[s]) for s in 'LR'}
# order the hem from the front edge to the vent by the angle
def order(h):
    a=np.arctan2(np.abs(rest[h,0]),-rest[h,2]); back=rest[h,2]>0; sgn=np.where(back,1,1); return h[np.argsort(a+0*sgn)]
hem={s:order(h) for s,h in hem.items()}
def edge(s,which):  # points up the vent edge or the front edge
    v=E[s]; y=rest[v,1]; out=[]
    for lev in np.unique(np.round(y,3)):
        r=v[np.abs(y-lev)<.002]
        if len(r)<5: continue
        r=order(r); out.append(r[-1] if which=='vent' else r[0])
    return np.array(out[::-1])
vent={s:edge(s,'vent') for s in 'LR'}; front={s:edge(s,'front') for s in 'LR'}
Zf=lambda clip:np.load(f'{O}{W}/{clip}.npz')
def zpts(z,p,s,which):
    side=-1 if s=='L' else 1; fl=z['flap']; on=np.sign(fl[:,2])==side
    if which=='hem': k=np.flatnonzero(on&(fl[:,1]>.999)); return p[k[np.argsort(fl[k,0])]]
    k=np.flatnonzero(on&(fl[:,0]>.999)) if which=='vent' else np.flatnonzero(on&(fl[:,0]<.001)); return p[k[np.argsort(fl[k,1])]]
def hips(fr):
    m=np.linalg.inv(b.binds[b.names.index('J_Bip_C_Hips')]@np.array(fr['J_Bip_C_Hips']).reshape(4,4)); return m
def inhips(p,fr,fl): return np.column_stack([p*[1,1,fl],np.ones(len(p))])@hips(fr)[:,:3]
def width(h): return np.ptp(np.concatenate(h)[:,0])*100
def gap(l,r): return np.linalg.norm(l[-1]-r[-1])*100
def go(clip):
    fr=P[clip]; z=Zf(clip); X=[];F=[]
    for q in fr: p,fl=b.posed(q); X.append(p);F.append(fl)
    return fr,z,X,F
def yaw(q): m=np.array(q['J_Bip_C_Hips']).reshape(4,4); return np.degrees(np.arctan2(m[2,0],m[2,2]))
if 'zwrot' in P:
    fr,z,X,F=go('zwrot'); hw=[];vv=[]
    for i in range(12,66,3):
        ew=width([X[i][hem[s]] for s in 'LR']); zw=width([zpts(z,z['p'][i],s,'hem') for s in 'LR'])
        eg=gap(X[i][vent['L']],X[i][vent['R']]); zg=gap(zpts(z,z['p'][i],'L','vent'),zpts(z,z['p'][i],'R','vent'))
        # twist of the hem in the hips' frame
        def tw(pts,ref):
            a=inhips(pts,fr[i],F[i]); a0=ref; d=np.arctan2(a[:,0]*a0[:,2]-a[:,2]*a0[:,0],a[:,0]*a0[:,0]+a[:,2]*a0[:,2]); return np.degrees(np.median(d))
        e=np.concatenate([X[i][hem[s]] for s in 'LR']); er=inhips(np.concatenate([X[5][hem[s]] for s in 'LR']),fr[5],F[5])
        zc=np.concatenate([zpts(z,z['p'][i],s,'hem') for s in 'LR']); zr=inhips(np.concatenate([zpts(z,z['p'][5],s,'hem') for s in 'LR']),fr[5],F[5])
        hw.append((i,round(yaw(fr[i])),ew,zw,eg,zg,tw(e,er),tw(zc,zr)))
    print(f,'ZWROT  kl yaw | szer rabka E W | rozciecie E W | skret E W'); 
    for h in hw: print('   %3d %4d | %5.1f %5.1f | %5.1f %5.1f | %6.1f %6.1f'%h)
if 'bieg' in P:
  for clip in ('chód','bieg'):
    fr,z,X,F=go(clip); own=np.concatenate([hem[s] for s in 'LR'])
    H=np.array([inhips(x[own],q,fl) for x,q,fl in zip(X,fr,F)]); st=np.linalg.norm(np.diff(H,axis=0),axis=2)*100
    zz=np.array([inhips(np.concatenate([zpts(z,z['p'][i],s,'hem') for s in 'LR']),fr[i],F[i]) for i in range(len(fr))]); zs=np.linalg.norm(np.diff(zz,axis=0),axis=2)*100
    print(f,clip,'ruch rabka w biodrach/klatke cm: silnik max %.1f p99 %.1f (kl %d, %s) | wzor max %.1f p99 %.1f'%(st.max(),np.percentile(st,99),st.max(1).argmax(),np.round(rest[own[st.max(0).argmax()]],2),zs.max(),np.percentile(zs,99)),end='; ')
    up=[]
    for x in X:
        for s in 'LR':
            h=x[hem[s]]; up.append(max(h[-1,1]-h[len(h)*2//3,1],0)*100)
    zu=[]
    for i in range(len(fr)):
        for s in 'LR': h=zpts(z,z['p'][i],s,'hem'); zu.append(max(h[-1,1]-h[len(h)*2//3,1],0)*100)
    print('rog rozciecia nad rabkiem max %.1f sr %.1f | wzor %.1f %.1f'%(max(up),np.mean(up),max(zu),np.mean(zu)))
def ang(P3): 
    w=np.diff(P3,axis=0); w/=np.linalg.norm(w,axis=1,keepdims=True)+1e-9; return np.degrees(np.arccos(np.clip((w[1:]*w[:-1]).sum(1),-1,1)))
if 'kucanie' in P:
    fr,z,X,F=go('kucanie')
    for i in (50,65,80):
        R=lambda pts:pts@np.array([0,0,1])
        e=np.concatenate([X[i][E[s]] for s in 'LR']); w=z['p'][i]; m=np.array(fr[i]['J_Bip_C_Hips']).reshape(4,4)[3,:3]
        # facing: the thigh axis; the film's front view is yaw 0 -> front is -z
        k=[]
        for y0 in np.arange(e[:,1].min(),e[:,1].max(),.05):
            ee=e[(e[:,1]>=y0)&(e[:,1]<y0+.05)]; ww=w[(w[:,1]>=y0)&(w[:,1]<y0+.05)]
            if len(ee) and len(ww): k.append((round(float(y0),2),round(float(ee[:,2].max()-ww[:,2].max())*100,1),round(float(np.abs(ee[:,0]).max()-np.abs(ww[:,0]).max())*100,1)))
        print(f,'KUCANIE kl',i,'tyl E %.1f W %.1f cm; na poziomach (y, tyl E-W, bok E-W):'%(e[:,2].max()*100,w[:,2].max()*100),k)
if 'siad' in P:
    fr,z,X,F=go('siad'); i=70; e=np.concatenate([X[i][E[s]] for s in 'LR']); w=z['p'][i]
    print(f,'SIAD najglebiej w skrzyni:',end=' ')
    H=np.array(json.load(open(O+f+'.json')).get('siedzisko_m',.53)); 
    for n,q in (('E',e),('W',w)):
        box=(np.abs(q[:,0])<.21)&(q[:,2]>.10)&(q[:,2]<.50)&(q[:,1]<H); d=np.minimum(np.minimum(H-q[box,1],.21-np.abs(q[box,0])),np.minimum(q[box,2]-.10,.5-q[box,2])); print(n,'%.1f cm, %d%% pkt'%(d.max()*100 if box.any() else 0,100*box.mean()),end='; ')
    print('tyl E %.1f W %.1f'%(e[:,2].max()*100,w[:,2].max()*100))
own=np.concatenate([E[s] for s in 'LR'])
for clip in P:
    fr,z,X,F=go(clip); d=[]
    for i in range(0,len(fr),5): d.append(cKDTree(z['p'][i]).query(X[i][own])[0]*100)
    d=np.concatenate(d); H=np.array([inhips(X[i][own],fr[i],F[i]) for i in range(len(fr))]); j=np.linalg.norm(np.diff(H,2,axis=0),axis=2)*10*100
    print(f,'%-8s od wzoru med %.1f p95 %.1f | szarpniecie p99 %.0f max %.0f mm'%(clip,np.median(d),np.percentile(d,95),np.percentile(j,99),j.max()))
