import sys; S='/tmp/claude-0/s/999399459739/scratchpad'; av=sys.argv[1:]; sys.argv=[sys.argv[0],'1','x','y']
sys.path.insert(0,S+'/f4'); import miara; from miara import *
plik=S+'/e3f3/mori/n8.vrm'; a.plik=plik
W=np.array([[1,1,1],[4,1,1],[1,4,1],[1,1,4]])/np.array([[3],[6],[6],[6]])
for who,clip,f,side in (('1','kucanie',60,'L'),('1','kucanie',10,'L'),('1','siad',60,'L'),('1','siad',60,'R'),('1','bieg',10,'L'),('1','bieg',10,'R'),('1','stanie',5,'L')):
    P,b=load('rec',who); B=P[clip][f]; q,flip=b.posed(B); t=b.t[b.layer=='spodnie']; X=np.concatenate([np.einsum('c,ncx->nx',w,q[t]) for w in W])
    M=lambda n: np.array(B[n]).reshape(4,4)[3,:3]*[1,1,flip]
    h,k=M(f'J_Bip_{side}_UpperLeg'),M(f'J_Bip_{side}_LowerLeg'); hh=M('J_Bip_C_Hips'); o=M('J_Bip_%s_UpperLeg'%('R' if side=='L' else 'L')); out=(h-o)/np.linalg.norm(h-o)
    ax=(k-h)/np.linalg.norm(k-h); inn=-(out-ax*(out@ax)); inn/=np.linalg.norm(inn); up=np.cross(ax,inn); up=up if up[1]>0 or abs(ax[1])>.9 and up@np.array(np.array(B['J_Bip_C_Hips']).reshape(4,4)[2,:3]*[1,1,flip])<0 else -up
    d=X-h; s=d@ax/np.linalg.norm(k-h); u=d@up; v=d@inn; r=np.hypot(u,v)*100; ang=np.degrees(np.arctan2(v,u))
    print(who,clip,f,side,'os',np.round(ax,2),'gora',np.round(up,2),'(promien cm, wiersze s od biodra, kolumny kat: 0 gora/przod, + do srodka)')
    A=[-90,-60,-30,0,30,60,90]
    print('      ',' '.join('%5d'%x for x in A))
    for s0 in np.arange(-.15,1.05,.1):
        row=[]
        for a0 in A:
            m=(abs(s-s0)<.06)&(abs(ang-a0)<12)&(r<16); row.append('%5.1f'%np.percentile(r[m],80) if m.sum()>2 else '    -')
        print('%5.2f '%s0,' '.join(row))
