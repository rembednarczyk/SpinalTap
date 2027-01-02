#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/pm; L=$PWD/lampiony
$L/run.sh $L/poludnie.json $L/dist-prob $L/po-poludnie
sed "s/\[\['kurt50', W.kurt50\], \['mega', KADRY.mega\]\]/[['mega', KADRY.mega]]/; s#'../lib.mjs'#'../lib.mjs'#; s#p3b2/kadry.json#/tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/kadry.json#" p3b3/migot.mjs > lampiony/migot.mjs
for v in przed prob; do /home/user/bin/seki-heavy timeout 900 node lampiony/migot.mjs $L/dist-$v $L/mig-$v > $L/mig-$v.log 2>&1; done
for c in marsz obrot; do /home/user/bin/seki-heavy timeout 900 node lampiony/film.mjs $L/dist-prob $L/film $c > $L/film-$c.log 2>&1; done
echo koniec >> $L/mig.log
