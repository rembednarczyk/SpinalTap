src=open('/tmp/claude-0/s/999399459739/scratchpad/postacie-drobne/opt2.py').read().split('def score')[0]
exec(src)
N=['Index','Middle','Ring','Little']
G={}
for c in casts:
    for k in N+['Hand']:
        G[(c,k)]=[{n:v for n,v in F[(c,f)].items() if k in n} for f in fs]
def fing(c,b):
    out={}
    for k,f in zip(N,b):
        i=min(int(f*10),7);a=f*10-i;A,B_=G[(c,k)][i],G[(c,k)][i+1]
        for n in A: out[n]=A[n]*(1-a)+B_[n]*a
    out.update(G[(c,'Hand')][3]); return out
TH=[(0,1),(.25,.75),(.5,.75),(.75,.75),(.5,1)]
def score(x,detail=False,thumbs=TH):
    M=frame(x);n=M[:,2]; tot=max(0,.8-n@text)*200+max(0,.6-n@talk)*150; rep=[]
    tot+=sum(max(0,abs(x[6+i]-x[7+i])-.15) for i in range(3))*60
    for c in casts:
        s=L[c]/64;C=np.array([x[3]*s,50+x[4]*s,x[5]*s]); C=C-n*x[10]   # x10: constant lift in mm, not scaled
        fi=fing(c,x[6:10]); D={k:sdf((v-C)@M) for k,v in fi.items()}
        pf={k:max(0,-min(v.min() for q,v in D.items() if k in q)) for k in N+['Hand']}
        g={k:min(v.min() for q,v in D.items() if k in q) for k in N}; palm=D['R_Hand'].min(); pn=((fi['R_Hand']-C)@M)[:,2].mean()
        tot+=sum(p*12+0*p for p in pf.values())+sum(max(0,v-1.5) for v in g.values())*.6+max(0,palm-2)*.4+max(0,pn+10)
        w=[]
        for r,t in thumbs:
            q={k:(v-C)@M for k,v in T[(c,r,t)].items()};A=np.concatenate(list(q.values()));p=max(0,-sdf(A).min());tip=q['R_Thumb3'];h=tip[:,2].min()-6
            off=max(0,abs(tip[:,0].mean())-28)+max(0,abs(tip[:,1].mean())-60); tot+=(p*14+max(0,-h)+max(0,h-10)*.15+off*(.3 if (r,t)==(0,1) else 1.5))/len(thumbs);w.append('%.1f/%.0f/%.0f'%(p,h,off))
        rep.append('   %s pen %s gap %s palm %.1f thumb %s'%(c,{k[:2]:round(v,1) for k,v in pf.items()},[round(float(v),1) for v in g.values()],palm,' '.join(w)))
    return (rep,n.round(2),(n@text).round(2),(n@talk).round(2)) if detail else tot

LP={}
for e in json.load(open('/tmp/claude-0/s/999399459739/scratchpad/postacie-drobne/left.json')):
    if e['cast'] in('akane','ume','hina'): LP.setdefault(e['cast'],[]).append(np.array(e['pts'])+[0,50,0])
def left(x,det=False):
    M=frame(x);n=M[:,2];tot=0;o=[]
    for c,fr in LP.items():
        s=L[c]/64;C=np.array([x[3]*s,50+x[4]*s,x[5]*s])-n*x[10]
        A=np.concatenate(fr);d=sdf((A-C)@M).reshape(len(fr),-1).min(1)
        tot+=np.clip(3-d,0,None).sum()*6/len(fr)+max(0,3-d.min())*4;o.append((c,round(float(d.min()),1),int((d<0).sum())))
    return o if det else tot*W
TH=[(0,1),(.25,.75),(.5,.75),(.5,1),(.25,1)]
x0=np.array([31.,19.,-50.,-30.,-90.,-6.,.16,.24,.36,.44,-7.5]);w=np.array([22,18,45,16,25,18,.03,.12,.12,.12,3])
import sys
W=float(sys.argv[2])
for sd in (int(sys.argv[1]),):
    r=differential_evolution(lambda x:score(x,False,TH)+left(x),[(a-b,a+b) for a,b in zip(x0,w)],seed=sd,maxiter=90,popsize=6,tol=1e-6)
    x=np.array([*r.x[:6].round(0),*r.x[6:10].round(2),r.x[10].round(1)])
    print(round(r.fun,1),x.tolist(),left(x,True));rep=score(x,True,TH);print(*rep[1:]);print('\n'.join(rep[0]));print('axes u,v,n',frame(x).T.round(2).tolist(),flush=True)
