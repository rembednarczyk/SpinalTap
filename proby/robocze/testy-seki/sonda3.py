import sys; sys.path.insert(0,'/home/user/SpinalTap/.claude/worktrees/seki-testy-ci/tools/blender/characters/test')
from test_wardrobe import *
over=wardrobe.over; fk=wardrobe.fork
got={}
def spy(part,body,arms,least,most=.012,share=None):
    b=part.p.copy(); over(part,body,arms,least,most,share)
    if least==wardrobe.OVER_SKIN['spodnie']: got['b'],got['a'],got['s']=b,part.p.copy(),share
wardrobe.over=spy
import time
for rounds in (8,12,16,24):
  for off in (False,True):
    wardrobe.fork=(lambda p: np.ones((len(p),3))) if off else fk
    real=wardrobe.ROUNDS
    import test_wardrobe as T
    fig=None
    src=sewn.__code__
    # ROUNDS is set to 4 inside sewn: patch over's global through spy
    def spy2(*a,**k):
        old=wardrobe.ROUNDS; wardrobe.ROUNDS=rounds; spy(*a,**k); wardrobe.ROUNDS=old
    wardrobe.over=spy2
    t=time.time(); sewn("spodnie"); print(round(time.time()-t,1),"s",end=" ")
    b,a=got['b'],got['a']; share=fk(b); full=share[:,0]<.02
    m=np.abs(a-b)*1000; hor=np.hypot(m[:,0],m[:,2])
    print(rounds,'bez' if off else 'z','strefa',full.sum(),'poziomo max/p90',hor[full].max().round(3),np.percentile(hor[full],90).round(3),'pion',m[full,1].max().round(3),'poza strefa',hor[~full].max().round(2), b[full][hor[full].argmax()].round(3))
