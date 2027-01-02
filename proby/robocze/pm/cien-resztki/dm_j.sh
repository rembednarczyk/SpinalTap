# dm_j.sh <out> <scena> <lista> [q] [par]
P=/tmp/claude-0/s/999399459739/scratchpad/pm/cien-resztki
bash $P/z.sh "{\"dist\":\"$P/dist-po\",\"out\":\"$P/$1\",\"q\":\"${4:-high}\",\"swap\":1,\"akt\":\"talk\",\"nazwa\":\"$2\",\"lista\":\"$3\",\"par\":\"${5:-}\"}" 2>&1 | tail -8
