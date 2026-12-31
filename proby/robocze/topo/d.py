import json,glob,os,collections
W='/home/user/SpinalTap/.claude/worktrees/graffiti/packages/app/public/map'
tot=collections.Counter()
for f in sorted(os.listdir('old')):
    a=open('old/'+f,'rb').read(); b=open(W+'/'+f,'rb').read()
    if a==b: continue
    A=json.loads(a);B=json.loads(b)
    if f=='index.json':
        for x in ('format','tileSize','routes'): assert A[x]==B[x],x
        for s,t in zip(A['tiles'],B['tiles']):
            for k in s:
                if k!='layers': assert s[k]==t[k]
            for l in s['layers']:
                if s['layers'][l]!=t['layers'][l]: tot['index:'+l]+=1
        assert len(A['tiles'])==len(B['tiles']); continue
    for k in A:
        if k!='props': assert A[k]==B[k],(f,k)
    assert set(A)==set(B); 
    print(f, set(A['props'])^set(B['props']))
    for c in A['props']:
        p,q=A['props'][c],B['props'][c]
        for k in set(p)|set(q):
            if p.get(k)!=q.get(k):
                tot[k]+=1
                if k!='graffiti': print(c,k,p.get(k),q.get(k))
        ko=[k for k in p if k!='graffiti']; kn=[k for k in q if k!='graffiti']
        if ko!=kn: print('order',c,ko,kn)
print(tot, set(os.listdir(W))^set(os.listdir('old')))
