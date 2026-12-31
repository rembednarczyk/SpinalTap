import sys;sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/graffiti/narz')
from wym import *
ZN=('karp','zuraw','remur','nana','akira','tag-remur','tag-nana','tag-akira')
for g in sorted(G,key=tp):
  if g['n'] in ZN and (tp(g)<=50 or g['n'] in('karp','zuraw')): print(g['n'],g['x'],g['z'],'w',g['w'],'lift',g['lift'],'L',round(g['L'],1),'trasa',round(tp(g)),g['zone'],g['W'],round(g['yaw'],2))
