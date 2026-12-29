cd /home/user/SpinalTap/.claude/worktrees/wybor
node tools/mesh-tools/src/ktx2/bake.ts --out /dev/shm/wybor-ktx2 --watki 2
for f in /dev/shm/wybor-ktx2/*.vrm /dev/shm/wybor-ktx2/raport.json; do cmp $f packages/app/public/models/ktx2/$(basename $f) && echo same $(basename $f); done
rm -r /dev/shm/wybor-ktx2
echo KONIEC
