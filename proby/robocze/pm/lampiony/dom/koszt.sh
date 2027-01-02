#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; L=$S/pm/lampiony; W=$S/lampiony-baza
cd /home/user/SpinalTap/.claude/worktrees/lampiony
git worktree add -f --detach $W 350cb2557 > $L/dom/baza.log 2>&1 && cd $W && pnpm install --offline --frozen-lockfile --ignore-scripts >> $L/dom/baza.log 2>&1
while ! grep -q koniec $L/dom/seria2.log 2>/dev/null; do sleep 3; done
cd $W/packages/app && /home/user/bin/seki-heavy timeout 600 pnpm exec vite build --outDir $L/dist-przed --emptyOutDir >> $L/dom/baza.log 2>&1; echo "build $?" >> $L/dom/baza.log
cd /home/user/SpinalTap/.claude/worktrees/lampiony && git worktree remove --force $W
cd $L
for q in high low; do for i in 1 2 3; do /home/user/bin/seki-heavy timeout 900 node koszt2.mjs $q $L/dist-przed $L/dist-po > koszt3-$q.log 2>&1; grep -q "^koniec" koszt3-$q.log && break; done; done
echo koniec > dom/koszt.log
