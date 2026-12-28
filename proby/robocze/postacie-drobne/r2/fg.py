import json,numpy as np,pickle,sys
from scipy.optimize import differential_evolution
from scipy.spatial.transform import Rotation as Ro
B='/tmp/claude-0/s/999399459739/scratchpad/postacie-drobne/r2/'
H=np.array([35,70,6.]);N=['Index','Middle','Ring','Little']
import os
if not os.path.exists(B+'q.pkl'):
    HA={}
    for e in json.load(open(B+'h.json')):
        HA[(e['cast'],tuple(e['pose']))]=({k:np.array(v) for k,v in e['parts'].items()},np.array(e['tip']))
    HD={};PALM={}
    for fn,T in (('d0.json',{2,3,4,13,16,18,19,20,24,25,29,31}),('d1.json',set())):
        for e in json.load(open(B+fn)):
            h=np.array(e['parts'].get('head',[[999,0,0]])); h=h[np.linalg.norm(h,axis=1)<230]
            PALM.update(dict(hana=56.8,takumi=63.7,genzo=72.1,setsuko=45.5,hina=42,sabu=54,oyaji=54.6,sachiko=58.1,archivist=55.1,tomo=72.1,goro=71.8,kurosawa=65.6))
            HD.setdefault(('talk' if e['id'] in T else 'pace',e['cast']),{})[e['t']]=(h,np.array(e['head']))
    pickle.dump((HA,HD,PALM),open(B+'q.pkl','wb'))
HA,HD,PALM=pickle.load(open(B+'q.pkl','rb'))
STEP=5
HS={k:[v[t] for t in sorted(v)][::STEP] for k,v in HD.items()}
base=np.array([[0,0,1],[0,1,0],[-1,0,0.]])
def frame(x): return Ro.from_euler('yzx',x[:3],degrees=True).as_matrix()@base.T
def sdf(q):
    a=np.abs(q)-H; return np.linalg.norm(np.clip(a,0,None),axis=1)+np.minimum(a.max(1),0)
def fing(c,b):
    out={}
    for k,f in zip(N,b):
        f=min(f,.8);i=min(int(f*10),7);a=f*10-i
        A,B_=HA[(c,(.5,.5,i/10))][0][k],HA[(c,(.5,.5,(i+1)/10))][0][k]; out[k]=A*(1-a)+B_*a
    out['Hand']=HA[(c,(.5,.5,0))][0]['Hand']; return out
def thumb(c,r,t):
    i=min(int(r*4),3);j=min(int(t*4),3);a=r*4-i;b=t*4-j;o=0;tp=0
    for (di,wi) in((0,1-a),(1,a)):
        for(dj,wj) in((0,1-b),(1,b)):
            p,q=HA[(c,((i+di)/4,(j+dj)/4,-1))]; o=o+wi*wj*np.concatenate([p[k] for k in sorted(p)]); tp=tp+wi*wj*q
    return o,tp
CS=['hana','takumi','genzo','setsuko','hina','kurosawa','sabu','oyaji','sachiko','archivist','goro']
def place(x,c): 
    M=frame(x);s=PALM[c]/55.3
    return M,x[3:6]*s-M@x[[13,14,10]]
def heads(x,c,clip,fr=None):
    M,C=place(x,c);o=[]
    for h,_ in (fr or HS[(clip,c)]):
        if len(h)==0: o.append(-99);continue
        q=(h-C)@M;k=(np.abs(q[:,0])<H[0]+1)&(np.abs(q[:,1])<H[1]+1)
        o.append(6-q[k,2].min() if k.any() else -99)
    return np.array(o)
clips=sys.argv[1].split(',')
Wt={}
X0=np.array([0,0,-40,-20,-60,10,.35,.35,.35,.35,0,.5,.6,0,0]);WW=np.array([30,30,30,30,40,35,.35,.35,.35,.35,25,.5,.4,35,35]);GW=(1.5,1.5,1.2,.8)
def score(x,det=False):
    M=frame(x);n=M[:,2];tot=sum(max(0,abs(x[6+i]-x[7+i])-.15) for i in range(3))*60;rep=[];tot+=max(0,.93-M[:,1]@np.array([0,.75,-.66]))*600
    for c in CS:
        _,C=place(x,c);tot+=max(0,np.hypot(C[1]+65,C[2]-10)-22)*.6;w=Wt.get(c,1);fi=fing(c,x[6:10])
        Q={k:(v-C)@M for k,v in fi.items()};D={k:sdf(q) for k,q in Q.items()}
        pen=[max(0,-D[k].min()) for k in N+['Hand']];g=[max(0,D[k].min()) for k in N]
        back=[Q[k][:,2].mean() for k in N+['Hand']]
        tot+=w*(sum(pen)*8+max(pen)*8+sum(max(0,v-1.5)*k for v,k in zip(g,GW))+sum(max(0,b+7) for b in back)*3)
        P,tip=thumb(c,x[11],x[12]);q=(P-C)@M;d=sdf(q);tz=((tip-C)@M);p=max(0,-d.min())
        tot+=w*(p*10+max(0,d.min()-1)*1.0+max(0,-6-tz[2])*.5)
        r=''
        for clip in clips:
            if (clip,c) not in HS: continue
            o=heads(x,c,clip);tot+=w*(max(0,o.max()+3)*6+np.clip(o+2,0,None).mean()*10)
            r+=' %s head max %.0f med %.0f >0 %d/%d'%(clip,o.max(),np.median(o),(o>0).sum(),len(o))
            hh=np.mean([(b-C)/np.linalg.norm(b-C) for _,b in HS[(clip,c)]],0)@n
            tot+=max(0,.45-hh)*80; r+=' cos %.2f'%hh
        rep.append('  %s pen %s gap %s back %s thumb pen %.1f gap %.1f tip %s%s'%(c,np.round(pen,1).tolist(),np.round(g,1).tolist(),np.round(back).astype(int).tolist(),p,max(0,d.min()),np.round(tz).astype(int).tolist(),r))
    return '\n'.join(rep) if det else tot
for k_ in HS:
    a_=[v for t_,v in sorted(HD[k_].items())]; o_=heads(X0,k_[1],k_[0],a_); print(k_,o_.max(),(o_>-14).sum()) if len(sys.argv)<3 else 0
    o2_=heads(np.array([.98,4.95,-69.5,-31,-39.8,-6.4,.8,.8,.8,.8,-4.4,.55,.64,-34.9,74.8]),k_[1],k_[0],a_);HS[k_]=[a_[q] for q in sorted(set(np.argsort(-o_)[:6])|set(np.argsort(-o2_)[:4]))]+a_[::20]
if __name__=='__main__':
    sd=int(sys.argv[2])
    x0=X0;w=WW;BB=[(a-b,a+b) for a,b in zip(x0,w)];BB=[(max(0,a),min(.8 if i<10 else 1,b)) if i in(6,7,8,9,11,12) else (a,b) for i,(a,b) in enumerate(BB)];_=[(-90,90),(-180,180),(-60,60),(-70,10),(-150,-20),(-50,70),(0,.7),(0,.7),(0,.7),(0,.7),(-15,15),(0,1),(0,1)]
    r=differential_evolution(score,BB,seed=sd,maxiter=int(sys.argv[3]),popsize=int(sys.argv[4]),tol=1e-6)
    x=np.round(r.x,2);print(sys.argv[1],sd,'score',round(r.fun,1),x.tolist());print(score(x,True));print('  u',frame(x)[:,0].round(2),'v',frame(x)[:,1].round(2),'n',frame(x)[:,2].round(2),flush=True)
