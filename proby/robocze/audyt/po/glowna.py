import json,collections as C
from datetime import datetime,timezone
F='/root/.claude/projects/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f.jsonl'
T=lambda s:datetime.fromisoformat(s.replace('Z','+00:00'))
x={};o=[];comp=[]
for l in open(F):
    if '"usage"' not in l and 'compact' not in l[:3000]: continue
    try:d=json.loads(l)
    except:continue
    t=d.get('timestamp')
    if not t or t<'2026-12-25': continue
    if d.get('subtype')=='compact_boundary': comp.append((t,d.get('compactMetadata')))
    if d['type']!='assistant' or d.get('isSidechain'): continue
    u=d['message'].get('usage') or {};i=d['message'].get('id')
    if i not in x:o.append(i)
    x[i]=(T(t),u.get('cache_creation_input_tokens',0),u.get('cache_read_input_tokens',0),u.get('output_tokens',0))
D=C.defaultdict(lambda:[0,0,0,0,0,0,0]); p=None
for i in o:
    t,c,r,ou=x[i]; k=D[t.strftime('%d.%m')]; k[0]+=1;k[1]+=c/1e6;k[2]+=r/1e6;k[3]+=ou/1e6;k[4]=max(k[4],c+r)
    if p and c>50000 and r<0.6*(p[1]+p[2]): k[5]+=c/1e6;k[6]+=1
    p=x[i]
for k,v in sorted(D.items()): print(k,'wywołań %d zapis %.1fM odczyt %.0fM wyj %.2fM szczyt %dk utraty %.1fM/%d waga(zapis 1h x2) %.1f'%(v[0],v[1],v[2],v[3],v[4]/1e3,v[5],v[6],2*v[1]+.05*v[2]+5*v[3]))
print(len(comp)); [print(t[:16],m and {a:m[a] for a in m if a in('trigger','preTokens','postTokens')}) for t,m in comp[-14:]]
