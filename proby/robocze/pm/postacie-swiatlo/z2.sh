#!/bin/bash
timeout 590 /home/user/bin/seki-heavy timeout 560 curl -sN --max-time 550 --data-binary "$1" http://127.0.0.1:8798/
