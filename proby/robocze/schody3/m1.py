import json,sys
d=json.load(open(sys.argv[1]))
for o in d['out']:
  r=o['run']; print('=====',o['p'],o['c'],'run',r and (r['id'],list(r['a'].values()),list(r['b'].values()),r.get('steps')),'baked',o['baked'],'v',round(o['v'],2),'osm',o.get('osm'),'|',o['norm'],'|',o['normH'],'ring',o['ring'])
  w=[p for p in o['prof'] if p[3] is not None]
  s=max(w,key=lambda p:p[2]-p[3]) if w else None; t=max(w,key=lambda p:p[3]-p[2]) if w else None
  print(' n',len(w),'sunk',s,round(s[2]-s[3]+.05,3) if s else '','over',t,round(t[3]-t[2],3) if t else '')
