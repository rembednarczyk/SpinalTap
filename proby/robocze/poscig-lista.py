import re,sys
D='/tmp/claude-0/s/999399459739/scratchpad/poscig/'
def L(t):
  o={}
  for p in ['putkap','p996','p143','p304','p670','p177','p319']:
    try: ls=open(D+t+'/'+p+'.txt').read().split('\n')
    except OSError: continue
    for l in ls:
      m=re.match(r'kat (\S+) (\S+)m r\S+: dojazd (\S+) pchnieta (\S+) .*uderzen (.*) \| f(\S+) r(\S+) v(\S+) along (\S+) t(\S+)',l)
      if m: o[p,m[1],m[2]]=(float(m[3]),float(m[4]),m[5],float(m[6]),float(m[7]),m[8],m[9])
  return o
b=L('baza'); n=L(sys.argv[1])
def ins(v,r=0.0): 
  dx=max(0,abs(v[4])-1.12); dz=max(0,abs(v[3])-2.3); return (dx*dx+dz*dz)**.5<=r
for t,o in(('baza',b),(sys.argv[1],n)):
  a=[v for v in o.values() if ins(v,.3)]; c=[v for v in o.values() if not ins(v,.3)]
  print(t,'w bryle wozu',len(a),'pch',sum(v[1]>.3 for v in a),'| poza',len(c),'pch',sum(v[1]>.3 for v in c),'dojazd',sum(v[0]>=0 for v in a),sum(v[0]>=0 for v in c))
for k,v in sorted(n.items()):
  if v[1]>.3 or v[0]<0 or 'J' in v[2]: print(*k,'dojazd',b.get(k,[None])[0],'->',v[0],'pch',b.get(k,[0,0])[1],'->',v[1],'f',v[3],'r',v[4],'W BRYLE' if ins(v,.3) else '',v[6],v[2][:60],'| przed',b.get(k,[0,0,''])[2][:50])
