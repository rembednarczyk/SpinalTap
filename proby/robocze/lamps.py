import json,subprocess,re
W='/home/user/SpinalTap/.claude/worktrees/schody3'
fs=subprocess.run(['git','diff','afc4bddcf','--name-only','--','packages/app/public/map'],cwd=W,capture_output=True,text=True).stdout.split()
def num(o,path,out):
    if isinstance(o,dict):
        for k,v in o.items(): num(v,path+'/'+k,out)
    elif isinstance(o,list):
        if o and isinstance(o[0],(int,float)): out[path]=o
        else:
            for i,v in enumerate(o): num(v,path+'/'+str(i),out)
    elif isinstance(o,str): out[path]=o
for f in fs:
    if not f.endswith('.props.json'): continue
    a=json.loads(subprocess.run(['git','show','afc4bddcf:'+f],cwd=W,capture_output=True,text=True).stdout); b=json.load(open(W+'/'+f))
    A,B={}, {}; num(a,'',A); num(b,'',B)
    for k in sorted(set(A)|set(B)):
        if A.get(k)!=B.get(k):
            x,y=str(A.get(k)),str(B.get(k)); print(f[-16:],k,len(x),len(y))
    print('==')
    import itertools
    for k in A:
        if 'lamp' not in k: continue
        S=lambda s:[tuple(l.split(',')) for l in s.strip().split('\n') if l.strip()] if isinstance(s,str) else s
        p,q=S(A[k]),S(B.get(k,''))
        if p!=q:
            print(k,len(p),len(q)); print('  -',[t for t in p if t not in q]); print('  +',[t for t in q if t not in p])
