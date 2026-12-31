import json,sys
D='/tmp/claude-0/s/999399459739/scratchpad/v-dom/'
R=lambda f:{d['name']:d for d in map(json.loads,open(D+f)) }
a,b=R('przed-'+sys.argv[1]+'.jsonl'),R('po-'+sys.argv[1]+'.jsonl'); n=[x for x in a if x in b]
print(len(n),'doj',sum(a[x]['arr']>=0 for x in n),sum(b[x]['arr']>=0 for x in n),'biegi ud',sum(bool(a[x]['hits']) for x in n),sum(bool(b[x]['hits']) for x in n),'>2kJ',sum(h[0]>2000 for x in n for h in a[x]['hits']),sum(h[0]>2000 for x in n for h in b[x]['hits']))
c=[x for x in n if a[x]['arr']>=0<=b[x]['arr']]; print('czas',sum(a[x]['arr'] for x in c)/max(1,len(c)),sum(b[x]['arr'] for x in c)/max(1,len(c)),'max rev',max(a[x]['rev'] for x in n),max(b[x]['rev'] for x in n))
for x in n:
    A,B=a[x],b[x]
    if (A['arr']<0)!=(B['arr']<0) or abs(A['arr']-B['arr'])>6 or max([h[0] for h in B['hits']]+[0])>1000: print(x,'|',A['arr'],A['most'],A['push'],A.get('d0'),[h[0] for h in A['hits']],'|',B['arr'],B['most'],B['push'],B.get('d0'),[(h[0],h[2],h[4],h[5]) for h in B['hits']],B.get('end'),B.get('front'))
print('oba stoją',[(x,b[x].get('d0'),b[x].get('end')) for x in n if a[x]['arr']<0 and b[x]['arr']<0])
