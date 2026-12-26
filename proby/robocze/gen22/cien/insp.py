import sys;sys.dont_write_bytecode=True
G='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/'
sys.path[:0]=[G+'seki',G+'glowa']
import vrmio,json
v=vrmio.V('/home/user/SpinalTap/packages/app/public/models/ganger.vrm');J=v.J
for i,m in enumerate(J['meshes']):
  for q in m['primitives']: P=v.A[q['attributes']['POSITION']];print(i,m['name'],J['materials'][q['material']]['name'],len(P),v.A[q['indices']].size//3,P.min(0),P.max(0),list(q['attributes']),len(q.get('targets',[])))
for i,n in enumerate(J['nodes']):
  if 'mesh' in n or any(k in n.get('name','') for k in('Head','Neck','Chest','Shoulder','UpperArm')): print(i,n.get('name'),{k:x for k,x in n.items() if k not in('children','name')},v.wpos(i))
X=J['extensions']['VRM'];print([ (b['name'],b.get('presetName'),b['binds'][:2]) for b in X['blendShapeMaster']['blendShapeGroups']]);print(len(J['skins']),[len(s['joints']) for s in J['skins']]);print(json.dumps(X['materialProperties'][0])[:600]);print(J['materials'][0]);print(X['firstPerson'])
print([ (g.get('comment'),len(g['bones'])) for g in X['secondaryAnimation']['boneGroups']])
