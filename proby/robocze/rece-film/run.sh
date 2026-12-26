R=/tmp/claude-0/s/999399459739/scratchpad/rece-film
for m in biegnie,ranna-idzie idzie,stoi sprint,ranna-stoi; do for v in po przed; do
/home/user/bin/seki-heavy bash -c "cd $R/$v && timeout 900 node tools/character-preview/src/film-rece.ts $R/klatki-$v $m" 2>&1 | tail -8; done; done; echo KONIEC
