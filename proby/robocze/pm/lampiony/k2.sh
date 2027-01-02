#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/pm/lampiony; while ! grep -q koniec film2b.log 2>/dev/null; do sleep 3; done
for i in 1 2 3; do /home/user/bin/seki-heavy timeout 900 node koszt2.mjs high $PWD/dist-przed $PWD/dist-po > koszt2.log 2>&1; grep -q "^koniec" koszt2.log && break; done; echo "koniec calosc" >> koszt2.log
