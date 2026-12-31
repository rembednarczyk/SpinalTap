import sys,json,math;sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/graffiti/narz')
from miejsca import G
from kamery import kam
from widok import wolne
def g(n,x,z): return min([a for a in G if a['n']==n],key=lambda a:math.hypot(a['x']-x,a['z']-z))
K={}
def k(nz,a,opts):
  for d,b in opts:
    if wolne(a,d,b): K[nz]=kam(a,d,b);print(nz,a['n'],d,b,a['yaw']);return
  print('BRAK',nz); K[nz]=kam(a,*opts[0])
k('gzyms',g('gzyms',562,544),[(11,-3),(11,3),(10,0)])
k('jutro',g('mgla',594,535),[(14,3),(13,0),(10,0)])
k('kabel',g('kabel',1042,622),[(11,3),(10,0)])
k('hebi80',g('hebi',80,-180),[(7,2),(6,0),(5,0)])
k('deptak',g('tag-oko',30,-121),[(6,3),(6,-3),(5,0)])
D="weather=clear&look=full,elewacje&crowd=off&traffic=off";N="weather=rain&look=full,elewacje&crowd=off&traffic=off"
z=[dict(nazwa=n,kadr=n,godzina=h,parametry=p) for n,h,p in [('gzyms',22,N),('jutro',13,D),('kabel',22,N),('hebi80',22,N),('deptak',13,D)]]
z.append(dict(nazwa='tel-jutro',kadr='jutro',godzina=13,parametry=D+'&quality=low'))
json.dump(dict(rozmiar=[1280,720],wspolne=dict(parametry=N,godzina=22),kadry=K,zdjecia=z),open(sys.argv[1],'w'),indent=1)
