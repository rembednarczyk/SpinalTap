#!/usr/bin/env bash
# Oddanie pracy agenta do PR-a (ADR-0122 P5), dla orkiestratora po raporcie agenta.
#
#   tools/orkiestracja/handoff.sh [--dry-run] [--keep-body] [--stopka <plik>] <worktree> <tytuł> <plik-opisu>
#
# Kroki w <worktree> (gałąź agenta):
#  1. git fetch origin main i, gdy gałąź nie ma origin/main, `git merge origin/main` z wiadomością
#     „chore: scalenie main do <gałąź>” i stopką; konflikt: scalenie zostaje otwarte (MERGE_MSG ma już
#     stopkę), lista plików, kod 3; konflikt tylko w plikach generowanych (docs/rejestry-indeks.md,
#     packages/app/public/map/*) skrypt rozwiązuje sam: wersja main, `rej.py index`, commit scalenia z MERGE_MSG,
#     przy mapie `seki-heavy pnpm map:przelicz` (ORKIESTRACJA_PRZELICZ zmienia polecenie) i osobny commit ze stopką;
#  2. `python3 -I tools/rejestry/rej.py index`; zmieniony indeks idzie osobnym commitem ze stopką;
#  3. `git push -u origin HEAD:<gałąź>`, do 4 ponowień (2, 4, 8, 16 s); odrzucenie (non-fast-forward) bez ponowień;
#  4. PR przez `gh api repos/<repo>/pulls` (title, head, base=main, body z pliku); otwarty PR tej gałęzi
#     zostaje, nowego nie zakłada, a jego opis dostaje treść pliku (`PATCH …/pulls/<n>`, zmiana 19.12): plik opisu
#     jest pisany na to oddanie (po rundzie poprawek nowy dowód), a weryfikator, after-merge (G-NNN z opisu)
#     i tablica czytają opis z GitHuba, więc stary opis by je myliły. --keep-body zostawia opis bez zmian
#     (after-merge --refresh: sam main do PR-a, opis z mapy może być starszy niż ten na GitHubie);
#  5. wstrzymanie PR-a (`pnpm state --hold` po NIE PRZYJĘTE) zdjęte po udanym pushu: push poprawek idzie
#     dopiero po PRZYJĘTE weryfikatora. Kluczem jest numer PR-a z kroku 4, nie gałąź (lista trzyma numery).
#  0. odmowa (kod 2), gdy skrypt leży w oddawanym worktree: wołaj z głównego checkoutu (19.12);
#  6. ostrzeżenie (19.12, lekcja G-1092): gałąź zmienia `packages/*/src` (poza testami) i nie dodaje pliku
#     w `changelog.d/` → linia na stderr i dopisek „changelog: BRAK” w wyniku; push idzie dalej, bo nie każda
#     zmiana w src jest widoczna dla gracza. --no-changelog: zmiana niewidoczna, dopisek „changelog: pominięty”.
# Wynik (stdout, jedna linia): `handoff: PR #<n> sha <pełny sha> gałąź <gałąź> (…)`.
#
# Stopka (dwie linie atrybucji z instrukcji sesji) nie leży w repo: `--stopka <plik>` albo zmienna
# ORKIESTRACJA_STOPKA. --dry-run robi kroki lokalne (scalenie, indeks, commity), a push, POST, PATCH i zdjęcie
# wstrzymania tylko wypisuje.
# Kody: 2 zły argument albo stan, 3 konflikt scalenia, 4 indeks rejestrów, 5 push, 6 API GitHuba, 7 map:przelicz.
# Bez force-push, amend, --no-verify i stash.
set -euo pipefail

# ADR-0122 P11: --help before any work.
case " $* " in *" --help "*)
  cat <<'POMOC'
