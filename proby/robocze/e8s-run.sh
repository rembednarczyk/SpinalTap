cd /home/user/SpinalTap/.claude/worktrees/seki-gra
for i in 00 01 02; do VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 1500 pnpm exec vitest run $(cat /root/wzor-seki/wejscie/prace/e8s-p$i) > /root/wzor-seki/wejscie/prace/e8s-t$i.log 2>&1; echo "koniec $?" >> /root/wzor-seki/wejscie/prace/e8s-t$i.log; done
