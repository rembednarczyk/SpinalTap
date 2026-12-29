#!/bin/bash
# kontrola: dwa uruchomienia TEJ SAMEJ wersji (dist-przed)
cd /tmp/claude-0/s/999399459739/scratchpad/pm/lzejsza/narz && mkdir -p ../kontrola && timeout 700 node para.mjs /tmp/claude-0/s/999399459739/scratchpad/pm/lzejsza/dist-przed /tmp/claude-0/s/999399459739/scratchpad/pm/lzejsza/dist-przed /tmp/claude-0/s/999399459739/scratchpad/pm/lzejsza/kontrola "weather=clear&look=full&crowd=off&traffic=off&models=off" 22 1833 616 rynek,krakowskie,zdobienia,mega
python3 roz.py /tmp/claude-0/s/999399459739/scratchpad/pm/lzejsza/kontrola rynek,krakowskie,zdobienia,mega
