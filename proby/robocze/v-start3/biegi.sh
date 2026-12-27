#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/v-start3
P=$PWD/po/packages/app/dist; B=$PWD/przed/packages/app/dist
h() { /home/user/bin/seki-heavy timeout 300 "$@"; echo "kod $?"; }
h node ../v-start2/kurtka.mjs . "przed1=$B" >> pary.log 2>&1
h node ../v-start2/kurtka.mjs . "po1=$P" >> pary.log 2>&1
KURTKA=0 h node sonda.mjs po-zapis $P zapis >> sonda.log 2>&1
KURTKA=zerwij h node sonda.mjs po-nowa-zerwij $P nowa >> sonda.log 2>&1
h node ../v-start2/kurtka.mjs . "przed2=$B" >> pary.log 2>&1
h node ../v-start2/kurtka.mjs . "po2=$P" >> pary.log 2>&1
h node sonda.mjs po-kit $P kit >> sonda.log 2>&1
KURTKA=1000 h node sonda.mjs po-zapis1000 $P zapis >> sonda.log 2>&1
KURTKA=zerwij h node sonda.mjs po-zapis-zerwij $P zapis >> sonda.log 2>&1
KURTKA=1000 h node sonda.mjs po-nowa1000 $P nowa >> sonda.log 2>&1
KURTKA=404 h node sonda.mjs po-nowa404 $P nowa >> sonda.log 2>&1
echo koniec >> sonda.log
