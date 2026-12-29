import sys;sys.path.insert(0,'.')
from join import *
def norm(s): return re.sub(r'\s+',' ',s.lower().replace('hugona ','').replace('fryderyka ','').replace('prezydenta gabriela ','').replace('plac ','pl. ').replace('ulica ','')).strip()
idx={}
for e in ent:
    head=e.split('nr rej')[0].split('→')[0]
    for seg in re.split(r'/|;',head):
        m=re.search(r'((?:ul\.|pl\.|al\.)?\s*[A-ZŻŚŁ3][\w .]*?)\s+(\d+ ?[a-d]?)\b',seg)
        if m: idx.setdefault(norm(m[1].replace('ul. ',''))+' '+m[2].replace(' ',''),[]).append(e)
if __name__=='__main__':
    S={r['id'] for r,*_ in sure}
    for r in rows:
        if r['kept'] or r['id'] in S or not r['addr']: continue
        for a in re.split('[;,]',r['addr']):
            k=norm(a)
            if k in idx: print(r['id'],r['addr'],r['use'],r['d'],[(h[0],h[1]) for h in r['hits'][:2]],'|',idx[k][0][:130])
