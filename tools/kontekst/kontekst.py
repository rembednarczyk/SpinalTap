"""Sonda kontekstu agenta (ADR-0121 (e)): czyta transkrypt agenta tej sesji i drukuje zwięzły raport.

  python3 -I tools/kontekst/kontekst.py <agentId albo ścieżka .jsonl> [--katalog <dir>] [--json]
  python3 -I tools/kontekst/kontekst.py --ostatnie N [--katalog <dir>] [--json]

Definicje i progi: tools/kontekst/README.md.
"""
import argparse
import json
import os
import re
import statistics as st
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # `python3 -I` nie dodaje katalogu skryptu

from klasy import starts_work  # noqa: E402
from transkrypt import default_dir, finished, read_agent, resolve  # noqa: E402

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CHARS_PER_TOKEN = 2.0      # wyniki poleceń, kalibracja z usage (ADR-0121, „Granice pomiaru”: ±20%)
IMAGE_TOKENS = 1500        # obraz w wyniku narzędzia
WEIGHTS = (1.0, 1.25, 0.1, 5.0)  # input, cache_creation, cache_read, output
BIG_RESULT = 10000         # próg wyniku narzędzia w tokenach
MAX_WAIT_TURNS = 5         # próg tur czekania
MAX_FULL_READS = 2         # próg pełnych odczytów tego samego pliku
FULL_READ_MIN = 500        # pełny odczyt liczy się od tylu tokenów wyniku (bez plików stanu typu `.exit`)
TOP = 5


def total(t):
    return t[1] + t[2] + t[3] + t[4]


def weighted(t):
    return sum(w * x for w, x in zip(WEIGHTS, t[1:5]))


def ctx(t):
    return t[1] + t[2] + t[3]


def budgets(agents_dir):
    """Budżety startu ról z sekcji „Wejścia” definicji agentów (`Budżet startu:** N tys.`)."""
    out = {}
    if not os.path.isdir(agents_dir):
        return out
    for name in os.listdir(agents_dir):
        if not name.endswith('.md'):
            continue
        with open(os.path.join(agents_dir, name), encoding='utf-8') as f:
            m = re.search(r'Budżet startu:\*\*\s*(\d+)\s*tys', f.read())
        if m:
            out[name[:-3]] = int(m.group(1)) * 1000
    return out


def tokens_of(call):
    return call.chars / CHARS_PER_TOKEN + IMAGE_TOKENS * call.images


def later_turns(agent, i):
    """Ile kolejnych tur niesie wynik z tury i: do końca albo do pierwszej kompakcji po niej."""
    nxt = [b for b in agent.bounds if b > i]
    end = nxt[0] if nxt else len(agent.turns)
    return max(0, end - 1 - i), end


def start_phase(agent):
    """Pierwsza praca (edycja w repo, test albo bramka, sonda) i kontekst dołożony do niej."""
    T = agent.turns
    for c in agent.calls:
        if starts_work(c.kind, c.group) and c.turn < len(T):
            i = c.turn
            _, end = later_turns(agent, i)
            carry = ctx(T[i]) * (end - i) / max(1, sum(total(t) for t in T))
            return {'tura': i, 'czytane': ctx(T[i]) - ctx(T[0]), 'praca': c.label, 'niesienie': carry}
    return None


def sources(agent, all_tokens):
    """Źródła kosztu skumulowanego: tokeny wyniku razy liczba późniejszych tur, zsumowane po etykiecie."""
    agg = {}
    for c in agent.calls:
        tk = tokens_of(c)
        later, _ = later_turns(agent, c.turn)
        s = agg.setdefault(c.label, {'zrodlo': c.label, 'n': 0, 'jednorazowo': 0.0, 'skumulowane': 0.0})
        s['n'] += 1
        s['jednorazowo'] += tk
        s['skumulowane'] += tk * later
    rows = sorted(agg.values(), key=lambda r: -r['skumulowane'])[:TOP]
    for r in rows:
        r['udzial'] = r['skumulowane'] / max(1, all_tokens)
    return rows


def full_read_counts(agent):
    counts = {}
    for c in agent.calls:
        if tokens_of(c) < FULL_READ_MIN:
            continue
        for p in c.full:
            counts[p] = counts.get(p, 0) + 1
    return counts


