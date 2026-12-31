cd /home/user/SpinalTap/.claude/worktrees/cien
for w in przed po przed2; do
  export SHOTS_OUT=/tmp/claude-0/s/999399459739/scratchpad/0142-c0/mig-$w DIST=/tmp/claude-0/s/999399459739/scratchpad/0142-c0/dist-${w%2} E2E_PORT=4391
  /home/user/bin/seki-heavy timeout 900 pnpm exec playwright test --config /tmp/claude-0/s/999399459739/scratchpad/0142-c0/pw.config.ts npr-perf.spec.ts -g "approved snapshot" --update-snapshots=all
done
for r in 1 2; do for w in przed po; do for h in 13 22; do
  /home/user/bin/seki-heavy timeout 900 node /tmp/claude-0/s/999399459739/scratchpad/pm/zdj.mjs /tmp/claude-0/s/999399459739/scratchpad/0142-c0/dist-$w /tmp/claude-0/s/999399459739/scratchpad/0142-c0/post$r-$w "weather=clear&look=full,elewacje,postacie&traffic=off" $h seki,ulica /tmp/claude-0/s/999399459739/scratchpad/0142-c0/kadry.json
done; done; done
echo GOTOWE
