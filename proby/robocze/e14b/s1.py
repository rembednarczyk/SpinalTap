import sys;sys.path.insert(0,"/tmp/claude-0/s/999399459739/scratchpad/e14b")
from lib import *
import wardrobe as W, wholebody as wb
d,runs=pickle.load(open('stan2.pkl','rb'));f=object.__new__(model.Figure);f.__dict__=d
rest=f.parts[f'reszta {model.BODY}'];a=runs['Shoes_01'];s=W.piece(rest,slice(a[0],sum(a)))
d2,_=pickle.load(open('szafa.pkl','rb'));new=[q for q in d2['unseen'] if q.extras.get('czesc')=='buty'][0];tr=[q for q in d2['unseen'] if q.extras.get('czesc')=='spodnie'][0]
bare=np.concatenate([q.p for q in f.unseen[:2]]);bt=np.concatenate([f.unseen[0].t,f.unseen[1].t+len(f.unseen[0].p)])
k=pieces(s)
for i in np.unique(k): q=W.piece(s,k==i);print(i,len(q.t),q.p.min(0).round(3),q.p.max(0).round(3),np.unique(q.p[:,1].round(3))[:40])
T=np.radians([-135,-90,-45,0,45,90,135,180])
def prof(p,t,y,mid):
    c=wb.slice_at(p,t,y);c=c[(c[:,0]>0)&(c[:,0]<.2)]
    if len(c)<4: return None
    o=c-mid;an=np.arctan2(*o.T);r=np.linalg.norm(o,axis=1);return [round(1000*max([v for v,u in zip(r,an) if abs((u-x+np.pi)%(2*np.pi)-np.pi)<.15] or [0]),0) for x in T]
for y in (.24,.23,.22,.21,.2,.19,.182,.176,.17,.16,.15,.14,.13,.12,.11,.1,.09):
    c=wb.slice_at(bare,bt,y);c=c[(c[:,0]>0)&(c[:,0]<.2)];m=(c.min(0)+c.max(0))/2
    print(y,'cialo',prof(bare,bt,y,m),'but dzis',prof(s.p,s.t,y,m),'nowy',prof(new.p,new.t,y,m),'spod',prof(tr.p,tr.t,y,m))
for y in (.34,.32,.3,.29,.28,.27,.26,.25):
    c=wb.slice_at(bare,bt,y);c=c[(c[:,0]>0)&(c[:,0]<.2)];m=(c.min(0)+c.max(0))/2;print(y,'cialo',prof(bare,bt,y,m),'spod',prof(tr.p,tr.t,y,m))
top=f.parts['gora']
import neckline;from sewing import *
front=W.piece(top,np.isin(pieces(top),neckline.shirt_of(top,pieces(top))));c=colour_of(front);a_=np.asarray(front.image.convert('RGB'));print('bluzka',c)
for m in (.95,.9,.8,.73,.7,.6,.55,.5,.4):
    u=plain(front,c*m);print(m,(c*m).round(),a_[int(u[1]*a_.shape[0]),int(u[0]*a_.shape[1])])
bot=f.parts['dol'];c=colour_of(bot);a_=np.asarray(bot.image.convert('RGB'));print('spodnie',c)
for m in (.85,.8,.7,.55,.4):
    u=plain(bot,c*m);print(m,(c*m).round(),a_[int(u[1]*a_.shape[0]),int(u[0]*a_.shape[1])])
