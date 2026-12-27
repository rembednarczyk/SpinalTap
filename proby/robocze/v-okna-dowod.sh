cd /tmp/claude-0/s/999399459739/scratchpad/v-okna || exit 1
O=/tmp/claude-0/s/999399459739/scratchpad/v-okna-dowod; mkdir -p $O
r(){ n=$1; shift; timeout 900 pnpm dowod "$@" --no-lock --base origin/main --out $O/$n > $O/$n.log 2>&1; echo "$n kod $?" >> $O/podsumowanie; tail -4 $O/$n.log >> $O/podsumowanie; }
r g1989 packages/ui/test/title-messages.test.tsx packages/app/test/title-messages-ui.test.tsx --files packages/ui/src/game-ui.tsx packages/ui/src/hud/hud.tsx packages/ui/src/hud/toasts.tsx packages/app/src/session-flow.ts packages/app/src/controllers/save-controller.ts
r g2003 packages/app/test/save-refused-session.test.ts --files packages/app/src/presenters/save-error.ts packages/app/src/controllers/save-controller.ts
r g2018 packages/app/test/encounter-panel-session.test.ts packages/sim/test/street-scene-start.test.ts --files packages/sim/src/world/street-scenes.ts packages/app/src/session-loop.ts
r g2019 packages/ui/test/debrief-time.test.tsx --files packages/ui/src/hud/contract-card.tsx packages/ui/src/game-ui.tsx
r g2047 packages/ui/test/reload-note.test.tsx --files packages/ui/src/menus/settings-panel.tsx
r g1891 packages/sim/test/street-crime-assist.test.ts --files packages/sim/src/world/micro-events.ts packages/sim/src/systems/ai/ganger-perception.ts packages/sim/src/systems/ai/ganger-restraint.ts
echo KONIEC >> $O/podsumowanie
timeout 900 pnpm mutate ../v-okna-mut.json --no-lock --out ../v-okna-mut > ../v-okna-mut.log 2>&1; echo MUT KONIEC >> $O/podsumowanie
