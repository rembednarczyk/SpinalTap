S=/tmp/claude-0/s/999399459739/scratchpad; R2=$S/postacie-drobne/r2
bash $R2/shotpo.sh po5 pdrozmowa,pdchodzi
cd $S/pd-main; git checkout -q HEAD -- packages/engine/src; cp -r /home/user/SpinalTap/.claude/worktrees/postacie-drobne/packages/engine/src/. packages/engine/src/
/home/user/bin/seki-heavy timeout 800 pnpm -s podglad:postac tetsu --out $R2/po5 --arkusze pdtelefon --ciala kaito,genzo,tomo,gull-guard,hana,takumi,hina,setsuko --bez-raportu
git checkout -q HEAD -- packages/engine/src
cd /home/user/SpinalTap/.claude/worktrees/postacie-drobne
R=packages/engine/src/renderer; T=packages/engine/test
for t in phone-hold phone-arm; do echo "== $t"; pnpm -s dowod $T/$t.test.ts --files $R/activity-props.ts $R/character-activities.ts $R/finger-pose.ts $R/character-rig.ts $R/model-rig.ts $R/character-builds.ts $R/clips/activity-clips.ts --base origin/main --out $S/pd-dowod2-$t 2>&1 | tail -4; done
echo KONIEC
