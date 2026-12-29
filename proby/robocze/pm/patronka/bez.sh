cd /tmp/claude-0/s/999399459739/scratchpad/pm
for d in przed koniec; do for w in full brak; do p="weather=clear&crowd=off&traffic=off"; [ $w = full ] && p="$p&look=full"; /home/user/bin/seki-heavy timeout 900 node zdj.mjs patronka/dist-$d patronka/n/$w-$d "$p" 22 m10,m40 patronka/kadry.json; done; done; echo koniec
