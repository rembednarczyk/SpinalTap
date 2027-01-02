#!/bin/bash
# the steps of the job "Models in Python", as they stand in ci.yml
for v in $(env | cut -d= -f1 | grep -E '^(VITEST|TEST|NODE_|VITE)'); do unset "$v"; done
part=$1; RUNNER_TEMP=/tmp/praca; mkdir -p $RUNNER_TEMP
export SEKI_MODELS_REQUIRED=1 VITEST_MAX_WORKERS=4
if [ "$part" != brak ]; then
  if [ ! -x $RUNNER_TEMP/v/bin/python3 ]; then
    s=$(date +%s); $(ls -d /opt/hostedtoolcache/Python/3.13*/x64/bin/python3 | tail -1) -m venv $RUNNER_TEMP/v
    $RUNNER_TEMP/v/bin/python3 -m pip install -q --require-hashes --only-binary :all: -r tools/blender/python-requirements.txt; echo "PROBA instalacja $(( $(date +%s)-s )) s"
  fi
  export PATH=$RUNNER_TEMP/v/bin:$PATH
fi
if [ "$part" = praca ]; then
  s=$(date +%s); python3 -I tools/blender/characters/head.py --hair A --out $RUNNER_TEMP/glowa.vrm > /dev/null; echo "PROBA glowa kod $? $(( $(date +%s)-s )) s"
  s=$(date +%s); SEKI_GLOWA=$RUNNER_TEMP/glowa.vrm SEKI_CITY_CACHE=off pnpm exec vitest run tools/blender/test --exclude '**/proba.test.ts' --reporter=verbose > $RUNNER_TEMP/log 2>&1; echo "PROBA vitest kod $? $(( $(date +%s)-s )) s"
  grep -aE "Tests |Test Files|✗|×|↓|Pomini|[0-9]{4,}ms" $RUNNER_TEMP/log | sed 's/^/PROBA  /' | cut -c1-190
  for t in characters/test/test_clothcheck.py characters/test/test_collar.py characters/test/test_body_head.py garments/test/test_coat.py garments/test/test_plecak.py "characters/test/test_tkanki.py Built"; do
    s=$(date +%s); python3 -I tools/blender/$t > $RUNNER_TEMP/log 2>&1; echo "PROBA $t kod $? $(( $(date +%s)-s )) s"; done
else
  cp tools/blender/characters/test/test_wardrobe.py $RUNNER_TEMP/kept.py
  [ "$part" = cofniety ] && cp tools/blender/characters/test/old_wardrobe.py tools/blender/characters/test/test_wardrobe.py
  SEKI_CITY_CACHE=off pnpm exec vitest run tools/blender/test/wardrobe.test.ts > $RUNNER_TEMP/log 2>&1; echo "PROBA $part vitest kod $?"
  grep -aE "Tests |FAIL |ModuleNotFound|AssertionError: np" $RUNNER_TEMP/log | sort -u | sed 's/^/PROBA  /' | cut -c1-190 | head -12
  cp $RUNNER_TEMP/kept.py tools/blender/characters/test/test_wardrobe.py
fi
