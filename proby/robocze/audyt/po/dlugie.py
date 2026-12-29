import json,glob,os,re,collections as C,sys
sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/audyt/po')
from dziury import T,cat,B
from concurrent.futures import ProcessPoolExecutor
def kind(s):
    n=len(re.findall(r'czekaj (?!--help)',s))
    if n>=2: return 'kilka czekaj w jednym wywołaniu'
    if n==1 and re.search(r'for |while |until ',s): return 'pętla z czekaj'
    if n==1: return 'jedno czekaj'
    if re.search(r'until |while ',s): return 'pętla until/while ze sleep'
    if 'ci:wait' in s: return 'ci:wait'
    if re.search(r'sleep \d',s): return 'sleep'
    if 'seki-heavy' in s: return 'seki-heavy na pierwszym planie'
    return 'długie polecenie na pierwszym planie'
def obj(s):
    for k,p in [('zdjęcia (zdjecia/podgląd)','zdj|podglad|shot'),('mutacje','mut'),('bramki','gates|bramk'),('testy','vitest|test'),('koszt/pomiar','koszt|pomiar|bench|time'),('build','build'),('blender','blend|garment|\\.py')]:
        if re.search(p,s): return k
    return 'inne'
def one(f):
    out=[];tools={}
    for l in open(f):
        try:d=json.loads(l)
        except:continue
        m=d.get('message') or {}
        if 'timestamp' not in d or not isinstance(m.get('content'),list): continue
        t=T(d['timestamp'])
        for c in m['content']:
            if not isinstance(c,dict): continue
            if c.get('type')=='tool_use': tools[c['id']]=(t,c['name'],json.dumps(c['input'],ensure_ascii=False),d['timestamp'][5:10])
            elif c.get('type')=='tool_result' and c['tool_use_id'] in tools:
                a,n,s,dd=tools[c['tool_use_id']]
                if n=='Bash': out.append((t-a,kind(s),obj(s),dd,cat(n,s),s[:300]))
    return out
if __name__=='__main__':
    with ProcessPoolExecutor(3) as ex: R=[x for r in ex.map(one,glob.glob(B+'wf_*/agent-*.jsonl')) for x in r]
    L=[x for x in R if x[0]>295]
    print('poleceń >295 s:',len(L)); 
    c=C.Counter(x[1] for x in L); print(c.most_common())
    print('wg dnia',sorted(C.Counter(x[3] for x in L).items()), 'wszystkich',sorted(C.Counter(x[3] for x in R).items()))
    w=C.Counter()
    for x in R:
        if x[4]=='czekanie': w[x[2]]+=x[0]/3600
    print('czekanie na [h]',[(k,round(v)) for k,v in w.most_common()])
    import random; random.seed(3)
    for k in ['jedno czekaj','kilka czekaj w jednym wywołaniu','pętla until/while ze sleep','długie polecenie na pierwszym planie']:
        for x in random.sample([y for y in L if y[1]==k],min(3,c[k])): print('#',k,round(x[0]),x[5][:260])
