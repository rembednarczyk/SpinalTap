import json
T=json.load(open('/home/user/SpinalTap/.claude/worktrees/wybor/tools/test-time/data/file-times.json'))['files']
for lim in (0.3,0.5,1,1.5,2,3,5,8,10):
    v=[t/1000 for t in T.values() if t/1000<=lim]; print(lim,len(v),round(sum(v)))
