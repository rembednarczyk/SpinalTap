import sys,json,numpy as np
from PIL import Image
# f2p.py <wyj.png> <szer kadru> <nazwa...> : wiersz na nazwę
rows=[]
for n in sys.argv[2:]:
    j=json.load(open(n+'.json')); a=np.fromfile(n+'.f32','f4').reshape(j['n'],j['H'],j['W'],3); rows.append(np.concatenate(list(a),1))
w=max(r.shape[1] for r in rows); rows=[np.pad(r,((0,0),(0,w-r.shape[1]),(0,0))) for r in rows]
i=Image.fromarray((np.concatenate(rows,0)*255).astype('u1')); i.save(sys.argv[1]); print(i.size)
