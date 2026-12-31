import sys;sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/graffiti/narz')
from miejsca import G,dom
import math
for c in G:
  c['nb']=[b for b in G if math.dist((b['x'],b['z']),(c['x'],c['z']))<16 and abs((b['yaw']-c['yaw']+3.14159)%6.28318-3.14159)<.5]
s=sorted(G,key=lambda c:-len(c['nb']))
seen=[]
for c in s:
  if any(math.dist((b['x'],b['z']),(c['x'],c['z']))<30 for b in seen): continue
  seen.append(c)
  if len(seen)>28: break
  print(round(c['x'],1),c['y'],round(c['z'],1),round(c['yaw'],2),c['dz'],dom((c['x'],c['z'])),[(b['n'],round(b['x'],1),round(b['z'],1),b['w'],b['lift'],b['age'],b['glow']) for b in c['nb']])
