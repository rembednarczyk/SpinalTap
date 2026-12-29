#!/bin/bash
# wzorzec: nowy shader, w którym żaden kierunek nie jest pomijany
S=/tmp/claude-0/s/999399459739/scratchpad/pm/kreska-lod; rm -rf $S/ref; cp -r /home/user/SpinalTap/.claude/worktrees/kreska-lod/packages/engine/src $S/ref
sed -i 's/return step(0.5, far) \* /return vec4(0.0) * /; s/ + step(1.5, far) \* .*;$/;/' $S/ref/npr/ink-reach.ts; grep -c 'vec4(0.0) \*' $S/ref/npr/ink-reach.ts
