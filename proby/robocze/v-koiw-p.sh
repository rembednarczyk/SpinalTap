timeout 120 pnpm exec vitest run packages/engine/test/v-koiw-p.test.ts 2>&1 | grep -E "Tests|Error" | head -4
echo "--- mutacja" >> /tmp/claude-0/s/999399459739/scratchpad/v-koiw-p.txt
sed -i "s/bool pond = front && pondPane/bool pond = pondPane/" packages/engine/src/npr/toon-rooms.ts; git diff --stat
timeout 120 pnpm exec vitest run packages/engine/test/v-koiw-p.test.ts 2>&1 | grep -E "Tests|Error" | head -4
