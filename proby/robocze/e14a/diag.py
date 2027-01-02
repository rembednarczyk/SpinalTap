import sys,pickle,numpy as np
sys.argv=['x'];src=open('dev.py').read().split("t=time.time()")[0];exec(src)
import faulthandler;faulthandler.cancel_dump_traceback_later()
from wholebody import *
body=joined(taken('base-female.vrm',(0,2)));p,j,w,t,uv=with_feet(body,taken('mori.vrm',(1,)))
def prof(p,name):
    print(name)
    for y in np.arange(.77,.95,.015):
        c=slice_at(p,t,y);c=c[(np.abs(c[:,0])<.2)]
        a=[]
        for d in((1,0),(.7071,.7071),(.7071,-.7071),(0,1)): a.append(round(float((c@np.array(d)).max())*1000))
        print('%.3f bok %d  tyl-ukos %d przod-ukos %d tyl %d'%(y,*a))
a=shape.figured(d(p)) if callable(d) else None
prof(p,'wzorzec');prof(a,'pole');b=drawn(lowered(a),t);prof(b,'tabele');c=taut(b,t);prof(c,'napięte');prof(drawn(c,t),'koniec')
