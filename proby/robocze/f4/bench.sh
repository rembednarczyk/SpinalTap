# bench.sh wersja [ile] : najmniejsza mediana kosztu klatki
cd /tmp/claude-0/s/999399459739/scratchpad/f4
export LEGS="$(python3 -c "import json;print(json.load(open('u1env.json'))['LEGS'])")" SPEC="$(python3 -c "import json;print(json.load(open('u1env.json'))['SPEC'])")"
for i in $(seq ${2:-5}); do node --experimental-transform-types --no-warnings graj.ts $1 /tmp/claude-0/s/999399459739/scratchpad/e3f3/mori/n8.vrm 1 wyn/bench; done | grep -o "us: [0-9]*" | sort -k2 -n | head -2 | tr '\n' ' '; echo $1; md5sum wyn/bench/1.json | cut -c1-8
