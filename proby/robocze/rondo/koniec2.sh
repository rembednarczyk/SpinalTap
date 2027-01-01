# czeka na zap.sh (PID $1), kopiuje src z commita i liczy gałąź
while kill -0 $1 2>/dev/null; do sleep 5; done
bash /tmp/claude-0/s/999399459739/scratchpad/rondo/sync.sh; bash /tmp/claude-0/s/999399459739/scratchpad/rondo/koniec.sh k
