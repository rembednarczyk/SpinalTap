# przegląd rundy: bash stan.sh
S=/tmp/claude-0/s/999399459739/scratchpad; J=$(ls -d /root/.claude/projects/-home-user/ddc6f520-*/subagents/workflows)
date -u; uptime; free -g | sed -n 2p
for r in "$@"; do echo "== $r wyniki: $(grep -c '"type":"result"' $J/$r/journal.jsonl)"; f=$(ls -t $J/$r/agent-*.jsonl | head -1); ls -l --time-style=+%H:%M $f | awk '{print $6,$7}' | sed 's#/root.*/##'; tail -n 40 $f | jq -r 'select(.type=="assistant")|.message.content[]?|if .type=="text" then "T: "+.text elif .type=="tool_use" then "U: "+((.input.description//.input.command//"")|tostring|.[0:220]) else empty end' | tail -n 3; done
for w in glebia farba rece karta; do d=/home/user/SpinalTap/.claude/worktrees/$w; [ -d $d ] && { echo "== $w"; git -C $d log -4 --format='%h %cd %s' --date=format:%H:%M; }; done
tail -n 4 /tmp/seki-heavy-wait.log | cut -c1-170; echo "kolejka: $(ls /tmp/seki-heavy.queue | wc -l)"
gh api "repos/rembednarczyk/spinaltap/pulls?state=open" --jq '.[]|"PR \(.number) \(.title)"'
timeout 100 bash $S/kopie.sh 2>&1 | tail -n 1
