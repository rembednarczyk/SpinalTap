import json,collections
d=json.load(open('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/sonda/out/topo-schody3.json'))
C=d['cells']
print(len(C))
for lo,hi in [(0,.001),(.001,.2),(.2,.55),(.55,1),(1,1.5),(1.5,2.5),(2.5,5),(5,99)]:
    s=[c for c in C if lo<=c[6]<hi or (lo==0 and c[6]==0)]
    if s:print(lo,hi,len(s)/16,'m2 max',max(c[2] for c in s),min(c[2] for c in s),'>5cm',sum(abs(c[2])>.05 for c in s)/16,'>30cm',sum(abs(c[2])>.3 for c in s)/16,'NMT po/przed',round(sum(abs(c[3]-c[5]) for c in s)/len(s),3),round(sum(abs(c[4]-c[5]) for c in s)/len(s),3))
far=[c for c in C if c[6]>1.05 and abs(c[2])>.05]
g=collections.defaultdict(list)
for c in far:g[(round(c[0]/12)*12,round(c[1]/12)*12)].append(c)
for k,v in sorted(g.items(),key=lambda t:-len(t[1]))[:30]:
    m=max(v,key=lambda c:abs(c[2]));print(k,len(v)/16,m)
print('--biegi zmienione')
for b in sorted(d['biegi'],key=lambda b:-max(b['gora'],-b['dol'])):
    if max(b['gora'],-b['dol'])>.3 or b['os']>.1: print(b['id'],[round(x,1) for x in b['run']],b['len'],b.get('steps'),'po',b['po'],'przed',b['przed'],'nmt',b['nmt'],'gora',b['gora'],'dol',b['dol'],'os',b['os'],'NMT',b['sredniaNmtPo'],b['sredniaNmtPrzed'])
