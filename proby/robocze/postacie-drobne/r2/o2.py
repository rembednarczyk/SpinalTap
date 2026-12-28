import json,numpy as np,pickle,sys
from scipy.optimize import differential_evolution
from scipy.spatial.transform import Rotation as Ro
exec(open('/tmp/claude-0/s/999399459739/scratchpad/postacie-drobne/opt.py').read().split('def fingers')[0])
off=np.array([0,-50,0.])
for D_ in (F,T):
    for k in D_: D_[k]={n:v+off for n,v in D_[k].items()}
N=['Index','Middle','Ring','Little'];G={}
for c in casts:
    for k in N+['Hand']: G[(c,k)]=[{n:v for n,v in F[(c,f)].items() if k in n} for f in fs]
def fing(c,b):
    out={}
    for k,f in zip(N,b):
        i=min(int(f*10),7);a=f*10-i;A,B_=G[(c,k)][i],G[(c,k)][i+1]
        for n in A: out[n]=A[n]*(1-a)+B_[n]*a
    out.update(G[(c,'Hand')][3]); return out
R=pickle.load(open('d1.pkl','rb'))
MAP=dict(hana='hana',takumi='ren',genzo='genzo',setsuko='ume',hina='hina',akane='akane')
KN=dict(hana=66.5,ren=75,genzo=84,ume=53,hina=49.5,akane=65)
HD={}
STEP=int(sys.argv[5]) if len(sys.argv)>5 else 3
for (clip,c),fr in R.items():
    HD[(clip,c)]=[(lambda h:h[np.linalg.norm(h,axis=1)<260])(f['p'].get('head',np.zeros((1,3))+999)) for f in fr[::STEP]] if True else 0
base=np.array([[0,0,1],[0,1,0],[-1,0,0.]])
def frame(x): return Ro.from_euler('yzx',x[:3],degrees=True).as_matrix()@base.T
def sdf(q):
    a=np.abs(q)-H; return np.linalg.norm(np.clip(a,0,None),axis=1)+np.minimum(a.max(1),0)
clips=sys.argv[1].split(',')
TH=dict(talk=[(0,1),(0,1),(.25,.75)],pace=[(.5,.75),(.25,.75)])
def headpen(x,clip,c,M=None):
    M=frame(x) if M is None else M; n=M[:,2]; s=KN[MAP[c]]/65; C=x[3:6]*s-n*x[10]; o=[]
    for h in HD[(clip,c)]:
        q=(h-C)@M; k=(np.abs(q[:,0])<H[0]+2)&(np.abs(q[:,1])<H[1]+2)&(q[:,2]>-200)
        o.append(6-q[k,2].min() if k.any() else -99)
    return np.array(o)
def score(x,det=False):
    M=frame(x);n=M[:,2];tot=0;rep=[]
    tot+=sum(max(0,abs(x[6+i]-x[7+i])-.15) for i in range(3))*60
    for c,b in MAP.items():
        s=KN[b]/65;C=x[3:6]*s-n*x[10]
        fi=fing(b,x[6:10]);D={k:sdf((v-C)@M) for k,v in fi.items()}
        pf={k:max(0,-min(v.min() for q,v in D.items() if k in q)) for k in N+['Hand']}
        g=[min(v.min() for q,v in D.items() if k in q) for k in N];palm=D['R_Hand'].min()
        w=.5 if c=='hina' else 1
        tot+=w*(sum(pf.values())*12+sum(max(0,v-1.5) for v in g)*1.5+max(0,palm-4)*.3)
        r=[]
        for clip in clips:
            for (rr,t) in TH[clip]:
                q={k:(v-C)@M for k,v in T[(b,rr,t)].items()} ;A=np.concatenate(list(q.values()));d=sdf(A);p=max(0,-d.min());gap=max(0,d.min())
                tot+=w*(p*12+max(0,gap-3)*.8)/len(TH[clip]); r.append('th %.1f/%.0f'%(p,gap))
            o=headpen(x,clip,c,M); tot+=w*(max(0,o.max()+4)*4+np.clip(o+1,0,None).mean()*10+max(0,-20-np.median(o))*.5)
            r.append('%s head max %.0f med %.0f n>0 %d/%d'%(clip,o.max(),np.median(o),(o>0).sum(),len(o)))
        rep.append('  %s pen %s gap %s palm %.1f %s'%(c,[round(v,1) for v in pf.values()],[round(float(v),1) for v in g],palm,' '.join(r)))
    tot+=max(0,.6+n[0])*100
    return ('\n'.join(rep)) if det else tot
if __name__=='__main__':
    sd=int(sys.argv[2]);
    x0=np.array([12.7,5,48.5,-2,-110,33,.23,.1,.05,.03,28]);w=np.array([25,18,30,14,18,20,.15,.12,.12,.12,14]);BB=[(a-b,a+b) if i<6 or i>9 else (max(0,a-b),a+b) for i,(a,b) in enumerate(zip(x0,w))]
    r=differential_evolution(score,BB,seed=sd,maxiter=int(sys.argv[3]),popsize=int(sys.argv[4]),tol=1e-6)
    x=np.round(r.x,2);print(sys.argv[1],sd,'score',round(r.fun,1),x.tolist());print(score(x,True));print('  u',frame(x)[:,0].round(2),'v',frame(x)[:,1].round(2),'n',frame(x)[:,2].round(2),flush=True)
