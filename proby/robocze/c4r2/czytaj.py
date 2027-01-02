import json,glob,sys,statistics as st,collections
d=collections.defaultdict(lambda: collections.defaultdict(list))
for f in sorted(glob.glob(sys.argv[1]+'/skrypty/*/koszt-*.json')):
    n=f.split('/')[-1].replace('.json','').replace('koszt-','').rstrip('123').rstrip('-')
    for r in json.load(open(f)): d[n][r['jak']].append(r)
for n,v in d.items():
    b=st.median([r['ms'] for r in v['przed']]); print(n,'main',[r['ms'] for r in v['przed']],'rys',v['przed'][0]['rys'],'prog',v['przed'][0]['programy'])
    for j,l in v.items():
        if j=='przed': continue
        m=st.median([r['ms'] for r in l]); k=[r['bezKonturu'] for r in l if r['bezKonturu']]
        print('   ',j,[r['ms'] for r in l],'%+.1f%%'%((m/b-1)*100),'rys',l[0]['rys'],'prog',l[0]['programy'],('bez konturu %s %+.1f%%'%(k,(st.median(k)/b-1)*100)) if k else '')
