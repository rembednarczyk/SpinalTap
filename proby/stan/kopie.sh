#!/usr/bin/env bash
# Kopia na proby/generator-22-12: bieżące gałęzie (bundle), zlecenia, stan orkiestratora, dzienniki prac i arkusze (JPG).
set -u
S=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad; R=/home/user/SpinalTap; K=$S/kopia-wt/proby
exec 9>$S/kopie.lock; flock -n 9 || { echo "kopia już trwa"; exit 0; }
git -C $R fetch -q origin main
mkdir -p $K/kopie-teraz $K/zlecenia $K/stan $K/dzienniki $K/arkusze
rm -f $K/kopie-teraz/*.bundle $K/kopie-teraz/*.diff; rm -rf $K/kopie-teraz/*.nowe-pliki; : > $K/kopie-teraz/LISTA.md
for w in $R/.claude/worktrees/*/; do
  b=$(git -C $w branch --show-current); [ -n "$b" ] && [ "$b" != rejestr-1374 ] || continue
  [ "$(git -C $R rev-list --count origin/main..$b)" -gt 0 ] || continue
  f=$(echo $b | tr / _).bundle; git -C $R bundle create -q $K/kopie-teraz/$f origin/main..$b 2>/dev/null
  echo "- $b: $(git -C $R rev-parse $b), worktree $(basename $w), odtworzenie: git fetch <plik> $b:$b" >> $K/kopie-teraz/LISTA.md
  git -C $w diff HEAD > $K/kopie-teraz/$(echo $b | tr / _).niezapisane.diff; [ -s $K/kopie-teraz/$(echo $b | tr / _).niezapisane.diff ] || rm -f $K/kopie-teraz/$(echo $b | tr / _).niezapisane.diff
  # nowe pliki, których git jeszcze nie zna (git diff ich nie widzi); duże i node_modules odpadają
  n=$K/kopie-teraz/$(echo $b | tr / _).nowe-pliki; rm -rf "$n"
  git -C $w ls-files -o --exclude-standard -z | while IFS= read -r -d '' u; do [ "$(stat -c %s "$w/$u")" -lt 1000000 ] && mkdir -p "$n/$(dirname "$u")" && cp "$w/$u" "$n/$u.txt"; done
done
cp $S/*.md $S/*-workflow.js $K/zlecenia/ 2>/dev/null
cp /root/.claude/stan-orkiestratora*.md $S/stopka.txt $S/pr-map-*.txt $S/kopie.sh $S/pm/lib.mjs $S/pm/zdj.mjs $K/stan/ 2>/dev/null
for j in /root/.claude/projects/-home-user/*/subagents/workflows/*/journal.jsonl; do [ -f "$j" ] && cp "$j" $K/dzienniki/$(basename $(dirname $j)).jsonl; done
# skrypty robocze agentów (pomiary, mutacje, raporty) z ostatnich 36 h
mkdir -p $K/robocze; (cd $S && find . -maxdepth 4 \( -name node_modules -o -name 'dist*' -o -name kopia-wt -o -name proba-odtworzenia -o -name .git -o -name assets -o -name packages -o -name tools -o -name strona -o -name modele \) -prune -o -type f -size -60k -mmin -2160 \( -name '*.mjs' -o -name '*.py' -o -name '*.sh' -o -name 'mut*.json' -o -name 'n*.json' -o -name 'raport*.md' \) -print0 | xargs -0 -r cp --parents -t $K/robocze 2>/dev/null)
python3 -I - <<'P'
import glob,os
from PIL import Image
S="/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/"
for f in glob.glob(S+"pm/*/ark*.png")+glob.glob(S+"pm/*/kurtyny*.png")+glob.glob(S+"pm/*/rece*.png"):
    if "/cieniowanie/" in f or os.path.exists(os.path.join(os.path.dirname(f),"BEZ-KOPII")): continue  # arkusze z wzorami użytkownika: nigdy na GitHub
    o=S+"kopia-wt/proby/arkusze/"+f[len(S)+3:].replace("/","-")[:-4]+".jpg"
    if os.path.exists(o) and os.path.getmtime(o)>os.path.getmtime(f): continue
    i=Image.open(f).convert("RGB"); i.thumbnail((2600,2600)); i.save(o,quality=78)
for f in glob.glob(S+"pm/*/raport.md"): open(S+"kopia-wt/proby/arkusze/"+f[len(S)+3:].replace("/","-"),"w").write(open(f).read())
P
cp $S/wizja/src/variants/pelna-moc/dane/*.json $K/wizja/src/variants/pelna-moc/dane/ 2>/dev/null
cd $S/kopia-wt && git add proby && git diff --cached --quiet && { echo "bez zmian"; exit 0; }
(echo "docs(proby): kopia bieżących gałęzi, zleceń i dzienników"; echo; cat $S/stopka.txt) | git commit -q -F - && git diff --shortstat HEAD~1 && git push -q origin proby/generator-22-12 2>&1 | grep -v "^remote" ; echo "wypchnięte $(git rev-parse HEAD), na GitHubie $(git ls-remote origin refs/heads/proby/generator-22-12 | cut -c1-40)"
