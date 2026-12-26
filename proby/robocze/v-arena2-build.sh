S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-arena2; O=$S/v-arena2-out; mkdir -p $O
pnpm --filter @seki/app exec vite build --logLevel error --outDir $O/dist-po --emptyOutDir
git checkout -q --detach 7bc6df4e78694e66c612d365a82a4b94274ca103
pnpm --filter @seki/app exec vite build --logLevel error --outDir $O/dist-przed --emptyOutDir
git checkout -q --detach 11894d4f648fb815368bc6c118073cad8f7ddcd9
node $S/arena2/size.mjs $O/dist-przed | cut -c1-200; node $S/arena2/size.mjs $O/dist-po | cut -c1-200
