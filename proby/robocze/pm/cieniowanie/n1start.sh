P=/tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie
until [ "$(gh api repos/rembednarczyk/SpinalTap/actions/runs/53051745746 --jq .status)" = completed ]; do sleep 20; done
bash $P/pobierz.sh 53051745746 f1
cd /home/user/SpinalTap/.claude/worktrees/cien2 && node tools/zdjecia/src/cli.ts $P/n1.json --ci --ref HEAD --out $P/n1; echo KONIEC $?
