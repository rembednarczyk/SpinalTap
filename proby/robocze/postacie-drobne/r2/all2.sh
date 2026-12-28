cd /tmp/claude-0/s/999399459739/scratchpad/pd-main; S=/tmp/claude-0/s/999399459739/scratchpad/postacie-drobne/r2
for f in $1; do PD_WHO="$(cat $S/who$f.json)" timeout 60 pnpm exec vitest run packages/engine/test/zz-pd-all.test.ts </dev/null 2>&1 | grep -E "deep|Error|×" ; done | sed -E 's/left>0 0 \(0.0..0.0\) //; s/-Infinity/-/; s/n48 //; s/([0-9.-]+)\.\.\1 /\1 /g; s/root [^ ]+ //' | cut -c1-160
