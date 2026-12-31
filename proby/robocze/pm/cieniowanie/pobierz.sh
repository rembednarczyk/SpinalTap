# pobierz.sh <id przebiegu> <katalog>: rozpakowuje kazda czesc raz
cd /tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie; mkdir -p $2/cz
gh api "repos/rembednarczyk/SpinalTap/actions/runs/$1/artifacts?per_page=60" --jq '.artifacts[]|select(.name|startswith("zdjecia-"))|[.id,.name]|@tsv' | while read id n; do
[ -d $2/cz/$n ] || { gh api repos/rembednarczyk/SpinalTap/actions/artifacts/$id/zip > $2/$n.zip && mkdir -p $2/cz/$n && unzip -qo $2/$n.zip -d $2/cz/$n; rm -f $2/$n.zip; }; done
find $2/cz \( -name '*.png' -o -name '*.jpg' \) -exec ln -f {} $2/ \; ; ls $2 | grep -c 'png\|jpg'
