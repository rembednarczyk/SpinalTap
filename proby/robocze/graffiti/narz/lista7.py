import sys,json,math,contextlib,io
sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/graffiti/narz')
from miejsca import G
def z(n,x,z_): return min((g for g in G if g['n']==n),key=lambda g:math.hypot(g['x']-x,g['z']-z_))
def kam(g,d,k,fov=60):
  a=g['yaw']+math.radians(k);sr=g['y']+g['lift']+g['h']/2;oy=g['y']+1.65
  return dict(oko=dict(x=round(g['x']+math.sin(a)*d,2),y=round(oy,2),z=round(g['z']+math.cos(a)*d,2)),cel=dict(x=g['x'],y=round(sr if d<13 or g['lift']>3 or g['h']>4 else (sr+oy)/2,2),z=g['z']),fov=fov)
r,n,a,zu,ka=z('remur',346,-41),z('nana',708,171),z('akira',704,167),z('zuraw',1113,239),z('karp',646,715)
def scian(x,z_,d,k): return kam(dict(x=x,z=z_,**{q:min(G,key=lambda g:math.hypot(g['x']-x,g['z']-z_))[q] for q in('yaw','y')},lift=.5,h=2),d,k)
g1=z('gzyms',611,179)
K=dict(remur4=kam(r,4.5,-10),remur10=kam(r,10,-20),remur30=kam(r,20,-30),nana4=kam(n,4.5,10),nana_akira10=kam(n,10,-20),nana30=kam(n,22,-30),akira4=kam(a,4,-8),zuraw=kam(zu,20,-10),karp=kam(ka,23,-15),
 warstwy1=scian(577.5,543.7,8,8),warstwy2=scian(743.5,489.5,8,-10),warstwy3=scian(781,366,9,15),deptak=scian(28.9,-128.8,7,12),jutro=scian(594,535,14,-15),
 zgrzyt=scian(1040.5,635.5,7,10))
FE='&look=full,elewacje&crowd=off&traffic=off';N='weather=rain'+FE;D='weather=clear'+FE
f=[dict(kadry=list(K))]+[dict(nazwa='dzien-'+k,kadr=k,godzina=13,parametry=D) for k in K if k not in('nana30','remur30','akira4')]
for k in ('remur4','warstwy1','nana_akira10'): f.append(dict(nazwa='tel-'+k,kadr=k,parametry=N+'&quality=low'))
f.append(dict(nazwa='full-nana',kadr='nana_akira10',parametry='weather=rain&look=full&crowd=off&traffic=off'));f.append(dict(nazwa='bez-nana',kadr='nana_akira10',parametry='weather=rain&crowd=off&traffic=off'))
L=json.load(open('/tmp/claude-0/s/999399459739/scratchpad/graffiti/lista.json'))
for k in('mural-l27','throwup-kp25','wysoko-kp19'): K[k]=L['kadry'][k];f.append(dict(nazwa='dzis-'+k,kadr=k,godzina=13,parametry=L['wspolne']['parametry']))
json.dump(dict(rozmiar=[1280,720],wspolne=dict(parametry=N,godzina=22),kadry=K,zdjecia=f),open('/tmp/claude-0/s/999399459739/scratchpad/graffiti/l-7.json','w'),indent=1);print(len(f)-1+15)
