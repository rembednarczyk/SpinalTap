cd /tmp/claude-0/s/999399459739/scratchpad/pm/kucanie
for f in $1; do sed -i "s/^const STANDS_BACK = .*/const STANDS_BACK = $f;/" /home/user/SpinalTap/.claude/worktrees/kucanie/packages/engine/src/renderer/clips/crouch-walk.ts; ./mierz.sh q$f 60 kucki-90 >/dev/null; python3 -I -c "
import json;d=json.load(open('q$f.json'));print('$f',{k:v['slide'] for k,v in d.items()})"; done
