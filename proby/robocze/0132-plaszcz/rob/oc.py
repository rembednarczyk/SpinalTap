"""oc.py NAME [WZOR] : the review's numbers"""
import json,sys,os
sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob')
import wz,numpy as np,garmentcheck as gc
O=wz.O; f=sys.argv[1]; who='kuro' if f.startswith('kuro') else 'ume'; W=(sys.argv[2] if len(sys.argv)>2 else 'wzor9')+'-'+who
b=wz.body(O+f+'.vrm'); belt=json.load(open(O+f+'.json'))['pasek_m']; P=next(iter(json.load(open(O+f+'.poz.json')).values())); rest=b.p; c=(b.layer=='plaszcz')
idx=lambda s:(lambda v:v[rest[v,1]<belt-.01])(np.unique(b.t[c&np.isin(b.piece,('przod_'+s,'plecy_'+s))])); E={s:idx(s) for s in 'LR'}; own=np.concatenate(list(E.values()))
def corner(s,back):
    v=E[s]; lo=v[rest[v,1]<rest[v,1].min()+.004]; back_=lo[(rest[lo,2]>0)==back]; return back_[np.argmin(np.abs(rest[back_,0]))] if not back else back_[np.argmax(rest[back_,0]*(1 if s=='L' else -1))]
vent={s:corner(s,True) for s in 'LR'}; legs=np.unique(b.t[b.layer=='spodnie'])
def Z(clip):
    p=f'{O}{W}/{clip}.npz'; return np.load(p) if os.path.exists(p) else None
def zv(z,i,side): fl=z['flap']; k=np.flatnonzero((np.sign(fl[:,2])==side)&(fl[:,1]>.999)&(fl[:,0]>.999))[0]; return z['p'][i][k]
def hx(bones,fl):
    m=np.linalg.inv(b.binds[b.names.index('J_Bip_C_Hips')]@np.array(bones['J_Bip_C_Hips']).reshape(4,4)); return lambda q:np.append(q*[1,1,fl],1)@m[:,:3]
def op(clip,i,l=None,r_=None):
    x,fl=b.posed(P[clip][i]); h=hx(P[clip][i],fl)
    if l is None: l,r_=x[vent['L']],x[vent['R']]
    a,c_=h(l.astype(float)),h(r_.astype(float)); return (c_[0]-a[0])*100
z=Z('siad'); r=[]
for i in (60,90):
    x=b.posed(P['siad'][i])[0]; y0=x[own,1].min(); e=x[own]; H=e[:,1]; t=[]
    top=np.unique(b.t[c&(b.piece=='plecy_L')]); top=top[rest[top,1]>belt+.02]; back=x[top,2].max()
    q=z['p'][i] if z is not None else None
    t.append('szer %.1f W %.1f'%(np.ptp(e[:,0])*100,np.ptp(q[:,0])*100 if q is not None else 0)); t.append('za plecami %.1f W %.1f'%((e[:,2].max()-back)*100,(q[:,2].max()-back)*100 if q is not None else 0)); r.append(' '.join(t))
print(f,'spoczynek',round((rest[vent['R']]-rest[vent['L']])[0]*100,1),'stanie',round(op('stanie',40),1)); print(f,'SIAD',' | '.join(r))
z=Z('kucanie'); r=[]
for i in (50,70,95):
    x=b.posed(P['kucanie'][i])[0]; r.append('%.1f W %.1f'%(op('kucanie',i),op('kucanie',i,zv(z,i,-1),zv(z,i,1)) if z is not None else 0))
print(f,'KUCANIE rozciecie',' | '.join(r))
if z is not None:
    from scipy.spatial import cKDTree
    r=[]
    for i in (50,70,95):
        x=b.posed(P['kucanie'][i])[0]; T=cKDTree(x[legs]); r.append('od nogi p50/p90/max E %s W %s'%tuple(np.round(np.percentile(T.query(q)[0]*100,(50,90,100)),1).tolist() for q in (x[own],z['p'][i])))
    print(f,'KUCANIE',' | '.join(r))
z=Z('zwrot'); r=[]
for i in (24,28,32,36,40,44):
    x=b.posed(P['zwrot'][i])[0]; r.append('%d: %.0f W %.0f'%(i,op('zwrot',i),op('zwrot',i,zv(z,i,-1),zv(z,i,1)) if z is not None else 0))
print(f,'ZWROT',' | '.join(r))