Oddanie pracy agenta do PR-a (ADR-0122 P5), dla orkiestratora po raporcie agenta.
Użycie: pnpm handoff [--dry-run] [--keep-body] [--no-changelog] [--stopka <plik>] <worktree> <tytuł> <plik-opisu>
Wejście: worktree gałęzi agenta; stopka atrybucji z --stopka albo ORKIESTRACJA_STOPKA.
Wyjście: scalenie origin/main, gdy gałąź go nie ma (konflikt tylko w indeksie rejestrów albo mapie
  packages/app/public/map: wersja main, indeks i map:przelicz w osobnym commicie), indeks rejestrów, push, PR
  przez gh api; istniejący PR dostaje opis z pliku (PATCH; --keep-body: bez zmiany opisu); wstrzymanie PR-a
  (pnpm state --hold) zdjęte po pushu; jedna linia „handoff: PR #<n> sha <sha> gałąź <gałąź> (…)”.
  --dry-run robi kroki lokalne, push, POST, PATCH i zdjęcie wstrzymania tylko wypisuje.
  Zmiana w packages/*/src bez pliku w changelog.d/: ostrzeżenie na stderr i „changelog: BRAK” w wyniku
  (--no-changelog: zmiana niewidoczna dla gracza, „changelog: pominięty”).
Kody: 0 gotowe, 2 zły argument albo stan, 3 konflikt scalenia, 4 indeks rejestrów, 5 push, 6 API GitHuba,
  7 map:przelicz.
POMOC
  exit 0 ;;
esac
NAZWA=handoff
. "$(dirname "${BASH_SOURCE[0]}")/common.sh"

DRY_RUN=0 KEEP_BODY=0 NO_CHANGELOG=0
stopka="${ORKIESTRACJA_STOPKA:-}"
args=()
while [ $# -gt 0 ]; do
  case "$1" in
    --dry-run) DRY_RUN=1 ;;
    --keep-body) KEEP_BODY=1 ;;
    --no-changelog) NO_CHANGELOG=1 ;;
    --stopka) [ $# -ge 2 ] || { echo "handoff: --stopka bez pliku" >&2; exit 2; }; stopka=$(cat -- "$2"); shift ;;
    -*) echo "handoff: nieznana opcja $1" >&2; exit 2 ;;
    *) args+=("$1") ;;
  esac
  shift
done
if [ "${#args[@]}" -ne 3 ]; then
  echo "użycie: handoff.sh [--dry-run] [--keep-body] [--no-changelog] [--stopka <plik>] <worktree> <tytuł> <plik-opisu>" >&2
  exit 2
fi
wt="${args[0]}" title="${args[1]}" body="${args[2]}"
body=$(cd "$(dirname -- "$body")" && pwd)/$(basename -- "$body")
[ -d "$wt" ] || { echo "handoff: brak worktree $wt" >&2; exit 2; }
[ -s "$body" ] || { echo "handoff: pusty albo brak pliku opisu $body" >&2; exit 2; }
stopka=$(printf '%s' "$stopka" | sed -e '/^[[:space:]]*$/d')
[ -n "$stopka" ] || { echo "handoff: brak stopki (--stopka <plik> albo ORKIESTRACJA_STOPKA)" >&2; exit 2; }

g() { git -C "$wt" "$@"; }
# Skrypt z oddawanego worktree (19.12): gałąź agenta niesie swoją, często starą wersję narzędzi, a scalenie main
# w kroku 1 podmienia ten plik w trakcie działania. #1881 i #1903 dostały przez to stary handoff (bez PATCH opisu
# i zdjęcia wstrzymania). Wołaj z głównego checkoutu: pnpm -C <główny checkout> handoff …
skrypt=$(cd "$(dirname -- "${BASH_SOURCE[0]}")" && git rev-parse --show-toplevel 2>/dev/null || true)
if [ -n "$skrypt" ] && [ "$skrypt" = "$(g rev-parse --show-toplevel)" ]; then
  echo "handoff: skrypt pochodzi z oddawanego worktree $wt (stara wersja narzędzi, scalenie main podmieni go w trakcie);" \
    "uruchom z głównego checkoutu: pnpm -C <główny checkout> handoff …" >&2
  exit 2
fi
branch=$(g rev-parse --abbrev-ref HEAD)
case "$branch" in HEAD | main) echo "handoff: $wt nie stoi na gałęzi roboczej (teraz: $branch)" >&2; exit 2 ;; esac
if g rev-parse -q --verify MERGE_HEAD >/dev/null; then
  echo "handoff: w $wt trwa scalenie; rozwiąż konflikty, git add, git commit --no-edit, potem ponów" >&2
  exit 2
fi
if [ -n "$(g status --porcelain --untracked-files=no)" ]; then
  echo "handoff: $wt ma niezacommitowane zmiany" >&2
  exit 2
fi
repo=$(repo_of "$wt") || exit 2

# 1. Scalenie main ze stopką.
g fetch -q origin main
merged="nie trzeba"
if ! g merge-base --is-ancestor origin/main HEAD; then
  if ! g merge -q origin/main -m "chore: scalenie main do $branch" -m "$stopka" >/dev/null 2>&1; then
    conflicts=$(g diff --name-only --diff-filter=U)
    if [ -z "$conflicts" ]; then
      echo "handoff: scalenie origin/main nie powiodło się bez konfliktu w plikach; sprawdź git status w $wt" >&2
      exit 3
    fi
    # Wiadomość bez listy „# Conflicts”, którą `git commit --no-edit` zostawiłby w treści.
    mm=$(cd "$wt" && realpath -m "$(git rev-parse --git-path MERGE_MSG)")
    printf 'chore: scalenie main do %s\n\n%s\n' "$branch" "$stopka" >"$mm"
    # Generated files only (user 19.12): the map under packages/app/public/map/ and the register index.
    other=$(printf '%s\n' "$conflicts" | grep -vE '^(packages/app/public/map/|docs/rejestry-indeks\.md$)' || true)
    if [ -n "$other" ]; then
      echo "handoff: konflikt przy scaleniu origin/main do $branch, scalenie zostaje otwarte w $wt:" >&2
      printf '%s\n' "$conflicts" | sed 's/^/  /' >&2
      echo "  rozwiąż, git add, git commit --no-edit (wiadomość ze stopką jest w MERGE_MSG), potem ponów handoff" >&2
      exit 3
    fi
    # Main's version of each, then the index regenerated from the merged registers.
    while IFS= read -r f; do g checkout -q --theirs -- "$f"; g add -- "$f"; done <<<"$conflicts"
    what=()
    if grep -qx docs/rejestry-indeks.md <<<"$conflicts"; then
      if ! (cd "$wt" && python3 -I tools/rejestry/rej.py index >/dev/null); then
        echo "handoff: rej.py index padł przy konflikcie indeksu; scalenie zostaje otwarte w $wt" >&2
        exit 4
      fi
      g add -- docs/rejestry-indeks.md
      what+=("indeksu przeliczony")
    fi
    g commit -q --no-edit --cleanup=strip
    # Map files from main beside the branch's own changes: the map is recomputed and committed apart.
    if grep -q '^packages/app/public/map/' <<<"$conflicts"; then
      heavy=${SEKI_HEAVY:-/home/user/bin/seki-heavy}
      [ -x "$heavy" ] || heavy="bash tools/heavy.sh"
      przelicz=${ORKIESTRACJA_PRZELICZ:-$heavy pnpm map:przelicz}
      echo "handoff: konflikt w mapie, wersja main; przeliczam: $przelicz" >&2
      if ! (cd "$wt" && $przelicz >&2); then
        echo "handoff: map:przelicz padł w $wt (scalenie main zrobione, mapa nieprzeliczona)" >&2
        exit 7
      fi
      g add -u
      g add -A -- packages/app/public/map
      if ! g diff --cached --quiet; then
        g commit -q -m "chore(map): przeliczenie mapy po scaleniu main" -m "$stopka"
        what+=("mapy z main, przeliczona")
      else
        what+=("mapy z main, przeliczenie bez zmian")
      fi
    fi
    merged="tak (konflikt $(printf '%s, ' "${what[@]}" | sed 's/, $//'))"
  else
    merged="tak"
  fi
fi

# 2. Indeks rejestrów.
index="bez zmian"
if ! (cd "$wt" && python3 -I tools/rejestry/rej.py index >/dev/null); then
  echo "handoff: rej.py index padł w $wt" >&2
  exit 4
fi
if [ -n "$(g status --porcelain -- docs/rejestry-indeks.md)" ]; then
  g add -- docs/rejestry-indeks.md
  g commit -q -m "docs: indeks rejestrów po scaleniu main" -m "$stopka"
  index="commit"
fi
sha=$(g rev-parse HEAD)

# 6. Changelog (lekcja G-1092): sprawdzane przed pushem, żeby ostrzeżenie padło przed CI.
changelog=""
if [ "$NO_CHANGELOG" = 1 ]; then
  changelog="; changelog: pominięty"
else
  baza=$(g merge-base origin/main HEAD)
  src=$(g diff --name-only "$baza" HEAD -- ':(glob)packages/*/src/**' | grep -vE '\.(test|spec)\.[cm]?[jt]sx?$' || true)
  wpis=$(g diff --name-only --diff-filter=A "$baza" HEAD -- changelog.d | grep -v '/README\.md$' || true)
  if [ -n "$src" ] && [ -z "$wpis" ]; then
    echo "handoff: UWAGA: zmiana w packages/*/src ($(printf '%s\n' "$src" | wc -l) plik(ów)) bez wpisu w changelog.d/;" \
      "widoczna dla gracza: pnpm changelog:nowy <opis> \"<linia>\", niewidoczna: --no-changelog" >&2
    changelog="; changelog: BRAK"
  fi
