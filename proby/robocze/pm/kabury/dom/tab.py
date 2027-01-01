import json,sys
for l in open(sys.argv[1]).read().split('\n'):
  if l.startswith('   {'):
    d=json.loads(l); print(d['id'],'tris',d.get('tris'),'dense',d.get('dense'),'low',len(d.get('low')or[]),(d.get('low')or[''])[:3],'sheath',d.get('sheath'),'gun',d.get('gun'),'pist',d.get('pist'),'bat',d.get('bat'),'B',(d.get('back')or{}).get('gapDown'),'hairB',(d.get('back')or{}).get('hair'),'hairM',(d.get('melee')or{}).get('hair'))
  elif l[:3]!='   ': print(l[:110])
