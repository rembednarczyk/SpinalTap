# każdy przebieg przeglądarki osobnym wejściem do kolejki, najwyżej 6 kadrów; pomija kadry, które już są
import json,subprocess,os
S='/tmp/claude-0/s/999399459739/scratchpad/'; WT='/home/user/SpinalTap/.claude/worktrees/nogi'
r=lambda a,b:list(range(a,b+1)); os.makedirs(S+'nogi2-plany',exist_ok=True)
J=[(w,s,fr) for s,fr in (('n2-zamach',r(92,103)),('n2-cios-stop',r(89,100)),('n2-ranny',r(158,169)),('n2-slabsze',r(122,133)),('stop',r(83,94))) for w in ('przed','po')]
import time
while os.path.exists('/proc/16654'): time.sleep(2)
log=open(S+'nogi2-film.log','a')
for w,s,fr in J:
    fr=[k for k in fr if not os.path.exists(f'{S}nogi2-kl-{w}/{s}-bok-{k:04d}.png')]
    while fr:
        n=1
        while n<min(6,len(fr)) and fr[n]==fr[n-1]+1: n+=1
        part,fr=fr[:n],fr[n:]
        f=f'{S}nogi2-plany/{w}-{s}-{part[0]}.json'; json.dump([dict(syt=s,view='bok',od=part[0],do=part[-1],co=1)],open(f,'w'))
        c=subprocess.run(['timeout','2400','/home/user/bin/seki-heavy','timeout','300','node',S+'pm/nogi1/film.mjs',WT,f'{S}nogi2-dist-film-{w}',f'{S}nogi2-kl-{w}',f],capture_output=True,text=True)
        log.write(f'{w} {s} {part[0]}-{part[-1]} rc {c.returncode} {c.stdout.strip()} {c.stderr[-300:]}\n'); log.flush()
log.write('koniec\n'); log.close()
