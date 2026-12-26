S=/tmp/claude-0/s/999399459739/scratchpad; T=$1; cd /home/user/SpinalTap/.claude/worktrees/podglad2; F=packages/engine/src/npr/toon-shader.ts
P=(--parametry "weather=clear&look=full,elewacje&crowd=off&traffic=off" --rozmiar 640x360)
mem(){ s=$(python3 -c "import json;print(json.load(open('reports/podglad/stan.json'))['pid'])"); python3 -I - $s <<'Q'
import os,sys
ch={}
for p in filter(str.isdigit,os.listdir('/proc')):
    try: ch.setdefault(open(f'/proc/{p}/stat').read().rsplit(')',1)[1].split()[1],[]).append(p)
    except OSError: pass
t=0; q=[sys.argv[1]]
while q:
    p=q.pop(); q+=ch.get(p,[])
    try: t+=sum(int(l.split()[1]) for l in open(f'/proc/{p}/status') if l.startswith('RssAnon'))
    except OSError: pass
print('pamięć GB',round(t/1e6,2))
Q
}
node $T mega prog "${P[@]}" --out $S/podglad/m0 | grep -v png; mem
for i in 1 2 3 4 5 6 7; do python3 -I - $i <<'Q'
import sys,re
p='packages/engine/src/npr/toon-shader.ts'; t=open(p).read(); a="color = mix(color, fogColor, clamp(fog, 0.0, 1.0));"
t=re.sub(r"\n  color = mix\(color, vec3\(0\.0, 0\.3, 1\.0\), [\d.]+\);","",t); open(p,'w').write(t.replace(a,a+f"\n  color = mix(color, vec3(0.0, 0.3, 1.0), 0.{int(sys.argv[1])});"))
Q
node $T mega prog "${P[@]}" --out $S/podglad/m$i | grep podmiana; mem; done
git checkout -q -- $F; node $T mega prog "${P[@]}" --out $S/podglad/m8 | grep podmiana; mem; node $T --stop
