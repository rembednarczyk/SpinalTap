from g import *
from scipy.spatial import ConvexHull
gs={k:G(p) for k,p in M.items()}
for k,g in gs.items(): print(k,len(g.J['materials']),sum(len(q['T']) for l in g.parts.values() for q in l),{n[-22:]:(sum(len(q['T']) for q in l),[q['mesh'] for q in l]) for n,l in g.parts.items()})
def tors(q,xm=.165): return q[np.abs(q[:,0])<xm]
print('kurtka: y | przed szer gl obw | po szer gl obw | roznica | L-P asymetria po')
R={}
for y in np.arange(.94,1.27,.02):
    r=[]
    for k in('przed','po'):
        t=gs[k].find('Tops')[0];q=tors(cut(t['P'],t['T'],y+.0003));r+=[np.ptp(q[:,0])*100,np.ptp(q[:,1])*100,ConvexHull(q).area*100]
    R[y]=r;print(f'{y:.2f}',np.round(r,1),'d',round(r[3]-r[0],2),round(q[:,0].min()*100,2),round(q[:,0].max()*100,2))
print('spodnie/pas')
for y in np.arange(.80,1.0,.02):
    q=np.concatenate([cut(t['P'],t['T'],y+.0003) for t in gs['po'].find('Bottoms')]);q=q[np.abs(q[:,0])<.3]
    if len(q)>4: print(f'{y:.2f}',np.ptp(q[:,0])*100,np.ptp(q[:,1])*100,ConvexHull(q).area*100)
print('wlosy')
for y in np.arange(1.32,1.62,.02):
    r=[]
    for k in('przed','po'):
        h=[t for t in gs[k].find('hair')];q=np.concatenate([cut(t['P'],t['T'],y+.0003) for t in h]);r+=[q[:,0].min()*100,q[:,0].max()*100,np.ptp(q[:,0])*100] if len(q) else [0,0,0]
    f=np.concatenate([cut(t['P'],t['T'],y+.0003) for t in gs['po'].find('face') if 'SKIN' in t.get('n','SKIN')]) if gs['po'].find('face') else np.zeros((0,2))
    print(f'{y:.2f}',np.round(r,2),'d',round(r[5]-r[2],2),'glowa',np.round(np.ptp(f[:,0])*100,2) if len(f) else '-')
for k,g in gs.items():
    al=np.concatenate([q['P'][np.unique(q['T'])] for l in g.parts.values() for q in l]);h=np.concatenate([q['P'][np.unique(q['T'])] for q in g.find('hair')]);print(k,'wzrost',np.ptp(al[:,1]),'wlosy y',h[:,1].min(),h[:,1].max(),'szer',np.ptp(h[:,0]))
fs=np.concatenate([q['P'][np.unique(q['T'])] for q in gs['po'].find('Face')]);print('twarz y',fs[:,1].min(),fs[:,1].max())
