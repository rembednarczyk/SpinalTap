"""Klasy wywołań narzędzi: rodzaj (czytanie, edycja, bramki, czekanie…), grupa źródła i etykieta.

Reguły pochodzą z pomiaru do ADR-0121 („Skąd kontekst agentów”, „Faza startu”), żeby liczby sondy
dało się porównać z tabelami ADR-u.
"""
import re

PATH_RE = re.compile(
    r"((?:/[\w.\-]+)*/(?:docs|packages|tools|e2e|\.claude|scratchpad|tasks)/[\w./\-]*"
    r"|(?<![\w/])(?:docs|packages|tools|e2e|\.claude)/[\w./\-]*|CLAUDE\.md|/root/\.claude/[\w./\-]+)")
READERS = r"^(cat|sed|head|tail|grep|rg|awk|ls|find|wc|nl|diff|jq|git show|python3)"
NAMED = ('docs/glitches.md', 'docs/glitches-archiwum.md', 'docs/backlog.md', 'docs/backlog-archiwum.md',
         'docs/decyzje.md', 'docs/topografia.md', 'docs/agenci-zasady.md', 'CLAUDE.md')
PROBE_TOOLS = r'pnpm (reach:equal|ring:edge|car:probe|tiles:measure|orto:diff|shots:compare|topo:review|bench:ab)'
GATES = (r'pnpm (gates|typecheck|lint|depcheck|build|test|hashes|scan|e2e|tables|osm:|map:bake)'
         r'|vitest|playwright|code-health|\btsc\b|eslint')
STARTERS = ('edycja', 'bramki-testy', 'sondy-własne', 'sondy-narzędzia')


def strip_cmd(c):
    """Polecenie bez `cd …&&`, zamka, `timeout`, `nice` i zmiennych środowiska na początku."""
    c = c.strip()
    for _ in range(4):
        c = re.sub(r'^cd [^&;]+(&&|;)\s*', '', c)
        c = re.sub(r'^(/home/user/bin/seki-heavy|flock \S+|timeout \d+\w?|nice(?: -n ?\d+)?)\s+', '', c)
        c = re.sub(r'^([A-Z_][A-Z0-9_]*=\S*\s+)+', '', c)
    return c


def bash_kind(c):
    """Rodzaj polecenia Basha: czekanie, git, bramki-testy, sondy, logi, czytanie, edycja albo inne."""
    s = strip_cmd(c)
    w = s.split()
    head = w[0] if w else ''
    if re.match(r'^(sleep|until|while)\b', s) or re.search(r'\bsleep \d+\s*(;|&&)\s*(tail|cat|grep)', s):
        return 'czekanie'
    if head in ('gh', 'git'):
        return head
    if 'rej.py' in s:
        return 'rejestry'
    if re.search(PROBE_TOOLS, s):
        return 'sondy-narzędzia'
    if re.search(GATES, s):
        return 'bramki-testy'
    if re.search(r'(tsx|node)\s+\S*(probe|sonda|scratchpad)', s) or 'probe' in s[:80]:
        return 'sondy-własne'
    if re.search(r'\b(tail|cat|grep|head)\b[^|]*\.(log|txt|out)\b', s) and not re.search(r'\.(ts|md)\b', s.split('|')[0]):
        return 'logi'
    if re.match(r"^(cat|sed|head|tail|grep|rg|awk|ls|find|wc|nl|less|diff|python3 -I -c|jq)\b", s):
        if re.match(r'^cat\s*>|^cat <<', s) or re.match(r'^sed -i', s):
            return 'edycja'
        return 'czytanie'
    if re.search(r"cat >|<<'?EOF|sed -i|perl -pi|python3 - ", s):
        return 'edycja'
    return 'inne'


def repo_path(p):
    """Ścieżka bez prefiksu repozytorium i worktree; scratchpad jako `scratchpad/<nazwa>`."""
    if not p:
        return ''
    p = p.replace('/home/user/SpinalTap/', '/')
    p = re.sub(r'^.*/\.claude/worktrees/[^/]+/', '/', p)
    m = re.search(r'/scratchpad/(.+)$', p)
    if m:
        return 'scratchpad/' + m.group(1)
    m = re.match(r'^/tmp/claude-[^/]+/[^/]+/(.+)$', p)
    if m:
        return m.group(1)
    if p.startswith('/root/.claude/') or p.startswith('/tmp/'):
        return p
    return p.lstrip('/')


