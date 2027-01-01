import json,sys
from importlib import import_module
m=import_module('mk-slad')
# trzy kamery naraz: 3/4, prawy bok, tył
def film(f,b,st,total=29,cues=None,keep=None,dx=1.15,**k):
    s=m.one(f,b,st); g=s['figs'][0]
    s['figs']=[{**g,'at':[dx,0,0],'yaw':.55},{**g,'at':[0,0,0],'yaw':-1.57},{**g,'at':[-dx,0,0],'yaw':3.5}]
    del s['trace']; s.update({'from':[0,1.35,5.2],'to':[0,1.0,0],'fov':.36,'w':960,'h':500,'total':total,'cues':cues or [{"at":1,"drawn":True}],'keep':keep or [0,4,7,10,12,13,15,18,21,24,28]},**k)
    return s
if __name__=='__main__':
    out={}
    for a in sys.argv[2:]:
        f,b,st=a.split('-'); out[a]=film(f,b,st)
    json.dump(out,open(sys.argv[1],'w'))
