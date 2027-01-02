from rend import *
import pickle,wholebody as W
def o(f):
    b=pickle.load(open(f,'rb'));return np.concatenate([q.p for q in b]),np.concatenate([b[0].t,b[1].t+len(b[0].p)])
A,B=o('cialo-r1.pkl'),o('cialo.pkl')
from scipy.spatial import ConvexHull
for y in np.arange(.1,1.29,.01):
    r=[]
    for p,t in(A,B):
        c=W.slice_at(p,t,y);c=c[abs(c[:,0])<.2];l=c[c[:,0]>0];r.append([c[:,0].max(),c[:,1].min(),c[:,1].max(),l[:,0].min(),ConvexHull(c).area if y>.8 else ConvexHull(l).area])
    d=(np.array(r[1])-r[0])*1000
    if abs(d).max()>.7: print('%.2f'%y,'bok %.1f przód %.1f tył %.1f wewn %.1f obwód %.1f'%tuple(d))
