# kopia.sh <nazwa>: kopia czterech plikow silnika do f4/net/<nazwa>, uruchamialna w wezle
W=/home/user/SpinalTap/.claude/worktrees/gen-fartuch/packages/engine/src/renderer; D=/tmp/claude-0/s/999399459739/scratchpad/f4/net/$1; mkdir -p $D
for f in sheet-net sheet-legs sheet-skin sheet-file; do sed 's#from "\./\(sheet-[a-z]*\)"#from "./\1.ts"#' $W/$f.ts > $D/$f.ts; done
sed -i -E 's/^const ([A-Z]+) = ([0-9.]+( \/ [0-9]+)?);/const \1 = +(process.env.\1 ?? \2);/' $D/*.ts
