import json,collections
d=json.load(open('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/sonda/out/topo-schody3.json'))
C=d['cells']
for lo,hi in [(0,.001),(.001,.55),(.55,1),(1,1.5),(1.5,2.5),(2.5,5),(5,99)]:
    s=[c for c in C if lo<=c[6]<hi]
    if s:print(lo,hi,len(s)/16,'m2',max(c[2] for c in s),min(c[2] for c in s),'>5cm',sum(abs(c[2])>.05 for c in s)/16,'>30cm',sum(abs(c[2])>.3 for c in s)/16)
g=collections.defaultdict(list)
for c in C:
    if c[6]>1.05 and abs(c[2])>.05:g[(round(c[0]/12)*12,round(c[1]/12)*12)].append(c)
for k,v in sorted(g.items(),key=lambda t:-len(t[1]))[:14]: print(k,len(v)/16,max(v,key=lambda c:abs(c[2])))
for k,v in d['mury'].items():
    print('##',k,len(v))
    for r in v[:16]:print('  ',*r)
print('szwy',len(d['szwy']),d['szwy'][:12])
for k,v in d['pr'].items():
    print(k);print('  v  ',*[f'{r[0]:6}' for r in v]);print('  po ',*[f'{r[3]:6}' for r in v]);print('  prz',*[f'{r[4]:6}' for r in v]);print('   ',v[0][1:3],v[-1][1:3])
print(json.dumps(d['naw'],indent=0))
