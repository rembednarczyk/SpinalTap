import sys;sys.path[:0]=['/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/seki/po']
import lib,numpy as np
from vrmio import V
v=V('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/seki/po/v2.vrm');J,A=v.J,v.A
for m in J['meshes']:
    for q in m['primitives']:
        a=q['attributes'];T=A[q['indices']].reshape(-1,3);u=np.unique(T);P=A[a['POSITION']];print(m['name'],J['materials'][q['material']]['name'],a['POSITION'],len(T),P[u].min(0).round(3),P[u].max(0).round(3),v.img(v.tex(q['material'])).size,J['materials'][q['material']]['pbrMetallicRoughness'].get('baseColorFactor'),J['materials'][q['material']].get('alphaMode'))
print([ (n.get('name'),'mesh' in n and n['mesh'],n.get('skin')) for n in J['nodes'] if 'mesh' in n],[len(s['joints']) for s in J['skins']])
for i,n in enumerate(J['nodes']):
    if 'Hair' not in n['name']: print(i,n['name'],v.wpos(i).round(3),n.get('rotation'))
print(J['extensions']['VRM']['materialProperties'][0].keys())
for i,im in enumerate(J['images']): v.img(i).save(f'/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/_t/im{i}.png');print(i,im.get('name'),v.img(i).size)
