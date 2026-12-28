import json,sys
S='/tmp/claude-0/s/999399459739/scratchpad/'
d=json.load(open(S+sys.argv[1]+'/mutate.json'))
m={x['nazwa']:x for x in json.load(open('/home/user/SpinalTap/.claude/worktrees/malunek/docs/mutacje/adr0143-p3a3a.json'))['mutacje']}
for i,r in enumerate(d['rows'],1):
    if r['outcome']['result']!=r['expected']:
        x=m.get(r['name'])
        print(i,r['name'],'|',r['outcome']['result'],r['expected'],'|',(x['tekst'][:70].replace('\n','~')+' => '+x['zamiana'][:70].replace('\n','~')) if x else 'auto','|',r['file'].split('/')[-1])
