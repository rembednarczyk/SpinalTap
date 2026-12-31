import sys,json,math
sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/graffiti/narz')
from miejsca import G
def z(n,x,z_): return min((g for g in G if g['n']==n),key=lambda g:math.hypot(g['x']-x,g['z']-z_))
def kam(g,d,k,fov=60,wys=None):
  a=g['yaw']+math.radians(k);sr=g['y']+g['lift']+g['h']/2;oy=g['y']+1.65
  return dict(oko=dict(x=round(g['x']+math.sin(a)*d,2),y=round(oy,2),z=round(g['z']+math.cos(a)*d,2)),cel=dict(x=g['x'],y=round(sr if d<13 or g['lift']>3 else (sr+oy)/2,2),z=g['z']),fov=fov)
K=dict(
 remur3=kam(z('remur',709,334),4.5,-15),remur10=kam(z('remur',709,334),10,-30),remur30=kam(z('remur',0,-264),30,10),
 nana3=kam(z('nana',311,13),4.5,15),nana10=kam(z('nana',311,13),10,18),
 akira3=kam(z('akira',797,364),4,10),akira10=kam(z('akira',797,364),10,22),akira30=kam(z('akira',5,-263),30,0),
 zuraw20=kam(z('zuraw',621,209),20,-22),karp20=kam(z('karp',700,324),20,-30),
 tagi=kam(z('vlepki',29,-125),5,10),sciana=kam(z('kleks',576,536),12,-30),grupa=kam(z('hebi',806,540),7,15))
L=json.load(open('/tmp/claude-0/s/999399459739/scratchpad/graffiti/lista.json'))
for n in ('kana-l27','throwup-kp25','wysoko-kp19'): K['dzis-'+n]=L['kadry'][n]
FE='&look=full,elewacje&crowd=off&traffic=off';N='weather=rain'+FE;D='weather=clear'+FE
f=[dict(kadry=['remur3','remur10','remur30','nana3','nana10','akira3','akira10','akira30','zuraw20','karp20','tagi','sciana','grupa'])]
for k in ('remur10','nana10','akira10','zuraw20','karp20','sciana'): f.append(dict(nazwa='dzien-'+k,kadr=k,godzina=13,parametry=D))
for k in ('nana10','remur3'): f.append(dict(nazwa='tel-'+k,kadr=k,parametry=N+'&quality=low'))
f.append(dict(nazwa='full-nana10',kadr='nana10',parametry='weather=rain&look=full&crowd=off&traffic=off'))
f.append(dict(nazwa='bez-nana10',kadr='nana10',parametry='weather=rain&crowd=off&traffic=off'))
for k in ('dzis-kana-l27','dzis-throwup-kp25','dzis-wysoko-kp19'): f.append(dict(nazwa=k,kadr=k,godzina=13,parametry=L['wspolne']['parametry']))
json.dump(dict(rozmiar=[1280,720],wspolne=dict(parametry=N,godzina=22),kadry=K,zdjecia=f),open('/tmp/claude-0/s/999399459739/scratchpad/graffiti/l-ci.json','w'),indent=1)
print(sum(len(q.get('kadry',[1])) for q in f))
