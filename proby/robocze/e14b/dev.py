import sys;sys.path.insert(0,"/tmp/claude-0/s/999399459739/scratchpad/e14b")
from lib import *
import wardrobe,time
d,runs=pickle.load(open('stan2.pkl','rb'));f=object.__new__(model.Figure);f.__dict__=d
t=time.time();wardrobe.made(f,runs);print('czas %.1f s'%(time.time()-t))
if len(sys.argv)>1: print('plik',f.save(sys.argv[1]))
pickle.dump((f.__dict__,runs),open('szafa.pkl','wb'))
