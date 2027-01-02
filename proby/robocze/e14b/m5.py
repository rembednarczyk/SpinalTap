import sys;sys.path.insert(0,"/tmp/claude-0/s/999399459739/scratchpad/e14b")
from lib import *
import wardrobe as W, neckline
d,runs=pickle.load(open('stan2.pkl','rb'));f=object.__new__(model.Figure);f.__dict__=d
def look(n,part,cs):
    a=np.asarray(part.image.convert('RGB'))
    for c in cs:
        s=W.plain(part,np.array(c,float));print(n,c,'->',a[int(s[1]*a.shape[0]),int(s[0]*a.shape[1])],s.round(3))
top=f.parts['gora'];k=pieces(top);sh=W.piece(top,np.isin(k,neckline.shirt_of(top,k)))
print('bluzka',W.colour_of(sh),'spodnie',W.colour_of(f.parts['dol']))
c=W.colour_of(sh);look('gora',sh,[c,c*.9,c*.8,c*.7,c*.55,c*.4])
c=W.colour_of(f.parts['dol']);look('dol',f.parts['dol'],[c,c*.85,c*.7,c*.55,c*.4])
