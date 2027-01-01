#!/bin/bash
# ust.sh stone water pale dark more
sed -i -E "s/gives: \{ stone: [0-9.]+, water: [0-9.]+ \}, pale: [0-9.]+, bands: \{ dark: [0-9.]+, more: [0-9.]+ \}/gives: { stone: $1, water: $2 }, pale: $3, bands: { dark: $4, more: $5 }/" /home/user/SpinalTap/.claude/worktrees/bruk/packages/engine/src/npr/koi-pond.ts
