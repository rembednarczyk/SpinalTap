import json,numpy as np,itertools
V={k:json.load(open(f'r4v/{k}.json')) for k in('ostrze-desk','ostrze-pion','ostrze-tel')}
def rot(rx,ry,rz):
    c,s=np.cos,np.sin
    Rz=np.array([[c(rz),s(rz),0],[-s(rz),c(rz),0],[0,0,1]]);Rx=np.array([[1,0,0],[0,c(rx),s(rx)],[0,-s(rx),c(rx)]]);Ry=np.array([[c(ry),0,-s(ry)],[0,1,0],[s(ry),0,c(ry)]])
    return Rz@Rx@Ry
ease={'s':lambda d:d*d*(3-2*d),'l':lambda d:d,'m':lambda d:.5*d+.5*d*d*(3-2*d)}
def run(v,right,down,tip,roll,e='s',ahead=0,N=22):
    P=np.array(v['pts'])[::7]; th=np.tan(v['fov']/2); top=[];tp=[]; n=int(round(.35*60))
    k=None
    for i in range(n+1):
        d=min(1,i/n); a=1-ease[e](d); X=P@rot(v['rot'][0]+a*tip,v['rot'][1],v['rot'][2]+a*roll)+np.array(v['pos'])+np.array([a*right,-a*down,a*ahead]); z=X[:,2]; ok=z>.05
        x=(X[:,0]*v['sp'][0]/(z*th*v['aspect'])+1)/2; y=(X[:,1]*v['sp'][1]/(z*th)+1)/2
        ins=ok&(x>=0)&(x<=1)&(y>=0)&(y<=1)
        top.append(y[ins].max() if ins.any() and d>.02 else 0.); tp.append((x,y,ok))
    t=np.argmax(P[:,1]); tip_=[(x[t],y[t]) if ok[t] else None for x,y,ok in tp]
    st=max((np.hypot(b[0]-a[0],b[1]-a[1]) for a,b in zip(tip_,tip_[1:]) if a and b and (0<=a[1]<=1 and 0<=a[0]<=1 or 0<=b[1]<=1 and 0<=b[0]<=1)),default=0)
    return max(abs(b-a) for a,b in zip(top,top[1:])),st,top,tip_
if __name__=='__main__':
    for k,v in V.items(): print(k,{q:v[q] for q in('pos','rot','sp','fov')},np.array(v['pts']).min(0),np.array(v['pts']).max(0)); print(run(v,.1,.6,.9,0)[:2])
    B=[]
    for e in('s','m','l'):
        for r,d,t,z,ah in itertools.product((-.1,.1,.3,.5),(.45,.6,.8,1.),(-.3,0,.3,.6),(0,-.3,-.6,-1),(0,.15)):
            q=[run(v,r,d,t,z,e,ah) for v in V.values()]; B.append((max(max(a[0],a[1]) for a in q),max(a[0] for a in q),e,r,d,t,z,ah,[round(100*a[0]) for a in q],[round(100*a[1]) for a in q]))
    B.sort(key=lambda q:q[1]); [print(q) for q in B[:12]]; B.sort(key=lambda q:q[0]); print(); [print(q) for q in B[:12]]
    print(); [print(q) for q in [q for q in B if q[2]=='s'][:8]]
