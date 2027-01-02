#!/bin/bash
cp /tmp/claude-0/s/999399459739/scratchpad/pm/upadki/_sonda-h.test.ts /home/user/SpinalTap/.claude/worktrees/upadki/packages/engine/test/_sonda-h.test.ts; cd /home/user/SpinalTap/.claude/worktrees/upadki; SONDA_OUT=/tmp/claude-0/s/999399459739/scratchpad/pm/upadki/h1n.json timeout 100 pnpm exec vitest run packages/engine/test/_sonda-h.test.ts 2>&1 | grep -E "Tests|rror" ; rm -f /home/user/SpinalTap/.claude/worktrees/upadki/packages/engine/test/_sonda-h.test.ts; python3 -I - <<'P'
import json,math
J=json.load(open('/tmp/claude-0/s/999399459739/scratchpad/pm/upadki/h1n.json'))
N='head legL legR kneeL kneeR armL armR elbL elbR wrL wrR ankL ankR'.split()
for h in('front','back','side'):
    R=J[h]; m=[]
    for i in range(1,len(R)):
        for j,n in enumerate(N): m.append((math.dist(R[i][j],R[i-1][j])*100,n,i))
    m.sort(reverse=True); print(h,[(round(a,1),n,i) for a,n,i in m[:7]])
P
