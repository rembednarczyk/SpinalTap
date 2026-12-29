import json,glob,os,collections as C,re
B='/root/.claude/projects/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/'
A={a['a']:a for a in json.load(open(B and '/tmp/claude-0/s/999399459739/scratchpad/audyt/po/agenci.json'))}
W=lambda a:(a['i']+1.25*a['c']+0.05*a['r']+5*a['o'])/1e6
tab=[];odm=[]
for w in sorted(glob.glob(B+'subagents/workflows/wf_*')):
    lab={}
    for l in open(w+'/journal.jsonl'):
        try:d=json.loads(l)
        except:continue
        if d.get('type')=='started': lab[d['agentId']]=(d.get('label') or '?')
        if d.get('type')=='result' and isinstance(d.get('result'),dict) and 'przyjete' in d['result']:
            r=d['result'];a=A.get(d['agentId']); u=r.get('uwagi') or r.get('wady') or []
            n=lab.get(d['agentId']); tab.append((A[d['agentId']]['name'],n,r['przyjete'],W(a),(a['last']-a['first'])/60))
            if not r['przyjete']: odm.append((A[d['agentId']]['name'],os.path.basename(w)[3:7],n,[str(x)[:230] for x in u if 'BLOK' in str(x)[:80].upper()] or [str(x)[:230] for x in u[:2]]))
k=C.defaultdict(lambda:[0,0,0.,0.])
for n,l,p,wg,m in tab:
    q=re.sub(r'[^a-zćźęąółśń ]','',(l or '').lower()).strip() +' '+(re.findall(r'\d+',l or '') or ['1'])[0]
    k[q][0]+=1;k[q][1]+=p;k[q][2]+=wg;k[q][3]+=m
for q,v in sorted(k.items(),key=lambda x:-x[1][0])[:16]: print(f'{q:22} ocen {v[0]:3} przyjętych {v[1]:3} waga {v[2]:.1f} min śr {v[3]/v[0]:.0f}')
print(len(odm),'odmów'); 
json.dump(odm,open('/tmp/claude-0/s/999399459739/scratchpad/audyt/po/odmowy.json','w'),ensure_ascii=False,indent=0)
for o in odm: print(o[0],o[1],o[2],'|',' || '.join(x[:200] for x in o[3][:3]))