fi

# 3. Push z ponowieniem przy błędzie sieci.
pushed=0
[ "$DRY_RUN" = 0 ] || { zdalnie git -C "$wt" push -q -u origin "HEAD:$branch"; pushed=1; }
for n in 0 1 2 3 4; do
  [ "$pushed" = 0 ] || break
  [ "$n" -eq 0 ] || { echo "handoff: push nieudany, ponowienie $n z 4" >&2; przerwa "$n"; }
  if out=$(git -C "$wt" push -q -u origin "HEAD:$branch" 2>&1); then
    pushed=1
    break
  fi
  printf '%s\n' "$out" >&2
  if grep -qiE 'rejected|non-fast-forward|protected branch|permission' <<<"$out"; then
    echo "handoff: push odrzucony (nie błąd sieci), bez ponowień" >&2
    exit 5
  fi
done
[ "$pushed" = 1 ] || { echo "handoff: push nieudany po 4 ponowieniach" >&2; exit 5; }

# 4. PR: istniejący otwarty albo nowy.
owner=${repo%%/*}
pr=$(gh api "repos/$repo/pulls?head=$owner:$branch&state=open" --jq '.[0].number // empty') || {
  echo "handoff: gh api nie odczytał PR-ów gałęzi $branch" >&2
  exit 6
}
how="istniejący" opis=""
if [ -n "$pr" ]; then
  # The description file is written for this handoff: an open PR gets it too, unless --keep-body.
  if [ "$KEEP_BODY" = 1 ]; then
    opis="; opis: zachowany (--keep-body)"
  elif zdalnie gh api -X PATCH "repos/$repo/pulls/$pr" -F "body=@$body" --jq .number >/dev/null; then
    opis="; opis: zaktualizowany"
    [ "$DRY_RUN" = 0 ] || opis="; opis: do aktualizacji (dry-run)"
  else
    echo "handoff: push zrobiony, ale gh api nie zaktualizował opisu PR-a #$pr" >&2
    exit 6
  fi
else
  how="nowy"
  if [ "$DRY_RUN" = 1 ]; then
    zdalnie gh api "repos/$repo/pulls" -f "title=$title" -f "head=$branch" -f base=main -F "body=@$body" --jq .number
    pr="(dry-run)"
  else
    pr=$(gh api "repos/$repo/pulls" -f "title=$title" -f "head=$branch" -f base=main -F "body=@$body" --jq .number) || {
      echo "handoff: gh api nie założył PR-a dla $branch" >&2
      exit 6
    }
  fi
fi

# 5. Push after PRZYJĘTE: the hold of this PR goes.
held=""
if [[ "$pr" =~ ^[0-9]+$ ]] && h=$(wstrzymanie "$pr"); then
  zdalnie wstrzymanie_zdejmij "$pr"
  held="; wstrzymanie zdjęte (${h%%|*})"
  [ "$DRY_RUN" = 0 ] || held="; wstrzymanie do zdjęcia (dry-run: ${h%%|*})"
fi
echo "handoff: PR #$pr sha $sha gałąź $branch (PR $how; scalenie main: $merged; indeks: $index$opis$held$changelog)"
