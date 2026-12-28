import re,json,sys
S='/tmp/claude-0/s/999399459739/scratchpad/sh/'
rec=json.load(open('/home/user/SpinalTap/.claude/worktrees/pas/tools/test-time/data/file-times.json'))['files']
for sh in range(1,8):
    r=[];cpu='';t0=t1=''
    for l in open(S+f'{sh}.log'):
        if 'Unit shard' in l and 'nproc' not in l: cpu=l.split(', ')[-1].strip()[:28]; t0=l[11:19]
        m=re.search(r'^(\S+)Z .*?((?:packages|tools)/\S+test\.tsx?) \((\d+) tests?[^)]*\).*?(\d+)\s*ms',l)
        if m: r.append((int(m[4]),m[2],m[1][11:19])); t1=m[1][11:19]
    d=[(a-rec.get(f,0),a,rec.get(f),f) for a,f,_ in r]; d.sort(reverse=True)
    print(sh,cpu,t0,t1,len(r),'suma',sum(x[0] for x in r)//1000,'zapisane',sum(rec.get(x[1],0) for x in r)//1000,'bez czasu',sum(1 for x in r if x[1] not in rec), 'max',max(r)[:2])
    if sh==1:
        for x in d[:14]: print('   ',x)
