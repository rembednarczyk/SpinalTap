S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-arena2; O=$S/v-arena2-out; mkdir -p $O
t(){ echo "== $1"; shift; local a=$(date +%s.%N); "$@"; echo "kod $? czas $(echo "$(date +%s.%N)-$a"|bc)"; }
uptime
t zimny pnpm podglad --arena cios --out $O/a
t cieply-stop pnpm podglad --arena stop --out $O/a
t cieply-cios2 pnpm podglad --arena cios --out $O/b
t cieply-noc pnpm podglad --arena stop --godzina 23 --out $O/noc
t zla pnpm podglad --arena cioss --out $O/z
t zamknij pnpm podglad --stop
t zimny2 pnpm podglad --arena chod --out $O/b
t cieply-cios3 pnpm podglad --arena cios --out $O/c
t zamknij pnpm podglad --stop
