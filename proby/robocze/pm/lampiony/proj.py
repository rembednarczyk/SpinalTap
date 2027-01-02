import re,math,json,sys
import numpy as np
T=open('/home/user/SpinalTap/.claude/worktrees/lampiony/packages/engine/src/renderer/mapcity/lantern-lines.ts').read()
L=[[None if t.strip()=='null' else float(t) for t in m.split(',')] for m in re.findall(r'^    \[([-\d., null]+)\],',T,re.M)]
C=['amber','magenta','turq','verm','violet']
def spots(l,first=.8):
    a=np.array([l[0]+math.cos(math.radians(l[7]))*.1,l[1],l[2]+math.sin(math.radians(l[7]))*.1]);b=np.array([l[3]+math.cos(math.radians(l[8]))*.1,l[4],l[5]+math.sin(math.radians(l[8]))*.1])
    sag=.35+.035*np.linalg.norm(b-a);t=np.linspace(0,1,2001)[:,None];p=a+(b-a)*t;p[:,1]-=(sag*4*t*(1-t))[:,0]
    run=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];s=np.arange(first,run[-1]-.6,1.55)
    q=np.array([p[np.searchsorted(run,x)] for x in s]);q[:,1]-=.27;return q,p
def cam(k):
    o=np.array([k['oko'][c] for c in'xyz']);g=np.array([k['cel'][c] for c in'xyz'])-o;g/=np.linalg.norm(g)
    r=np.array([g[2],0,-g[0]]);r/=np.linalg.norm(r);u=np.cross(g,r);f=360/math.tan(math.radians(k['fov']/2))
    def P(q):
        d=q-o;z=d@g;return np.stack([640+d@r/z*f,360-d@u/z*f,z],-1),f
    return P
if __name__=='__main__':
    K=json.load(open('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/k.json'));K.update(json.load(open('noc.json'))['kadry'])
    for n,box in dict(ceb=(540,60,700,290),mural15=(540,200,760,480),mural=(0,0,1280,720),ceb304=(0,0,1,1)).items():
        P=cam(K[n])
        for i,l in enumerate(L):
            if l[6] is None: continue
            q,_=P(spots(l)[0])
            for j,(x,y,z) in enumerate(q):
                if z>0 and box[0]<x<box[2] and box[1]<y<box[3] and n!='mural': print(n,'kabel',i,C[int(l[6])],l[:6],'nr',j,round(x),round(y),round(z,1))
