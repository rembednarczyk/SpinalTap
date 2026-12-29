#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad/pm; cd $S/kreska-lod/narz
for l in krakowskie-0,krakowskie-1,krakowskie-2,krakowskie-3 krakowskie-4,krakowskie-5,krakowskie-6,krakowskie-7 zdobienia-0,zdobienia-1,zdobienia-2,zdobienia-3 zdobienia-4,zdobienia-5,zdobienia-6,zdobienia-7; do
/home/user/bin/seki-heavy timeout 900 node grab.mjs $S/lzejsza/dist-po $S/kreska-lod/ruch "weather=clear&look=full&crowd=off&traffic=off&models=off" 22 1833 616 ruch.json $l; done
echo KONIEC
