import sys,glob,re,collections as C,random
sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/audyt/po')
from dlugie import one,B
from concurrent.futures import ProcessPoolExecutor
if __name__=='__main__':
    with ProcessPoolExecutor(3) as ex: R=[x for r in ex.map(one,glob.glob(B+'wf_*/agent-*.jsonl')) for x in r]
    w=C.Counter();d=C.Counter()
    for x in R:
        if x[4]!='czekanie': continue
        s=x[5]; k='mutacje' if 'mut' in s else 'zdjęcia' if re.search('zdj|foto|para|kadr|png',s) else 'bramki' if re.search('gates|bramk',s) else 'koszt klatki' if re.search('koszt|pomiar',s) else 'testy' if re.search('test|vt|e2e',s) else 'inne'
        w[k]+=x[0]/3600; d[x[3]]+=x[0]/3600
    print('czekanie [h]',[(k,round(v)) for k,v in w.most_common()],dict(d))
    L=[x for x in R if x[3]=='12-28' and x[0]>295]; random.seed(5)
    print('28.12 >295 s',C.Counter(x[1] for x in L).most_common())
    for x in random.sample(L,9): print('#',round(x[0]),x[1],'|',x[5][:230])
