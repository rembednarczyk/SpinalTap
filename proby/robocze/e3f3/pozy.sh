# pozy.sh <katalog wyjsciowy> <kto> <plik.vrm>: pozy pliku u postaci kto
set -e
cd /home/user/SpinalTap/.claude/worktrees/gen-fartuch; mkdir -p $1/$2
n=$(basename $3 .vrm)
VITEST_MAX_WORKERS=2 SEKI_POZY=$3 SEKI_POZY_OUT=$1/$2/$n.json SEKI_POZY_PLACHTA=1 SEKI_POZY_KTO=$2 $4 pnpm exec vitest run --config tools/character-preview/src/poses/vitest.config.ts > $1/$2/$n.log 2>&1 || { tail -30 $1/$2/$n.log; exit 1; }