def flags(rep):
    """Cztery progi ADR-0121 (e). Pusta lista to „Kontekst: w normie”."""
    out = []
    s, b = rep['start'], rep['budzet']
    if s is not None and b is not None and s['czytane'] > b:
        out.append('start ponad budżet (%s > %s)' % (k(s['czytane']), k(b)))
    if rep['duze_wyniki']:
        big = rep['duze_wyniki'][0]
        out.append('wynik ponad 10 tys. (%d, największy %s: %s)' % (
            len(rep['duze_wyniki']), k(big['tokeny']), big['zrodlo']))
    if rep['tury_czekania'] > MAX_WAIT_TURNS:
        out.append('czekanie ponad 5 tur (%d)' % rep['tury_czekania'])
    many = {p: n for p, n in rep['pelne_odczyty'].items() if n > MAX_FULL_READS}
    if many:
        p = max(many, key=many.get)
        out.append('pełny odczyt ponad 2 razy (%s: %d)' % (p, many[p]))
    return out


def analyze(agent, budget_map):
    T = agent.turns
    all_tokens = sum(total(t) for t in T)
    big = [{'zrodlo': c.label, 'tokeny': tokens_of(c), 'tura': c.turn}
           for c in agent.calls if tokens_of(c) > BIG_RESULT]
    big.sort(key=lambda r: -r['tokeny'])
    rep = {
        'id': agent.id, 'typ': agent.type, 'opis': agent.desc, 'tury': len(T),
        'tokeny': all_tokens, 'po_wagach': sum(weighted(t) for t in T),
        'kontekst_pierwszej_tury': ctx(T[0]) if T else 0, 'kompakcje': len(agent.bounds),
        'start': start_phase(agent) if T else None, 'budzet': budget_map.get(agent.type),
        'zrodla': sources(agent, all_tokens),
        'tury_czekania': len({c.turn for c in agent.calls if c.kind == 'czekanie'}),
        'duze_wyniki': big, 'pelne_odczyty': full_read_counts(agent),
    }
    rep['flagi'] = flags(rep)
    return rep


def k(x):
    """Tokeny w tysiącach, z przecinkiem dziesiętnym."""
    return ('%.1f tys.' % (x / 1000)).replace('.', ',', 1)


def mln(x):
    return ('%.2f mln' % (x / 1e6)).replace('.', ',', 1)


def pct(x):
    return ('%.1f%%' % (100 * x)).replace('.', ',')


def kontekst_line(fl):
    return 'Kontekst: ' + ('; '.join(fl) if fl else 'w normie')


def print_one(rep):
    print('agent %s (%s): %s' % (rep['id'], rep['typ'], rep['opis']))
    print('tury: %d, tokeny: %s przetworzone, %s po wagach, kompakcje: %d' % (
        rep['tury'], mln(rep['tokeny']), mln(rep['po_wagach']), rep['kompakcje']))
    s, b = rep['start'], rep['budzet']
    budget = ', budżet roli %s' % k(b) if b is not None else ', budżet roli: brak w definicji'
    if s is None:
        print('czytane na starcie: brak pierwszej pracy (kontekst pierwszej tury %s)%s' % (
            k(rep['kontekst_pierwszej_tury']), budget))
    else:
        print('czytane na starcie: %s (do tury %d, kontekst pierwszej tury %s, pierwsza praca: %s)%s; niesienie %s' % (
            k(s['czytane']), s['tura'], k(rep['kontekst_pierwszej_tury']), s['praca'], budget, pct(s['niesienie'])))
    print('największe źródła kosztu skumulowanego (tokeny wyniku x późniejsze tury):')
    for i, r in enumerate(rep['zrodla'], 1):
        print('  %d. %s  n=%d  jednorazowo %s  skumulowane %s (%s tokenów agenta)' % (
            i, r['zrodlo'], r['n'], k(r['jednorazowo']), k(r['skumulowane']), pct(r['udzial'])))
    print('tury czekania: %d' % rep['tury_czekania'])
    big = rep['duze_wyniki']
    print('wyniki ponad 10 tys. tokenów: %s' % (
        ', '.join('%s (%s, tura %d)' % (r['zrodlo'], k(r['tokeny']), r['tura']) for r in big[:5]) or 'brak'))
    rep_reads = sorted(((n, p) for p, n in rep['pelne_odczyty'].items() if n > 1), reverse=True)[:5]
    print('pełne odczyty tego samego pliku: %s' % (', '.join('%s x%d' % (p, n) for n, p in rep_reads) or 'brak powtórek'))
    print(kontekst_line(rep['flagi']))


def p90(v):
    v = sorted(v)
    return v[min(len(v) - 1, int(0.9 * len(v)))]


