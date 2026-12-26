import sys;sys.path.insert(0,'../glowa')
import numpy as np
from lib import load
J,A=load()
for m in J['meshes']:
    p=m['primitives'][0];P=A(p['attributes']['POSITION']);print(m['name'],len(P),p['attributes'].keys(),len(p.get('targets',[])),m.get('extras',{}).get('targetNames','')if isinstance(m.get('extras'),dict) else '')
    for q in m['primitives']:
        T=A(q['indices']).reshape(-1,3);n=J['materials'][q['material']]['name'];X=P[np.unique(T)];print('  ',n,len(T),X.min(0).round(4),X.max(0).round(4))
e=J['extensions']['VRM']['blendShapeMaster']['blendShapeGroups']
print([(g['name'],[(b['index'],b['weight']) for b in g['binds']]) for g in e])
