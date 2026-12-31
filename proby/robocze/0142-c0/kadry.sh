cd /home/user/SpinalTap/.claude/worktrees/cien
H=/home/user/bin/seki-heavy; Z=/tmp/claude-0/s/999399459739/scratchpad/pm/zdj.mjs
for w in przed po; do
  $H timeout 600 node /tmp/claude-0/s/999399459739/scratchpad/0142-c0/ref.mjs /tmp/claude-0/s/999399459739/scratchpad/0142-c0/dist-$w /tmp/claude-0/s/999399459739/scratchpad/0142-c0/ref-$w/reference-m0.png
  for r in 1 2; do
    $H timeout 600 node $Z /tmp/claude-0/s/999399459739/scratchpad/0142-c0/dist-$w /tmp/claude-0/s/999399459739/scratchpad/0142-c0/nadb$r-$w "weather=clear&look=full,elewacje&models=off" 22 nadbudowy /tmp/claude-0/s/999399459739/scratchpad/0142-c0/kadry.json
    $H timeout 800 node $Z /tmp/claude-0/s/999399459739/scratchpad/0142-c0/dist-$w /tmp/claude-0/s/999399459739/scratchpad/0142-c0/post$r-$w "weather=clear&look=full,elewacje,postacie&traffic=off" 22 seki,ulica /tmp/claude-0/s/999399459739/scratchpad/0142-c0/kadry.json
    $H timeout 800 node $Z /tmp/claude-0/s/999399459739/scratchpad/0142-c0/dist-$w /tmp/claude-0/s/999399459739/scratchpad/0142-c0/post$r-$w "weather=clear&look=full,elewacje,postacie&traffic=off" 13 seki,ulica /tmp/claude-0/s/999399459739/scratchpad/0142-c0/kadry.json
  done
done
echo GOTOWE
for w in po przed2; do
  export SHOTS_OUT=/tmp/claude-0/s/999399459739/scratchpad/0142-c0/mig-$w DIST=/tmp/claude-0/s/999399459739/scratchpad/0142-c0/dist-${w%2} E2E_PORT=4391
  $H timeout 900 pnpm exec playwright test --config /tmp/claude-0/s/999399459739/scratchpad/0142-c0/pw.config.ts npr-perf.spec.ts -g "shopper with her bag|traffic at night matches" --update-snapshots=all
done
echo KONIEC
