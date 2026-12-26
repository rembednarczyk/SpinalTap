import sys; AV=list(sys.argv); sys.path.insert(0,"/tmp/claude-0/s/999399459739/scratchpad/f4"); from fit2 import *
p=json.load(open(AV[1])); 
for ps in (('1','kucanie',60,'L'),('1','kucanie',15,'L'),('1','siad',60,'L'),('1','stanie',10,'L'),('1','stanie',10,'R')):
    X,K,up=P2(*ps); hip_up=1; bend=min(1,1-abs(0)) 
    B=fit.P[ps[1]][ps[2]]; M=lambda n:np.array(B[n]).reshape(4,4)[:3,:3]; k=K*[np.sign(-fit.b.binds[fit.b.names.index('J_Bip_L_UpperLeg')][3,0])*(1 if ps[3]=='L' else -1),1,1]
    d=k@M(f'J_Bip_{ps[3]}_UpperLeg'); h=k@M('J_Bip_C_Hips'); bend=min(1,1-d@h/(k@k))
    A=np.array([p['bx'],0,p['bz']])*bend; C=K+np.array([p['kx'],0,p['kz']])*bend; ra=p['sr']+(p['br']-p['sr'])*bend; rb=p['tr']+(p['kr']-p['tr'])*bend
    w=C-A; s=np.clip((X-A)@w/(w@w),0,1); e=(np.linalg.norm(X-A-s[:,None]*w,axis=1)-(ra+(rb-ra)*s))*1000
    out=np.cross(up,K); out/=np.linalg.norm(out); out*=np.sign(out[0]); o=(X-(X@K/(K@K))[:,None]*K)@out*1000; t=X@K/(K@K)
    print(ps,'zgiecie %.2f'%bend,'ile spodnie wystaja ze stozka, mm (luz %.0f)'%(p['room']*1000)); C_=range(-90,100,20); print('      ',' '.join('%4d'%c for c in C_))
    for s0 in np.arange(.15,1.,.1): print('%.2f  '%s0,' '.join('%4.0f'%e[k].max() if (k:=(abs(t-s0)<.08)&(abs(o-c)<10)).any() else '   -' for c in C_))
