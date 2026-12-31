import json
from wym import W,seg
S=json.load(open('/tmp/claude-0/s/999399459739/scratchpad/graffiti/narz/spots.json'))
for s in S: s['t']=round(min(seg((s['x'],s['z']),a,b) for a,b in zip(W,W[1:])))
if __name__=='__main__':
  import sys,collections
  b=[s for s in S if s['t']<=float(sys.argv[1]) and s['share']>0];print(len(S),len(b),collections.Counter((s['d'],s['zone']) for s in b))
  for s in sorted(b,key=lambda s:-s['l']*min(4,s['do']-s['od'])): 
    if s['do']-s['od']>=1.2 and s['l']>=float(sys.argv[2]): print(s['key'],s['d'],s['osm'],(s['x'],s['z']),'dl',s['l'],'od',s['od'],'do',s['do'],'seen',s['seen'],'lamp',s['lamp'],'t',s['t'])
