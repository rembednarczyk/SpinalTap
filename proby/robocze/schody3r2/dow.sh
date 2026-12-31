cd /home/user/SpinalTap/.claude/worktrees/schody3
D=packages/sim/src/content
pnpm dowod packages/sim/test/flight-bends-walk.test.ts packages/sim/test/trasa-podziemna.test.ts --files $D/lublin/terrain-bake.generated.ts --base fe6fd1d51 --out /tmp/claude-0/s/999399459739/scratchpad/schody3r2/dowA
pnpm dowod packages/sim/test/barriers-by-steps.test.ts --files $D/lublin/barriers.ts $D/world-barriers.ts --base fe6fd1d51 --out /tmp/claude-0/s/999399459739/scratchpad/schody3r2/dowB
pnpm dowod packages/sim/test/lamp-hosts-ends.test.ts packages/sim/test/lamps-on-walls.test.ts --files $D/lamp-hosts.ts --base fe6fd1d51 --out /tmp/claude-0/s/999399459739/scratchpad/schody3r2/dowC
