#!/bin/bash
P=$1; shift; cd "$(dirname "$0")"; cat "$@" | curl -s -m 590 --data-binary @- http://127.0.0.1:$P/
