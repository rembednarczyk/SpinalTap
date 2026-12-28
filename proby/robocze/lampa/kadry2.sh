set -e
cd /home/user/SpinalTap/.claude/worktrees/lampa
pnpm build > $1/build3.log 2>&1
rm -rf /tmp/claude-0/s/999399459739/scratchpad/lampa/dist-2
cp -r packages/app/dist $1/dist-2
cd $1
node ulica.mjs dist-2 w3 "weather=rain&crowd=off&traffic=off" 22 '{"a":[473,264,462,226,1.7,0],"b":[456,204,466,236,1.7,0],"c":[466,232,456,205,1.7,0],"d":[349,94,333,102.6,4,0],"e":[684,143,671,139,3,0],"f":[766,184,755.8,176.6,4,0]}'