def summary(reps):
    """Mediany na typ agenta (miara E1 po ok. 20 agentach)."""
    by = {}
    for r in reps:
        by.setdefault(r['typ'], []).append(r)
    rows = []
    for typ, v in sorted(by.items(), key=lambda x: -len(x[1])):
        starts = [r['start'] for r in v if r['start'] is not None]
        cz = [s['czytane'] for s in starts]
        fl = {}
        for r in v:
            for f in r['flagi']:
                key = f.split(' (')[0]
                fl[key] = fl.get(key, 0) + 1
        rows.append({
            'typ': typ, 'n': len(v), 'tury_med': st.median(r['tury'] for r in v),
            'tokeny_med': st.median(r['tokeny'] for r in v), 'po_wagach_med': st.median(r['po_wagach'] for r in v),
            'czytane_med': st.median(cz) if cz else None, 'czytane_p90': p90(cz) if cz else None,
            'niesienie_med': st.median(s['niesienie'] for s in starts) if starts else None,
            'w_normie': sum(1 for r in v if not r['flagi']), 'flagi': fl,
        })
    return rows


def print_summary(rows, n):
    print('ostatnich zakończonych agentów: %d' % n)
    for r in rows:
        cz = '%s / p90 %s' % (k(r['czytane_med']), k(r['czytane_p90'])) if r['czytane_med'] is not None else 'brak'
        ns = pct(r['niesienie_med']) if r['niesienie_med'] is not None else 'brak'
        print('%s: n=%d, tur med %g, tokeny med %s (po wagach %s), czytane na starcie med %s, niesienie med %s' % (
            r['typ'], r['n'], r['tury_med'], mln(r['tokeny_med']), mln(r['po_wagach_med']), cz, ns))
        fl = ', '.join('%s %d' % (f, c) for f, c in sorted(r['flagi'].items()))
        print('  w normie %d z %d%s' % (r['w_normie'], r['n'], '; flagi: ' + fl if fl else ''))


HELP = """Sonda kontekstu agenta (ADR-0121 (e)): zwięzły raport z transkryptu agenta tej sesji.
Użycie: pnpm kontekst <agentId | ścieżka .jsonl> [--katalog <dir>] [--agenci <dir>] [--json]
        pnpm kontekst --ostatnie N [--katalog <dir>] [--json]
Wejście: transkrypty subagents (--katalog, KONTEKST_KATALOG albo najnowszy w ~/.claude), budżety startu
  z definicji agentów (.claude/agents); definicje i progi: tools/kontekst/README.md.
Wyjście: tury, tokeny (także po wagach), start wobec budżetu, duże wyniki i flagi; --ostatnie N mediany
  na typ agenta; --json to samo jako JSON.
Kody: 0 gotowe, 2 brak transkryptu albo zły argument, 3 transkrypt bez tur z usage."""


def main(argv=None):
    if {'-h', '--help'} & set(sys.argv[1:] if argv is None else argv):
        print(HELP)
        return 0
    ap = argparse.ArgumentParser(description='Sonda kontekstu agenta (ADR-0121 (e)).')
    ap.add_argument('agent', nargs='?', help='identyfikator agenta albo ścieżka do agent-<id>.jsonl')
    ap.add_argument('--ostatnie', type=int, help='N ostatnich zakończonych agentów, mediany na typ')
    ap.add_argument('--katalog', help='katalog subagents (domyślnie KONTEKST_KATALOG albo najnowszy w ~/.claude)')
    ap.add_argument('--agenci', default=os.path.join(REPO, '.claude', 'agents'),
                    help='katalog definicji agentów z budżetami startu')
    ap.add_argument('--json', action='store_true', help='wynik jako JSON')
    a = ap.parse_args(argv)
    directory = a.katalog or default_dir()
    bmap = budgets(a.agenci)
    if a.ostatnie:
        paths = finished(directory, a.ostatnie)
        reps = [analyze(read_agent(p), bmap) for p in paths]
        reps = [r for r in reps if r['tury']]
        rows = summary(reps)
        if a.json:
            print(json.dumps({'agenci': len(reps), 'typy': rows}, ensure_ascii=False, indent=1))
        else:
            print_summary(rows, len(reps))
        return 0
    if not a.agent:
        ap.error('podaj agenta albo --ostatnie N')
    path = resolve(a.agent, directory)
    if not os.path.exists(path):
        print('brak transkryptu: %s' % path, file=sys.stderr)
        return 2
    rep = analyze(read_agent(path), bmap)
    if not rep['tury']:
        print('transkrypt bez tur z usage (zmiana formatu?): %s' % path, file=sys.stderr)
        return 3
    if a.json:
        print(json.dumps(rep, ensure_ascii=False, indent=1))
    else:
        print_one(rep)
    return 0


if __name__ == '__main__':
    sys.exit(main())
