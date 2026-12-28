P=/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a
for i in $(seq 40); do a=$(free -m | awk '/Mem/{print $7}'); if [ $a -gt 7300 ] || [ "$3" = go ]; then rm -rf $P/pod/$1; bash $P/pod.sh $1 $1 $2; grep -q "rc=0" $P/$1.log && exit; fi; sleep 20; done
