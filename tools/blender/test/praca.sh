#!/bin/bash
# the steps of the job "Models in Python", as they stand in ci.yml
for v in $(env | cut -d= -f1 | grep -E '^(VITEST|TEST|NODE_|VITE)'); do unset "$v"; done
mv tools/blender/test/proba.test.ts /tmp/proba.test.ts.odlozony; trap "mv /tmp/proba.test.ts.odlozony tools/blender/test/proba.test.ts" EXIT
part=$1; RUNNER_TEMP=/tmp/praca; mkdir -p $RUNNER_TEMP
export SEKI_MODELS_REQUIRED=1 SEKI_X=1
if [ "$part" != brak ]; then
  if [ ! -x $RUNNER_TEMP/v/bin/python3 ]; then
    s=$(date +%s); $(ls -d /opt/hostedtoolcache/Python/3.13*/x64/bin/python3 | tail -1) -m venv $RUNNER_TEMP/v
    $RUNNER_TEMP/v/bin/python3 -m pip install -q --require-hashes --only-binary :all: -r tools/blender/python-requirements.txt; echo "PROBA instalacja $(( $(date +%s)-s )) s"
  fi
  export PATH=$RUNNER_TEMP/v/bin:$PATH
fi
if [ "$part" = praca ]; then
  python3 - <<'P' > /dev/null 2>&1 || python3 -m pip install -q pyyaml
import yaml
P
  python3 - <<'P'
import yaml
for s in yaml.safe_load(open('.github/workflows/ci.yml'))['jobs']['models']['steps']:
    if s.get('name','').startswith('The tests'):
        n='a' if 'Vitest starts' in s['name'] else 'b'
        env=''.join(f'export {k}="{v}"\n' for k,v in s.get('env',{}).items()).replace('${{ runner.temp }}','/tmp/praca')
        open(f'/tmp/praca/{n}.sh','w').write(env+s['run'].replace('tools/blender/test\n','tools/blender/test --reporter=verbose\n'))
P
  for n in a b; do s=$(date +%s); bash -e /tmp/praca/$n.sh > $RUNNER_TEMP/log 2>&1; echo "PROBA krok $n kod $? $(( $(date +%s)-s )) s"
  grep -aE "Tests |×|(Shirt|Trousers): .*ms|^Ran|^FAILED|^OK" $RUNNER_TEMP/log | sed 's/^/PROBA  /;s/|shared-plain|.*sides//' | cut -c1-150; done
else
  cp tools/blender/characters/test/test_wardrobe.py $RUNNER_TEMP/kept.py
  [ "$part" = cofniety ] && cp tools/blender/characters/test/old_wardrobe.py tools/blender/characters/test/test_wardrobe.py
  SEKI_CITY_CACHE=off pnpm exec vitest run tools/blender/test/wardrobe.test.ts > $RUNNER_TEMP/log 2>&1; echo "PROBA $part vitest kod $?"
  grep -aE "Tests |FAIL |ModuleNotFound|AssertionError: np" $RUNNER_TEMP/log | sort -u | sed 's/^/PROBA  /' | cut -c1-190 | head -12
  cp $RUNNER_TEMP/kept.py tools/blender/characters/test/test_wardrobe.py
fi
