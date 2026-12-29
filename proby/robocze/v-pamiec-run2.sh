S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-pamiec
cp $S/v-pamiec-flota.test.ts packages/engine/test/v-flota.test.ts
R=packages/engine/src/renderer
git show a4bc5d801:$R/vehicle-fleet.ts | sed 's#"./vehicle-fleet-buffers"#"./old-vehicle-fleet-buffers"#' > $R/old-vehicle-fleet.ts
git show a4bc5d801:$R/vehicle-fleet-buffers.ts > $R/old-vehicle-fleet-buffers.ts
rm -f $S/v-pamiec-flota.txt; DUMP=$S/v-pamiec-flota pnpm exec vitest run packages/engine/test/v-flota.test.ts --testTimeout 200000 2>&1 | tail -40; cat $S/v-pamiec-flota.txt
