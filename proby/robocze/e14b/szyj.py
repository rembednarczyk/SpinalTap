"""Szafa ze stanu tuz przed nia: szafa.pkl i po.vrm."""
import sys,pickle,time;sys.path.insert(0,"/tmp/claude-0/s/999399459739/scratchpad/e14b")
from lib import *
import wardrobe as W
d,runs=pickle.load(open('stan2.pkl','rb'));f=object.__new__(model.Figure);f.__dict__=d
t=time.time();W.made(f,runs);print('czas %.0f s'%(time.time()-t));s=f.__dict__
pickle.dump((s,runs),open('szafa.pkl','wb'));print(f.save('po.vrm'))
