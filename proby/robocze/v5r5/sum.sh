for d in down up; do grep -E "^$d " $1 | sed -E 's/^([^:]*): hips ([^ ]*) .*\(>7: ([0-9]*).48\) ([^ ]*) .*/\1 h\2 n\3 k\4/' | tr '\n' ';'; echo; done
