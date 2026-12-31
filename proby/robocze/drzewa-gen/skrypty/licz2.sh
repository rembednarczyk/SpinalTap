W=/home/user/SpinalTap/.claude/worktrees/drzewa; B=/tmp/claude-0/s/999399459739/scratchpad/drzewa-gen/skrypty; cd $W
node --input-type=module -e "
const {rolldown}=await import('/home/user/SpinalTap/node_modules/.pnpm/rolldown@1.2.15/node_modules/rolldown/dist/index.mjs');
const b=await rolldown({input:'$B/licz2.mts',platform:'node',external:[/^@babylonjs/],resolve:{alias:{'@seki/core':'$W/packages/core/src/index.ts'}},logLevel:'silent'}); await b.write({file:'$B/licz2.mjs',format:'esm',codeSplitting:false});" && node $B/licz2.mjs
