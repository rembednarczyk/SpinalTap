#!/bin/bash
cd "$(dirname "$0")"; cat lib.js "$@" | curl -s -m 590 --data-binary @- http://127.0.0.1:7461/
