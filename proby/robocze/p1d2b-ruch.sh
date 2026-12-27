S=/tmp/claude-0/s/999399459739/scratchpad; cd $S; until grep -q KONIEC pm/p1d2b/foto.log 2>/dev/null; do sleep 5; done
for k in skok jazda; do /home/user/bin/seki-heavy timeout 890 node p1d2b-ruch.mjs pm/p1d2b/dist-po pm/p1d2b/ruch/$k $k > pm/p1d2b/ruch/$k.log 2>&1; done; echo KONIEC >> pm/p1d2b/ruch/koniec
