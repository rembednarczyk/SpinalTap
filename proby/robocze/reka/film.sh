R=/tmp/claude-0/s/999399459739/scratchpad/reka; cd $R/film-wt
V=packages/engine/src/renderer/character-views.ts
for w in ${WER:-przed po}; do
  [ $w = przed ] && sed -i 's|^      handsOverGround(|      //handsOverGround(|' $V || sed -i 's|^      //handsOverGround(|      handsOverGround(|' $V
  for n in ${KTO:-goro ume genzo}; do /home/user/bin/seki-heavy timeout 900 node tools/character-preview/src/reka-film.ts $R/kl-$w $n $OPC 2>&1 | tail -4; done
done
echo KONIEC
