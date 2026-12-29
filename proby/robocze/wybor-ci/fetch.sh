R=repos/rembednarczyk/SpinalTap
: > jobs.tsv
awk -F'\t' '$2!="success"||$6>1{print $1}' runs.tsv | while read id; do
 gh api "$R/actions/runs/$id/jobs?filter=all&per_page=100" --jq ".jobs[]|select(.conclusion==\"failure\")|[$id,.id,.name,.run_attempt]|@tsv" >> jobs.tsv || echo "ERR $id" >> err.txt
done
mkdir -p ann log
grep -i 'unit tests (\|Unit tests	\|Unit tests' jobs.tsv | grep -v Typecheck | cut -f2 | while read j; do
 gh api "$R/check-runs/$j/annotations?per_page=100" > ann/$j.json || echo "ERR ann $j" >> err.txt
 gh api "$R/actions/jobs/$j/logs" > log/$j.txt 2>>err.txt || true
done
echo done > ok
