S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/pm/kabury
W=$S/v-e14i2
A="pm gang gbieg gkuca gcel"; B="sbieg skuca schod sbieg0 skuca0"
/home/user/bin/seki-heavy timeout 600 node shoot.mjs shoot $S/pm/kabury/dist-strona-przed $W $S/v-e14i2-shots.json $S/v-e14i2-shots/przed $A
/home/user/bin/seki-heavy timeout 600 node shoot.mjs shoot $S/pm/kabury/dist-strona-r2 $W $S/v-e14i2-shots.json $S/v-e14i2-shots/po $A
/home/user/bin/seki-heavy timeout 600 node shoot.mjs shoot $S/pm/kabury/dist-strona-r2 $W $S/v-e14i2-shots.json $S/v-e14i2-shots/po $B
/home/user/bin/seki-heavy timeout 600 node shoot.mjs shoot $S/pm/kabury/dist-strona-przed $W $S/v-e14i2-shots.json $S/v-e14i2-shots/przed sbieg skuca
echo KONIEC
