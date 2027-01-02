#!/bin/bash
# buduj.sh <katalog dist>: gra z bieżącego worktree cien2
cd /home/user/SpinalTap/.claude/worktrees/postacie-swiatlo/packages/app
NODE_ENV=production /home/user/bin/seki-heavy timeout 800 pnpm exec vite build --logLevel error --outDir "$1" --emptyOutDir && git rev-parse HEAD > "$1.sha" && echo "GOTOWE $(cat $1.sha)"
