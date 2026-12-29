import json,glob,os,re,collections as C
from concurrent.futures import ProcessPoolExecutor
from datetime import datetime
B='/root/.claude/projects/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/subagents/workflows/'
T=lambda s:datetime.fromisoformat(s.replace('Z','+00:00')).timestamp()
PR=['czekanie','ciężkie','testy','zdjęcia','Read','inne']
def cat(n,inp):
    if n!='Bash': return 'Read' if n=='Read' else 'inne'
    if re.search(r'pnpm (-s )?czekaj|sleep \d|tail -f|until |ci:wait|wait ',inp): return 'czekanie'
    if 'seki-heavy' in inp: return 'ciężkie'
    if re.search('vitest|gates|e2e|dowod|mutate',inp): return 'testy'
    if re.search('podglad|zdjecia|zdj|blender|ffmpeg',inp): return 'zdjęcia'
    return 'inne'
def one(f):
    seen={};order=[];tools={};iv=[];img=0;imgb=0;cmds=C.Counter();waitlen=[]
    first=last=None; gapcat=C.Counter(); lastcmd=''
    for l in open(f):
        try:d=json.loads(l)
        except:continue
        if 'timestamp' not in d: continue
        t=T(d['timestamp']); first=first or t; last=t; m=d.get('message') or {}
        if d['type']=='assistant':
            u=m.get('usage') or {};i=m.get('id')
            if i not in seen: order.append(i); seen[i]=dict(t0=t,cmd=[])
            seen[i].update(t=t,c=u.get('cache_creation_input_tokens',0),r=u.get('cache_read_input_tokens',0))
            for c in m.get('content') or []:
                if isinstance(c,dict) and c.get('type')=='tool_use':
                    s=json.dumps(c['input'],ensure_ascii=False); tools[c['id']]=(t,c['name'],s); seen[i]['cmd'].append(cat(c['name'],s))
        elif d['type']=='user' and isinstance(m.get('content'),list):
            for c in m['content']:
                if isinstance(c,dict) and c.get('type')=='tool_result' and c['tool_use_id'] in tools:
                    a,n,s=tools[c['tool_use_id']]; k=cat(n,s); iv.append((a,t,k))
                    if k=='czekanie': waitlen.append(t-a)
                    if isinstance(c.get('content'),list): img+=sum(1 for z in c['content'] if isinstance(z,dict) and z.get('type')=='image')
    # wall by priority
    wall=C.Counter(); pts=sorted({x for a,b,_ in iv for x in(a,b)})
    iv.sort()
    for p,q in zip(pts,pts[1:]):
        act={k for a,b,k in iv if a<=p and b>=q}
        if act:
            for k in ['inne','zdjęcia','testy','ciężkie','Read','czekanie']:
                if k in act: wall[k]+=q-p; break
    x=[seen[i] for i in order]; g=[]
    for p,q in zip(x,x[1:]):
        gap=q['t0']-p['t']; g.append((gap,q['c'],q['r'],p['c']+p['r'],p['cmd'][0] if p['cmd'] else '-'))
    return dict(f=os.path.basename(f),dur=last-first if last else 0,wall=wall,g=g,img=img,wait=waitlen,start=x[0]['c']+x[0]['r'] if x else 0,mk=[m for m in []])
if __name__=='__main__':
    fs=glob.glob(B+'wf_*/agent-*.jsonl')
    with ProcessPoolExecutor(3) as ex: R=list(ex.map(one,fs))
    W=C.Counter(); [W.update(r['wall']) for r in R]; D=sum(r['dur'] for r in R)
    print('czas ścienny agentów h',round(D/3600)); 
    for k,v in W.most_common(): print('  ',k,round(v/3600,1),f'{100*v/D:.0f}%')
    print('   model/myślenie',round((D-sum(W.values()))/3600,1),f'{100*(1-sum(W.values())/D):.0f}%')
    b=[(0,60),(60,240),(240,300),(300,330),(330,600),(600,1200),(1200,9e9)]
    for lo,hi in b:
        G=[g for r in R for g in r['g'] if lo<=g[0]<hi]
        M=[g for g in G if g[1]>30000 and g[2]<.6*g[3]]
        print(f'przerwa {lo}-{hi}s: n={len(G)} utrat={len(M)} przepisane={sum(g[1] for g in M)/1e6:.1f}M')
    M=[g for r in R for g in r['g'] if g[1]>30000 and g[2]<.6*g[3]]
    c=C.Counter(); [c.update({g[4]:g[1]/1e6}) for g in M]; print('po czym utrata',{k:round(v,1) for k,v in c.most_common()})
    w=sorted(x for r in R for x in r['wait']); print('czekania n',len(w),'mediana',round(w[len(w)//2]),'p90',round(w[int(.9*len(w))]),'>300s',sum(x>300 for x in w))
    print('obrazy',sum(r['img'] for r in R),'start średnio k',round(sum(r['start'] for r in R)/len(R)/1e3))
    # symulacja: co byłoby z odpytywaniem co 270 s
    alt=0;now=0
    for g in M:
        now+=1.25*g[1]; alt+=.05*g[3]*(1+int(g[0]//270))
    print('koszt utrat teraz',round(now/1e6,1),'z podtrzymaniem',round(alt/1e6,1),'przy odczycie 0.1:',round(2*alt/1e6,1))
