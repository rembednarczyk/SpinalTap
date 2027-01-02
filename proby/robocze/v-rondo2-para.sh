# para.sh: main i gałąź równolegle w jednym miejscu kolejki (2 wątki)
S=/tmp/claude-0/s/999399459739/scratchpad; bash $S/v-rondo2-jeden.sh m "$@" & bash $S/v-rondo2-jeden.sh k "$@" & wait
