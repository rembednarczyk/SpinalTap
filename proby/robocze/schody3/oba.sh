S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/schody3
timeout 55 pnpm -s sonda $S/schody3/strome3.ts --out $S/schody3/strome3 --no-lock --timeout 50 | cut -c1-120
timeout 55 pnpm -s sonda $S/schody3/po3.ts --out $S/schody3/po3 --no-lock --timeout 50 | cut -c1-20
python3 -I -c "
import json
d=json.load(open('$S/schody3/strome3/strome3.json'));print({k:d[k] for k in ('n','po','przed','nowe','zniklo')})
[print(' ',o['id'],o['v'],'N',o['N'],'O',o['O'],'at',o['at'],'len',o['len'],o['x'],o['z']) for o in d['out']]"
python3 -I $S/schody3/po3.py | cut -c1-200 | grep -v "'off': 0\|obce" | head -34
