import json,sys
S='/tmp/claude-0/s/999399459739/scratchpad/wybor-ci/'
T=json.load(open('/home/user/SpinalTap/.claude/worktrees/wybor/tools/test-time/data/file-times.json'))['files']
d=json.load(open(S+(sys.argv[1] if len(sys.argv)>1 else 'eval0.json')))
for x in d:
    tot=sum(T.get(f,3000) for f in x['list'])/1000
    print(x['sha'],x['pr'],'T' if x['timeout'] else ' ','OK ' if x['chosen'] else 'MISS',x['rank'],x['n'],x['file'],'own %.1fs'%(T.get(x['file'],-1000)/1000),'chosen total %.0fs'%tot)
v=sorted(T.values());print(len(v),'median',v[len(v)//2],'sum',sum(v)/1000)
