cd /tmp/claude-0/s/999399459739/scratchpad/v-arena1-wt
run(){ NO_COLOR=1 timeout 400 node_modules/.bin/vitest run "$@" 2>&1 | grep -E "×|FAIL|Tests |Test Files|✓.*ms|Error:" | head -30; }
echo "## zmiana, testy czytające main i start"; run packages/app/test/hover-audio-session.test.ts packages/app/test/city-cost-work.test.ts packages/app/test/character-textures.test.ts packages/app/test/boot-params.test.ts packages/app/test/city-prop-files.test.ts packages/app/test/world-calls-session.test.ts packages/app/test/game-renderer.test.ts packages/app/test/boot.test.ts
echo "## boot.ts z main"; git show origin/main:packages/app/src/boot.ts > packages/app/src/boot.ts; run packages/app/test/boot.test.ts; git checkout -- packages/app/src/boot.ts
echo "## test wywołań na starym kodzie (b47d1d59e)"; git checkout -q --detach b47d1d59e; run packages/app/test/world-calls-session.test.ts; git checkout -q --detach cc01ba254
F=packages/app/src/presenters/time-of-day.ts
sed -i 's/if (level === this.sent) return;/if (this.sent !== null \&\& level <= this.sent) return;/' $F; git diff --stat
echo "## swiatlo tylko rosnie, testy app o porze dnia"; run $(grep -rln "time-of-day\|daylight" packages/app/test --include=*.test.ts --include=*.test.tsx)
git checkout -- $F
sed -i 's/sim.world, alpha,/sim.world, 1 - alpha,/' packages/app/src/world-view.ts; git diff --stat
echo "## 1-alfa, testy z render("; run $(grep -rlE "session\.render\(|\.render\((0|1|0\.[0-9]+)\)" packages/app/test --include=*.test.ts --include=*.test.tsx | head -40)
git checkout -- packages/app/src/world-view.ts; git status --short
