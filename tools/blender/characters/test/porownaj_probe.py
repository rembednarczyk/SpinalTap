import hashlib, os, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import glb
a, b = sys.argv[1:3]
x, y = open(a, 'rb').read(), open(b, 'rb').read()
print('bajty', 'ROWNE' if x == y else 'INNE', len(x), len(y), hashlib.sha256(x).hexdigest()[:16], hashlib.sha256(y).hexdigest()[:16])
if x != y:
    g, h = glb.Glb(a), glb.Glb(b)
    for m, n in zip(g.json['meshes'], h.json['meshes']):
        for i, (q, r) in enumerate(zip(m['primitives'], n['primitives'])):
            rows = []
            for k, u in [*q['attributes'].items(), ('indices', q['indices'])]:
                v = r['attributes'][k] if k != 'indices' else r['indices']
                c, d = g.array(u).astype(float), h.array(v).astype(float)
                rows.append(f'{k}: {c.shape}/{d.shape}' if c.shape != d.shape else f'{k}: {np.count_nonzero(c != d)} max {np.abs(c - d).max():.3g}')
            if any(' 0 max' not in s for s in rows): print(m['name'], i, '; '.join(rows))
    for i in range(len(g.json.get('images', []))): print('obraz', i, 'rowny' if g.image(i) == h.image(i) else 'INNY', end='; ')
    print('json', 'rowny' if g.json == h.json else 'INNY')
