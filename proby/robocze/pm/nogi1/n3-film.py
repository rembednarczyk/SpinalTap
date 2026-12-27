# każdy przebieg przeglądarki osobnym wejściem do kolejki, najwyżej 6 kadrów
import json,subprocess,os
P='/tmp/claude-0/s/999399459739/scratchpad/pm/nogi1'; WT='/home/user/SpinalTap/.claude/worktrees/nogi'
r=lambda a,b,c=1:list(range(a,b+1,c))
J=[('po','stop',r(89,94)),('po','palka-seki',r(77,100)+r(102,124,2)),('przed','oslona-cios3',r(140,151)),('po','oslona-cios3',r(140,151)),
('przed','palka-seki',r(86,99)+r(100,126,2)+[128,130]),('po','palka-bieg',r(109,126)),('przed','palka-bieg',r(109,120)),('przed','oslona-cios2',r(150,155)),('po','oslona-cios2',r(150,155))]
log=open(P+'/film3.log','w')
for w,s,fr in J:
    fr=[k for k in fr if not os.path.exists(f'{P}/kl3-{w}/{s}-bok-{k:04d}.png')]
    while fr:
        co=fr[1]-fr[0] if len(fr)>1 else 1; n=1
        while n<min(6,len(fr)) and fr[n]-fr[n-1]==co: n+=1
        part,fr=fr[:n],fr[n:]
        f=f'{P}/plany3/{w}-{s}-{part[0]}.json'; json.dump([dict(syt=s,view='bok',od=part[0],do=part[-1],co=co)],open(f,'w'))
        c=subprocess.run(['timeout','2400','/home/user/bin/seki-heavy','timeout','300','node',P+'/film.mjs',WT,f'{P}/dist-film-{w}',f'{P}/kl3-{w}',f],capture_output=True,text=True)
        log.write(f'{w} {s} {part[0]}-{part[-1]} rc {c.returncode} {c.stdout.strip()} {c.stderr[-300:]}\n'); log.flush()
log.write('koniec\n'); log.close()
