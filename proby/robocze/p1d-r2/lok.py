from sim import *
from scipy.ndimage import uniform_filter
# lokalne odchylenie jasności na ścianach (kafle 24 px, odch./średnia), mediana
R={'zdobienia':{'w':(820,40,1200,480),'g':[(900,40,1100,300),(1120,240,1260,420)]},'prog':{'w':(420,240,860,480),'g':[(380,250,560,440)]}}
def dev(a,b,t=24):
    x0,y0,x1,y1=b; l=(a@L7)[y0:y1,x0:x1]; v=[]
    for y in range(0,l.shape[0]-t+1,t):
        for x in range(0,l.shape[1]-t+1,t):
            q=l[y:y+t,x:x+t]
            if q.max()<.45: v.append(q.std()/max(q.mean(),1e-3))
    return np.median(v),len(v)
for n,r in R.items():
    W=np.asarray(Image.open(S+f'wizja/shots/pelna-moc-{n}.png').convert('RGB'))/255.
    print(n,'wizja %.3f'%dev(W,r['w'])[0],W.shape)
    for k in ('r1','r2','r4'):
        i,o=load(f'out/{k}-{n}'); print('  ',k,[('%.3f'%dev((i if k=='r1' else o)[...,:3]/255.,b)[0]) for b in r['g']])
