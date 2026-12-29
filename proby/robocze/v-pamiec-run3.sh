S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-pamiec; E=packages/engine
t(){ pnpm exec vitest run "$@" 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | grep -E "^ *FAIL|Tests |Error:" | sort -u | cut -c1-260; }
echo "## HEAD"; t $E/test/{sink-data,map-names-atlas,spring-bones-same,cloth-dent,vehicle-fleet-rooms,signage-chunks,vehicle-hover-sent}.test.ts
p(){ echo "## baza: $1 -> $2"; git checkout -q a4bc5d801 -- $(for f in $1; do echo $E/src/$f; done); t $E/test/$2.test.ts; git checkout -q 5fe6755b5 -- $E/src; }
p "renderer/dressing.ts renderer/mapcity/skyline.ts" sink-data
p renderer/mapcity/map-signs.ts map-names-atlas
p renderer/spring-bones.ts spring-bones-same
p npr/cloth-dent.ts cloth-dent
p "renderer/vehicle-fleet.ts renderer/vehicle-fleet-buffers.ts" vehicle-fleet-rooms
git status --short