def group_path(p):
    """Grupa źródła jak w tabeli ADR-u (kod pakietu, scratchpad, rejestr, ADR…)."""
    if not p:
        return '?'
    p = p.replace('/home/user/SpinalTap/', '/')
    p = re.sub(r'^.*/\.claude/worktrees/[^/]+/', '/', p)
    if 'scratchpad' in p or p.startswith('/tmp/'):
        return 'scratchpad'
    if p.startswith('/root/.claude/'):
        if 'stan-orkiestratora' in p:
            return 'stan-orkiestratora'
        return 'tool-results' if 'tool-results' in p else 'root/.claude'
    p = p.lstrip('/')
    for k in NAMED:
        if p.startswith(k):
            return k
    for pre, name in (('.claude/agents/', '.claude/agents/*'), ('docs/adr/0115', 'docs/adr/0115'),
                      ('docs/adr/', 'docs/adr/inne'), ('docs/tory/', 'docs/tory'), ('docs/', 'docs/inne')):
        if p.startswith(pre):
            return name
    m = re.match(r'packages/([\w\-]+)/(src|test)(/|$)', p)
    if m:
        return 'packages/*generated*' if '.generated.' in p else 'packages/%s/%s' % (m.group(1), m.group(2))
    for pre in ('packages', 'tools', 'e2e'):
        if p.startswith(pre + '/'):
            return pre if pre != 'packages' else 'packages/inne'
    return 'inne:' + p.split('/')[0][:20]


def bash_path(cmd):
    """Pierwsza ścieżka, którą polecenie czyta (z uwzględnieniem `cd <katalog> &&`)."""
    c = cmd.strip()
    base = ''
    m = re.match(r'^cd\s+(\S+)', c)
    if m:
        base = m.group(1).rstrip('/') + '/'
    if re.search(r'^\s*[A-Z]=\S*scratchpad', c) or re.search(r'\$S/|\$G/', c):
        if 'scratchpad' in c.split('&&')[0] or 'scratchpad' in c.split(';')[0]:
            return '/tmp/scratchpad'
    rest = strip_cmd(c)
    if not re.match(READERS, rest):
        m = PATH_RE.search(rest)
        return m.group(1) if m else base
    for tok in re.findall(r"[\w./\-$]+", rest):
        if '/' in tok or re.search(r'\.(ts|md|json|txt|log|tsx|mjs|py)$', tok):
            if tok.startswith('$S') or tok.startswith('$G'):
                return '/tmp/scratchpad'
            return tok if tok.startswith('/') else base + tok
    return base


def source_of(name, inp):
    """(rodzaj, grupa) wywołania narzędzia."""
    if name == 'Read':
        return 'czytanie', group_path(inp.get('file_path', ''))
    if name in ('Grep', 'Glob'):
        return 'czytanie', group_path(inp.get('path', '') or '')
    if name in ('Edit', 'Write'):
        fp = inp.get('file_path', '')
        return ('edycja-scratch' if 'scratchpad' in fp or fp.startswith('/tmp') else 'edycja'), group_path(fp)
    if name == 'Bash':
        cmd = inp.get('command', '')
        return bash_kind(cmd), group_path(bash_path(cmd))
    return 'narzędzie:' + name, '-'


def label_of(name, inp, kind):
    """Krótka etykieta do listy źródeł: plik dla odczytów, polecenie dla reszty Basha."""
    if name in ('Read', 'Edit', 'Write'):
        return '%s %s' % (name, repo_path(inp.get('file_path', '')))
    if name in ('Grep', 'Glob'):
        where = repo_path(inp.get('path', '') or '') or '.'
        return '%s %s w %s' % (name, (inp.get('pattern', '') or '')[:40], where)
    if name == 'Bash':
        cmd = inp.get('command', '')
        s = ' '.join(strip_cmd(cmd).split())
        if kind in ('czytanie', 'logi'):
            path = repo_path(bash_path(cmd))
            if path:
                return '%s %s' % (s.split(' ')[0], path)
        return s[:70].rstrip()
    return name


def full_reads(name, inp):
    """Pliki przeczytane w całości: Read bez `offset`, `limit` i `pages` albo `cat <plik>` bez potoku."""
    if name == 'Read':
        if any(inp.get(k) not in (None, '') for k in ('offset', 'limit', 'pages')):
            return []
        return [repo_path(inp.get('file_path', ''))]
    if name != 'Bash':
        return []
    cmd = inp.get('command', '')
    m = re.match(r'^cd\s+(\S+)\s*(&&|;)', cmd.strip())
    base = m.group(1).rstrip('/') + '/' if m else ''
    out = []
    for seg in re.split(r'&&|;|\n', strip_cmd(cmd)):
        mm = re.match(r'^\s*cat\s+([^\s|<>&;]+)\s*$', seg)
        if mm:
            p = mm.group(1)
            out.append(repo_path(p if p.startswith('/') else base + p))
    return out


def starts_work(kind, group):
    """Czy wywołanie kończy fazę startu: edycja pliku w repo, test albo bramka, sonda."""
    if kind == 'edycja':
        return group != 'scratchpad'
    return kind in STARTERS
