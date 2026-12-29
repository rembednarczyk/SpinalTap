#!/bin/bash
# por.sh <A src> <B src> <kadry> [czas] [licz] [katalog wejść] [zrzut]
K=/tmp/claude-0/s/999399459739/scratchpad/pm; cd $K/kreska-lod/narz
timeout 230 node odtworz.mjs "${6:-$K/lzejsza/wej}" "$3" "{\"A\":\"$1\",\"B\":\"$2\",\"licz\":${5:-false},\"czas\":${4:-1}${7:+,\"zrzut\":\"$7\"}${POL:+,\"pol\":true}}" 2>&1 | grep -v '^ *at ' | cut -c1-900
