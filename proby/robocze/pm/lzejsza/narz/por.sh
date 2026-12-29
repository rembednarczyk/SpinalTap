#!/bin/bash
# por.sh <kadry> [czas] [licz]
cd /tmp/claude-0/s/999399459739/scratchpad/pm/lzejsza/narz; timeout 230 node odtworz.mjs /tmp/claude-0/s/999399459739/scratchpad/pm/lzejsza/wej "$1" "{\"A\":\"/tmp/claude-0/s/999399459739/scratchpad/pm/lzejsza/przed/packages/engine/src\",\"B\":\"${4:-/home/user/SpinalTap/.claude/worktrees/lzejsza/packages/engine/src}\",\"licz\":${3:-false},\"klasy\":${KL:-false},\"czas\":${2:-1}${LOD:+,\"lod\":true}${POL:+,\"pol\":true}}" 2>&1 | grep -v '^ *at ' | cut -c1-1300 | head -60
