import json,numpy as np
from scipy.optimize import differential_evolution
d=json.load(open('/tmp/claude-0/s/999399459739/scratchpad/postacie-drobne/hands.json'))
H=np.array([35,70,6.])
casts=['akane','hana','ren','genzo','hina','ume']; L=dict(akane=64,hana=66,ren=72,genzo=83,hina=49,ume=53)
F={};T={}
for e in d:
    p=e['pose']; th={k:np.array(v) for k,v in e['parts'].items() if 'Thumb' in k}; fi={k:np.array(v) for k,v in e['parts'].items() if 'Thumb' not in k}
    if p[:2]==[0.5,0.3]: F[(e['cast'],p[2])]=fi
    if p[2]==0.3 and p[:2]!=[0.5,0.3]: T[(e['cast'],p[0],p[1])]=th
fs=[0,.1,.2,.3,.4,.5,.6,.7,.8]
def fingers(c,f):
    i=min(int(f*10),7); a=f*10-i; A,B=F[(c,fs[i])],F[(c,fs[i+1])]
    return {k:A[k]*(1-a)+B[k]*a for k in A}
def loc(P,c,x):
    th=np.radians(x[0]); s=L[c]/64
    C=np.array([x[1]*s,50+x[2]*s,x[3]*s]); q=P-C
    n=np.array([-np.cos(th),0,np.sin(th)]);u=np.array([np.sin(th),0,np.cos(th)])
    return np.stack([q@u,q[:,1],q@n],1)
def pen(q): return np.clip(np.min(H-np.abs(q),1),0,None).max()
def score(x,thumbs,detail=False):
    tot=0;rep=[]
    for c in casts:
        fi=fingers(c,x[4]); Q=np.concatenate([loc(v,c,x) for v in fi.values()])
        pf=pen(Q); inside=(np.abs(Q[:,0])<35)&(np.abs(Q[:,1])<70)
        front=np.clip(Q[inside,2]+6,0,None).max() if inside.any() else 30   # fingers through or above the back face
        back=-6-Q[inside,2]; gap=back[back>-1].min() if (back>-1).any() else 30
        tq=0;tg=0;worst=[]
        for r,t in thumbs:
            Pt=T[(c,r,t)]; q=np.concatenate([loc(v,c,x) for v in Pt.values()])
            tip=loc(Pt['R_Thumb3'],c,x); ins=(np.abs(q[:,0])<35)&(np.abs(q[:,1])<70)
            below=np.clip(6-q[ins,2],0,None).max() if ins.any() else 0
            over=tip[:,2].min()-6; off=max(0,abs(tip[:,0].mean())-30)
            tq+=pen(q)*2+below*.3+off*.3; tg+=max(0,over-12)*.1; worst.append((round(pen(q),1),round(below,1),round(over,1)))
        tot+=pf*3+front*.4+max(0,gap-1)*.5+(tq+tg)/len(thumbs)*3
        rep.append((c,'fingers pen %.1f front %.1f gap %.1f'%(pf,front,gap),'thumb',worst))
    return rep if detail else tot
B=[(0,75),(-60,10),(-120,-30),(-20,60),(0,.8)]
import sys
for name,th in [('clip thumb',[(0,1),(.25,.75),(.5,.75),(.75,.75),(.5,1)]),*[('r%s t%s'%(r,t),[(r,t)]) for r in(0,.25,.5) for t in(0,.25,.5)]]:
    r=differential_evolution(score,B,args=(th,),seed=1,maxiter=60,popsize=10,tol=1e-4)
    print(name,round(r.fun,1),'theta %.0f x %.0f y %.0f z %.0f f %.2f'%tuple(r.x))
    if name=='clip thumb' or r.fun<25:
        for l in score(r.x,th,True): print('   ',l)
