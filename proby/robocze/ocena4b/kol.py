import json,numpy as np
J=json.load(open('J.json'));K=json.load(open('kosci.json'))
def dev(h,k,a,right):
    d=a-h;d/=np.linalg.norm(d);b=(k-h)-d*np.dot(k-h,d);f=np.cross(right,d);f/=np.linalg.norm(f)+1e-9
    return np.dot(b,f),np.linalg.norm(b)
sg=None
def run(name,frames,get,t0,fps,sgn):
    for side in(0,1):
        L=[];
        for i,f in enumerate(frames):
            h,k,a,r=get(f,side);s,n=dev(h,k,a,r);L.append(s*sgn)
        L=np.array(L);bad=np.where(L<-.04)[0]
        if len(bad):
            # odcinki
            seg=np.split(bad,np.where(np.diff(bad)>1)[0]+1)
            print(name,'LP'[side],[(round((s[0]-t0)/fps,2),round((s[-1]-t0)/fps,2),round(float(L[s].min()),2)) for s in seg])
def gj(f,s):
    f=np.array(f);o=54+5*s;return f[o],f[o+1],f[o+2],f[59]-f[54]
g0=J['kaito/upadek-stoi-tyl-glowa'][0]
h,k,a,r=gj(g0,0);S=np.sign(dev(h,k,a,r)[0])
for n,F in J.items():run(n,F,gj,9,30,S)
def gk(f,s):
    q=lambda n:np.array(f[n]);p=('Left','Right')[s];return q(p+'UpLeg'),q(p+'Leg'),q(p+'Foot'),q('RightUpLeg')-q('LeftUpLeg')
h,k,a,r=gk(K['deathRight']['k'][0],0);S2=np.sign(dev(h,k,a,r)[0])
for n,v in K.items():run('WZOR '+n,v['k'],gk,0,30,S2)
