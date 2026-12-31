import sys,json,math
sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/graffiti/narz')
from miejsca import G
from wid3 import B,wsrod,tnie
def z(n,x,z_): return min((g for g in G if n in(None,g['n'])),key=lambda g:math.hypot(g['x']-x,g['z']-z_))
def wolne(c,k):
  o=(k['oko']['x'],k['oko']['z'])
  if any(b[0]<o[0]<b[1] and b[2]<o[1]<b[3] and wsrod(b[4],o) for b in B): return False
  return all(b[5]<k['oko']['y']+(k['cel']['y']-k['oko']['y'])*t for b in B if b[0]<c[0]+45 and b[1]>c[0]-45 and b[2]<c[1]+45 and b[3]>c[1]-45 for t in tnie(o,c,b[4]))
def kam(g,d,k,bok=0,fov=60):
  for kk in (k,k-10,k+10,k-20,k+20,k-32,k+32,k-45,k+45):
    a=g['yaw']+math.radians(kk);x,zz=g['x']+math.cos(g['yaw'])*bok,g['z']-math.sin(g['yaw'])*bok
    sr=g['y']+g['lift']+g['h']/2;oy=g['y']+1.65
    r=dict(oko=dict(x=round(x+math.sin(a)*d,2),y=round(oy,2),z=round(zz+math.cos(a)*d,2)),cel=dict(x=round(x,2),y=round(sr if d<13 or g['lift']>3 or g['h']>4 else (sr+oy)/2,2),z=round(zz,2)),fov=fov)
    c=(x+math.sin(g['yaw'])*.3,zz+math.cos(g['yaw'])*.3)
    if wolne(c,r):
      if kk!=k: print('kat',g['n'],d,k,'->',kk)
      return r
  print('ZASLONIETE',g['n'],g['x'],g['z'],d);return r
r,n,a,zu,ka=z('remur',704,168),z('nana',346,-42),z('akira',709,171),z('zuraw',1113,239),z('karp',377,64)
K=dict(remur4=kam(r,4.8,-10),remur_akira10=kam(r,9.5,0,2.5),remur20=kam(r,16,-20),nana4=kam(n,4.2,8),nana10=kam(n,10,-15,2),
 akira4=kam(a,4,-8),karp10=kam(ka,10,10),karp23=kam(ka,23,-12),karp_trasa=kam(ka,50,-10,0,40),karp_szczyt=kam(z('karp',149,409),14,10),
 zuraw=kam(zu,20,-10),zuraw_maly=kam(z('zuraw',359,259),15,10),
 trasa_warstwy_b=kam(z(None,355.8,-11.4),7,-8),trasa_warstwy=kam(z('neko',469,195),7.5,-20),trasa_warstwy15=kam(z('neko',469,195),14,-15),
 warstwy_lampa=kam(z(None,781,365),8,12),warstwy_targ=kam(z(None,580,543),8,8),warstwy_kabel=kam(z('kabel',744,491),8,-8),zgrzyt=kam(z('zgrzyt',1039,635),7,10),
 deptak=kam(z(None,28.5,-132),7,12),deptak2=kam(z('cebularz',104,-120),6,5),gzyms25=kam(z('gzyms',765,24),22,10),jutro=kam(z('jutro',709,336),12,-10),
 koziolek=kam(z('koziolek',679,249),3,8),mgielka=kam(z('hebi',77,-180),4,5,-1),nabrzeze=kam(z(None,2535,94),4,8))
FE='&look=full,elewacje&crowd=off&traffic=off';N='weather=rain'+FE;D='weather=clear'+FE
nie_dzien=('remur20','akira4','trasa_warstwy15','nabrzeze');nie_noc=('mgielka','koziolek')
f=[dict(kadry=[k for k in K if k not in nie_noc])]+[dict(nazwa='dzien-'+k,kadr=k,godzina=13,parametry=D) for k in K if k not in nie_dzien]
for k in ('remur4','karp10','trasa_warstwy'): f.append(dict(nazwa='tel-'+k,kadr=k,parametry=N+'&quality=low'))
f.append(dict(nazwa='tel-dzien-karp',kadr='karp10',godzina=13,parametry=D+'&quality=low'))
f.append(dict(nazwa='full-remur',kadr='remur_akira10',parametry='weather=rain&look=full&crowd=off&traffic=off'));f.append(dict(nazwa='bez-remur',kadr='remur_akira10',parametry='weather=rain&crowd=off&traffic=off'))
L=json.load(open('/tmp/claude-0/s/999399459739/scratchpad/graffiti/lista.json'))
for k in('mural-l27','throwup-kp25','wysoko-kp19'): K[k]=L['kadry'][k];f.append(dict(nazwa='dzis-'+k,kadr=k,godzina=13,parametry=L['wspolne']['parametry']))
json.dump(dict(rozmiar=[1280,720],wspolne=dict(parametry=N,godzina=22),kadry=K,zdjecia=f),open('/tmp/claude-0/s/999399459739/scratchpad/graffiti/l-8.json','w'),indent=1);print(len(f)-1+len(f[0]['kadry']))
