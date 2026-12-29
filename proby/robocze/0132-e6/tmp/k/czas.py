import re,glob,os,sys
S='/tmp/claude-0/s/999399459739/scratchpad/'
for d in sorted(glob.glob(S+'0132-e6-kroje[1-9]*/')):
    log=d.rstrip('/')+'.log'; rows=dict((int(m[1]),m[0]) for m in re.finditer(r'^(\d+)/\d+ .*$',open(log).read(),re.M))
    for f in sorted(glob.glob(d+'baza.log')+glob.glob(d+'m*.log')):
        if 'mutacje' in f: continue
        t=open(f,errors='replace').read(); to=t.count('Test timed out'); a=len(re.findall(r'^(?:AssertionError|.*Error:)',t,re.M))-to
        real=re.findall(r'^((?:\w+)?(?:Error|Exception|SystemExit)\b.*)$',t,re.M); real=[x for x in real if 'timed out' not in x]
        n=os.path.basename(f)[1:3]; r=rows.get(int(n),'') if n.isdigit() else 'BAZA'
        if not real or to or 'przechodzi (' in r: print(d[-7:-1],os.path.basename(f),'timeout',to,'prawdziwe',len(real),(real[1:2] or real)[:1], r[:130])
