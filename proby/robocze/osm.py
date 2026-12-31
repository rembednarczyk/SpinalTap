import json,math,sys
ids={}
R='/home/user/SpinalTap/.claude/worktrees/schody3/data/osm/'
nodes={};ways={}
for a in 'stare-miasto krakowskie podwale chopina czechowka niecala nabrzeze podzamcze'.split():
    d=json.load(open(R+a+'.json'))
    if a=='podzamcze': print(json.dumps(d['header'])[:900]); n=d['nodes']; print(str(n)[:300]); print(str(d['ways'])[:400])
