#!/bin/bash
D=/tmp/claude-0/s/999399459739/scratchpad/ruch/obsada/dom; T=packages/engine/test/cast-moves.test.ts; mu(){ $D/mm.sh "$1" "$2" $T | grep -vE "AssertionError|⎯"; }
mu clips/full-body.ts 's/sum + v.y, 0);/sum + v.y, 1);/'
mu clips/full-hands.ts 's/rotationOf(side === 0 ? rig.wristL : rig.wristR))).scaleInPlace(PALM)/rotationOf(true ? rig.wristL : rig.wristR))).scaleInPlace(PALM)/'
mu clips/full-hands.ts 's/scaleInPlace(PALM)/scaleInPlace(0)/'
mu clips/full-lean.ts 's/Math.min(alone ? SINK_ALONE/Math.min(true ? SINK_ALONE/'
mu clips/leg-pose.ts '211s/limpOf(rig.hurt ?? 0)/0/'
mu clips/upper-clips.ts 's/=> (side === 1 \&\& rig.fullClears/=> (true \&\& rig.fullClears/'
mu clips/upper-clips.ts 's/^const LEANT = 0.4;/const LEANT = 1.2;/'
mu clips/body-pose.ts 's/if (alive \&\& rig.full) keepPelvis/if (true \&\& rig.full) keepPelvis/'
mu clips/full-lean.ts 's/^const STRAIGHTENS = 4;/const STRAIGHTENS = 2;/'
echo KONIEC
