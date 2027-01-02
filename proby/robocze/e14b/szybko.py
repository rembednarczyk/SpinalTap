"""Podglad bez przegladarki: wybrane czesci na ciele, zblizenie."""
import sys;sys.path.insert(0,"/tmp/claude-0/s/999399459739/scratchpad/e14b")
from lib import *
import wholebody
d,runs=pickle.load(open('szafa.pkl','rb'));f=object.__new__(model.Figure);f.__dict__=d
b=[q for q in f.unseen if q.mesh=='Cialo.baked'];b[0].image=b[1].image=None;b[0].col=(214,178,158);b[1].col=(44,42,66)
R=[]
for n,y,h in (('bluzka',1.15,.17),('spodnie',.24,.17),('buty',.17,.17)):
    o=[q for q in f.unseen if q.extras.get('czesc')==n]
    R.append(np.hstack([view(f,b+o,x,mid=(0,y,0),half=h,size=(400,400)) for x in (0,45,90,180)]))
Image.fromarray(np.vstack(R)).save('/root/wzor-seki/e14b/szybko.png')
