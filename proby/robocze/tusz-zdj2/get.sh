cd /tmp/claude-0/s/999399459739/scratchpad/tusz-zdj2
gh api repos/rembednarczyk/SpinalTap/actions/runs/52046685346/artifacts --jq '.artifacts[]|[.id,.name]|@tsv' | while read id n; do k=${n#zdjecia-}; [ -d part$k ] && continue; gh api repos/rembednarczyk/SpinalTap/actions/artifacts/$id/zip > part$k.zip && unzip -q -o part$k.zip -d part$k; echo part$k; done
