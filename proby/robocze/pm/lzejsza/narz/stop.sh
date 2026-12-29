#!/bin/bash
# zatrzymuje drzewo procesów własnego PID
t(){ for c in $(ps -o pid= --ppid $1); do t $c; done; kill $1 2>/dev/null; }
t $1
