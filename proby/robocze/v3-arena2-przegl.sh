S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v3-arena2; O=$S/v3-arena2-out
t(){ echo "== $1 (load $(cut -d' ' -f1 /proc/loadavg))"; shift; local a=$(date +%s.%N); "$@" 2>&1 | grep -v '^$\|^>'; echo "czas $(echo "$(date +%s.%N)-$a"|bc)"; }
t zimny-cios pnpm podglad --arena cios --out $O/a
t ciepły-cios2 pnpm podglad --arena cios --out $O/b
t ciepły-chod pnpm podglad --arena chod --out $O/a
t ciepły-chod2 pnpm podglad --arena chod --out $O/b
t stop pnpm podglad --stop
t zimny-stop pnpm podglad --arena stop --out $O/a
t ciepły-cios3 pnpm podglad --arena cios --out $O/c
t stop pnpm podglad --stop
