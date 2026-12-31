"""kamery.py plik.json nazwa=wzor,odleglosc[,bok][,nr] ...  : kamery patrzące na dany malunek (nr: który z kolei, od najbliższego ziemi)."""
import sys,json,math
sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/graffiti/narz')
from miejsca import G
def kam(g,d,bok=0.0,fov=60):
  nx,nz=math.sin(g['yaw']),math.cos(g['yaw']);sr=g['y']+g['lift']+g['h']/2
  tx,tz=nz,-nx
  return dict(oko=dict(x=round(g['x']+nx*d+tx*bok,2),y=round(g['y']+1.65,2),z=round(g['z']+nz*d+tz*bok,2)),cel=dict(x=g['x'],y=round(sr if d<12 else (sr+g['y']+1.65)/2,2),z=g['z']),fov=fov)
def wez(w,nr=0,near=None):
  l=[g for g in G if g['n']==w]
  l.sort(key=lambda g: g['lift']) if near is None else l.sort(key=lambda g: math.hypot(g['x']-near[0],g['z']-near[1]))
  return l[nr]
if __name__=='__main__':
  out={}
  for a in sys.argv[2:]:
    n,r=a.split('=');w,*p=r.split(',');p=[float(q) for q in p]+[0,0,0][len(p)-1:]
    near=None
    out[n]=kam(wez(w,int(p[2])),p[0],p[1]);print(n,wez(w,int(p[2])))
  json.dump(dict(rozmiar=[1280,720],wspolne=dict(parametry='weather=rain&look=full,elewacje',godzina=22),kadry=out,zdjecia=[dict(kadry=list(out))]),open(sys.argv[1],'w'),indent=1)
