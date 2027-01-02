K=/tmp/claude-0/s/999399459739/scratchpad/pm/kucanie
export PORO=1
$K/dzis.sh $K/t.sh packages/engine/test/crouch-moves.test.ts --silent=false > /dev/null 2>&1; grep -E '^\S.*[{]"hips|^śmierć' $K/t.log > $K/cmp-dzis.txt
$K/t.sh packages/engine/test/crouch-moves.test.ts --silent=false >/dev/null 2>&1; grep -E '^\S.*[{]"hips|^śmierć' $K/t.log > $K/cmp-nowe.txt; echo ok > $K/cmp.done
