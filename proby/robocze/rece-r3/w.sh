for i in $(seq 22); do grep -q Duration $O/$1.log 2>/dev/null && break; sleep 5; done; grep -E "✗|Error|FAIL" $O/$1.log | head -5;  python3 $O/tab.py $O/$1.jsonl ${2:-/dev/null}
