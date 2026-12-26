S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/podglad2; rm -f $S/podglad/p1/*.png
( while [ ! -f $S/podglad/p1/mega.png ]; do sleep 0.3; done; python3 -I - <<'Q'
import json,os,signal
ch={}
for p in filter(str.isdigit,os.listdir('/proc')):
    try: ch.setdefault(open(f'/proc/{p}/stat').read().rsplit(')',1)[1].split()[1],[]).append(p)
    except OSError: pass
q=[str(json.load(open('reports/podglad/stan.json'))['pid'])]; al=[]
while q:
    p=q.pop(); q+=ch.get(p,[]); al.append(p)
r=max(al,key=lambda p:next((int(l.split()[1]) for l in open(f'/proc/{p}/status') if l.startswith('RssAnon')),0))
print('kończę',r,open(f'/proc/{r}/comm').read().strip()); os.kill(int(r),signal.SIGKILL)
Q
) &
node tools/zdjecia/src/podglad.ts mega prog --parametry "weather=clear&look=full,elewacje&crowd=off&traffic=off" --rozmiar 640x360 --out $S/podglad/p1; echo rc=$?; node tools/zdjecia/src/podglad.ts --stop
timeout 300 node_modules/.bin/vitest run tools/zdjecia/test/podglad.test.ts 2>&1 | tail -8
