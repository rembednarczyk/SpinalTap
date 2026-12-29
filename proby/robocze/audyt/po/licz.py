import json,glob,os,re,sys
from datetime import datetime
from concurrent.futures import ProcessPoolExecutor
B='/root/.claude/projects/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f'
T=lambda s:datetime.fromisoformat(s.replace('Z','+00:00')).timestamp()
def agent(f):
    seen={};order=[];tools={};tcat={};tn={};res={};ev=[];big=[]
    first=last=None
    for l in open(f):
        try:d=json.loads(l)
        except:continue
        t=d.get('timestamp'); 
        if not t: continue
        t=T(t); first=first or t; last=t
        m=d.get('message') or {}
        if d['type']=='assistant':
            u=m.get('usage') or {}; i=m.get('id')
            if i not in seen: order.append(i); seen[i]={'t0':t}
            seen[i].update(t=t,c=u.get('cache_creation_input_tokens',0),r=u.get('cache_read_input_tokens',0),i=u.get('input_tokens',0),o=u.get('output_tokens',0))
            for c in m.get('content') or []:
                if isinstance(c,dict) and c.get('type')=='tool_use': tools[c['id']]=(t,c['name'],json.dumps(c['input'],ensure_ascii=False))
        elif d['type']=='user' and isinstance(m.get('content'),list):
            for c in m['content']:
                if isinstance(c,dict) and c.get('type')=='tool_result' and c['tool_use_id'] in tools:
                    a,n,inp=tools[c['tool_use_id']]; dt=t-a
                    sz=len(json.dumps(c.get('content') or '')); 
                    k=n
                    if n=='Bash':
                        k='czekanie' if re.search(r'pnpm czekaj|sleep \d|tail -f|until |ci:wait|wait ',inp) else 'ciężkie' if 'seki-heavy' in inp else 'testy' if re.search('vitest|gates|e2e|dowod|mutate',inp) else 'zdjęcia/podgląd' if re.search('podglad|zdjecia|zdj|blender|ffmpeg',inp) else 'inne Bash'
                    tcat[k]=tcat.get(k,0)+dt; tn[k]=tn.get(k,0)+1; res[k]=res.get(k,0)+sz
    x=[seen[i] for i in order]
    miss=misst=0;n5=0
    for p,q in zip(x,x[1:]):
        if q['c']>30000 and q['r']<0.6*(p['r']+p['c']):
            miss+=q['c'];n5+=1; misst+= (q['t0']-p['t'])>285
    return dict(calls=len(x),c=sum(q['c'] for q in x),r=sum(q['r'] for q in x),i=sum(q['i'] for q in x),o=sum(q['o'] for q in x),peak=max([q['c']+q['r']+q['i'] for q in x] or [0]),first=first,last=last,tcat=tcat,tn=tn,res=res,miss=miss,nmiss=n5,misslong=misst,start=(x[0]['c']+x[0]['r']) if x else 0)
def main():
    jobs=[];meta=[]
    for w in glob.glob(B+'/subagents/workflows/wf_*'):
        lab={};
        try:
            for l in open(w+'/journal.jsonl'):
                d=json.loads(l)
                if d.get('type')=='started': lab[d['agentId']]=(d.get('label'),d.get('phase'))
        except: pass
        name=''
        p=B+'/workflows/'+os.path.basename(w)+'.json'
        if os.path.exists(p):
            try: j=json.load(open(p)); name=j.get('workflowName') or j.get('name') or (j.get('meta') or {}).get('name') or ''
            except: pass
        for f in glob.glob(w+'/agent-*.jsonl'):
            a=os.path.basename(f)[6:-6]; jobs.append(f); meta.append((os.path.basename(w),name,a)+tuple(lab.get(a,(None,None))))
    with ProcessPoolExecutor(3) as ex: R=list(ex.map(agent,jobs))
    json.dump([dict(wf=m[0],name=m[1],a=m[2],label=m[3],phase=m[4],**r) for m,r in zip(meta,R)],open(os.path.dirname(os.path.abspath(__file__))+'/agenci.json','w'),ensure_ascii=False)
    print(len(R))
if __name__=='__main__': main()
