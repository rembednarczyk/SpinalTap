import json,copy
F=json.load(open('film.json')); P=json.load(open('przerw.json'))
def sh(n,keep,yaws,xs,cues=None,**k):
    s=copy.deepcopy(F[n]); g=s['figs'][0]
    s['figs']=[{**g,'at':[x,0,0],'yaw':y} for x,y in zip(xs,yaws)]
    s.update({'from':[0,1.5,5.2],'to':[0,1.22,0],'fov':.27,'w':1500,'h':720,'total':max(keep)+1,'keep':keep})
    if cues: s['cues']=cues; s.pop('aims',None)
    s.update(k); return s
X=(1.05,.35,-.35,-1.05); Y=(3.14,-2.5,-.9,0)
o={'w-ostrze':sh('ostrze-stoi',[14,17],Y,X),'w-karabin':sh('karabin-stoi',[20],Y,X),'w-palka':sh('palka-stoi',[17],(0,-.5,.6,-1.2),X)}
k=[c for c in P['smierc-ostrze-16']['cues'] if 'kill' in c][0]
o['w-smierc']=sh('ostrze-stoi',[21,22],Y,X,[{'at':6,'drawn':True},{**k,'at':22}])
import sys; json.dump(o,open(sys.argv[1],'w'))
