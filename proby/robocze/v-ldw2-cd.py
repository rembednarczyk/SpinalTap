import re,collections
S='/tmp/claude-0/s/999399459739/scratchpad/'
rd=lambda p:{l.split('|')[0]:l.strip().split('|')[1:] for l in open(S+p) if l.count('|')==4}
m,z=rd('v-ldw2-main-d.txt'),rd('v-ldw2-d.txt')
g=collections.defaultdict(list)
for k in z:
  if k in m:
    w=k.split(); g[' '.join(w[:2]),float(w[5]) if w[3]!='h0' else 'bez',w[6]].append((float(m[k][0]),float(z[k][0]),float(m[k][2]),float(z[k][2])))
for k,v in g.items(): print(*k,'main',max(a[0] for a in v),'zmiana',max(a[1] for a in v),'gorzej',sum(a[1]>a[0]+.02 for a in v),'/',len(v),'dol',min(a[2] for a in v),min(a[3] for a in v))
