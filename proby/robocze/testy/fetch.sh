S=/tmp/claude-0/s/999399459739/scratchpad; R=repos/rembednarczyk/spinaltap; cd $S/testy/dl
for id in $(head -14 ../runs-art.txt | cut -d' ' -f1); do
  mkdir -p $id; 
  gh api "$R/actions/runs/$id/jobs?per_page=100&filter=all" > $id/jobs.json
  gh api "$R/actions/runs/$id/artifacts?per_page=100" --jq '.artifacts[]|select(.name|startswith("unit-times"))|[.id,.name]|@tsv' | while read aid n; do
    mkdir -p $id/$n; gh api "$R/actions/artifacts/$aid/zip" > $id/$n/a.zip && (cd $id/$n && unzip -qo a.zip && rm a.zip); done
  jq -r '.jobs[]|select(.name|test("E2E|e2e"))|[.id,.name]|@tsv' $id/jobs.json | while IFS=$'\t' read j n; do gh api "$R/actions/jobs/$j/logs" > "$id/$j.log" 2>/dev/null; done
  echo $id ok
done
