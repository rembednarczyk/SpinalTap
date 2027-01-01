import json,glob,numpy as np
for f in sorted(glob.glob('slad2/*.json')):
    r=json.load(open(f))['out']; w=[round(100*float(np.linalg.norm(np.array(a['ha'])-b['ha']))) for a,b in zip(r[1:],r)]
    k=int(np.argmax(w)); print(f[6:-5],'max',w[k],'kl',k+1,'d',r[k+1]['d'],'|',' '.join('%d'%x for x in w[4:34]))
