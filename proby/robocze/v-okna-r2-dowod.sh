cd /tmp/claude-0/s/999399459739/scratchpad/v-okna-r2 || exit 1
O=/tmp/claude-0/s/999399459739/scratchpad/v-okna-r2-dowod; mkdir -p $O; rm -f $O/podsumowanie
r(){ n=$1; shift; timeout 600 pnpm dowod "$@" --no-lock --base origin/main --out $O/$n > $O/$n.log 2>&1; echo "$n kod $?" >> $O/podsumowanie; grep -E "dowód|brak dowodu|→|pada" $O/$n.log | tail -5 | cut -c1-300 >> $O/podsumowanie; }
r g2003 packages/persistence/test/indexed-db-recovery.test.ts packages/app/test/autosave-retry.test.ts packages/app/test/save-refused-session.test.ts --files packages/persistence/src/indexed-db-store.ts packages/app/src/presenters/save-error.ts packages/app/src/controllers/save-controller.ts
r g2019 packages/ui/test/debrief-time.test.tsx --files packages/ui/src/hud/contract-card.tsx packages/ui/src/game-ui.tsx
r g2047 packages/ui/test/reload-note.test.tsx packages/ui/test/pad-menu-nav.test.tsx --files packages/ui/src/menus/settings-panel.tsx packages/ui/src/menus/use-screen-nav.ts
r g1989 packages/ui/test/title-messages.test.tsx packages/app/test/title-messages-ui.test.tsx --files packages/ui/src/game-ui.tsx packages/ui/src/hud/hud.tsx packages/ui/src/hud/toasts.tsx packages/app/src/session-flow.ts packages/app/src/controllers/save-controller.ts
r g2018 packages/app/test/encounter-panel-session.test.ts packages/sim/test/street-scene-start.test.ts --files packages/sim/src/world/street-scenes.ts packages/app/src/session-loop.ts
r g1891 packages/sim/test/street-crime-assist.test.ts --files packages/sim/src/world/micro-events.ts
echo KONIEC >> $O/podsumowanie
