cd /tmp/claude-0/s/999399459739/scratchpad/pm
for d in "wspolne/f2a2439/dist zero-main" "wspolne/f2a2439/dist zero-main2" "p3b2/dist-po zero-po"; do timeout 280 node p3b2/zero.mjs ${d% *} p3b2/${d#* } 'weather=clear' 22 gora,polnoc,kurt50; done
