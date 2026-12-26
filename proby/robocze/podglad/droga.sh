S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/podglad
F=packages/engine/src/npr/toon-shader.ts
P=(--parametry "weather=clear&look=full,elewacje&crowd=off&traffic=off&models=off")
z(){ echo "== $1"; n=$1; shift; pnpm -s podglad "$@" "${P[@]}" --out $S/podglad/d/$n; echo "rc=$?"; }
z 1-start mega
z 2-bez-zmian mega prog
python3 -I - <<'P'
p='packages/engine/src/npr/toon-shader.ts'; t=open(p).read(); a="color = mix(color, fogColor, clamp(fog, 0.0, 1.0));"; assert t.count(a)==1
open(p,'w').write(t.replace(a,a+"\n  color = mix(color, vec3(0.0, 0.3, 1.0), 0.35);"))
P
z 3-niebieski mega prog
sed -i 's/color = mix(color, vec3(0.0, 0.3, 1.0), 0.35);/color = mix(color, vec3(0.0, 0.3, 1.0), nieznane);/' $F
z 4-blad mega
git checkout -q -- $F
z 5-cofniete mega prog
L=packages/engine/src/npr/dusk-look.ts; grep -n "sheen" $L | head -2; sed -i '0,/sheen: 0.6/s//sheen: 0.1/' $L; git diff --stat
z 6-liczba mega
z 7-godzina mega --godzina 13
git checkout -q -- $L
pnpm -s podglad --stop; sleep 2; pgrep -f zywa.ts; git status --short
