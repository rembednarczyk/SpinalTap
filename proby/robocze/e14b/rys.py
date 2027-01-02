"""arkusz roboczy: rys.py [części] [kąty] ; każda część osobno na ciele; wnętrze materiału bez podszewki na różowo"""
import sys;sys.path.insert(0,"/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/e14b")
from lib import *
d,runs=pickle.load(open('szafa.pkl','rb'));f=object.__new__(model.Figure);f.__dict__=d
which=sys.argv[1].split(',');turns=[int(x) for x in sys.argv[2].split(',')];tilt=float(sys.argv[3]) if len(sys.argv)>3 else 0
body=[q for q in f.unseen if q.mesh=='Cialo.baked'];of=lambda n:[q for q in f.unseen if q.extras.get('czesc')==n]
W=int(1600/len(turns));H=int(W*1.75)
g=[np.hstack([view(f,body+[q for m in n.split('+') for q in of(m)],x,size=(W,H),half=.84,tilt=tilt) for x in turns]) for n in which]
Image.fromarray(np.vstack(g)).save('/root/wzor-seki/e14b/tmp.png')
