"""Odczyt transkryptu agenta (`agent-<id>.jsonl` i `agent-<id>.meta.json`) harnessu Claude Code.

Format nie jest publicznym kontraktem. Sonda korzysta tylko z tych pól:
- `type: assistant`, `message.id`, `message.usage` (input_tokens, cache_creation_input_tokens,
  cache_read_input_tokens, output_tokens), bloki `message.content[]` typu `tool_use` (id, name, input);
- `type: user`, bloki `message.content[]` typu `tool_result` (tool_use_id, content: tekst albo lista
  bloków `text` i `image`);
- `type: system`, `subtype: compact_boundary` (kompakcja kontekstu);
- w `.meta.json`: `agentType`, `description`, `finished`.
Jedna tura to jedna odpowiedź modelu (unikalne `message.id`); harness zapisuje ją jako kilka linii.
"""
import glob
import json
import os

from klasy import full_reads, label_of, source_of


class Call:
    """Wywołanie narzędzia: tura, nazwa, rodzaj, grupa, etykieta, znaki i obrazy wyniku, pełne odczyty."""
    __slots__ = ('turn', 'name', 'kind', 'group', 'label', 'chars', 'images', 'full')

    def __init__(self, turn, name, kind, group, label, full):
        self.turn, self.name, self.kind, self.group, self.label = turn, name, kind, group, label
        self.chars, self.images, self.full = 0, 0, full


class Agent:
    """Tury (`[czas, input, cache_creation, cache_read, output]`), wywołania i kompakcje jednego agenta."""

    def __init__(self, aid, meta):
        self.id = aid
        self.meta = meta
        self.type = meta.get('agentType', '?')
        self.desc = meta.get('description', '')
        self.turns = []
        self.calls = []
        self.bounds = []


def result_len(c):
    """Liczba znaków tekstu i liczba obrazów w wyniku narzędzia."""
    if isinstance(c, list):
        chars = imgs = 0
        for x in c:
            if not isinstance(x, dict):
                continue
            if x.get('type') == 'image':
                imgs += 1
            else:
                chars += len(x.get('text', '') or '')
        return chars, imgs
    return len(str(c or '')), 0


def _assistant(agent, e, seen, index):
    m = e.get('message') or {}
    mid = m.get('id')
    u = m.get('usage')
    if mid not in seen and u:
        seen[mid] = len(agent.turns)
        agent.turns.append([e.get('timestamp'), u.get('input_tokens', 0) or 0,
                            u.get('cache_creation_input_tokens', 0) or 0,
                            u.get('cache_read_input_tokens', 0) or 0, u.get('output_tokens', 0) or 0])
    ti = seen.get(mid, len(agent.turns) - 1)
    for b in m['content']:
        if isinstance(b, dict) and b.get('type') == 'tool_use':
            inp = b.get('input') or {}
            if not isinstance(inp, dict):
                inp = {}
            kind, group = source_of(b.get('name', ''), inp)
            index[b.get('id')] = len(agent.calls)
            agent.calls.append(Call(max(ti, 0), b.get('name', ''), kind, group,
                                    label_of(b.get('name', ''), inp, kind), full_reads(b.get('name', ''), inp)))


def _results(agent, m, index):
    for b in m['content']:
        if isinstance(b, dict) and b.get('type') == 'tool_result' and b.get('tool_use_id') in index:
            call = agent.calls[index[b['tool_use_id']]]
            call.chars, call.images = result_len(b.get('content'))


def read_agent(path):
    """Agent z pliku `.jsonl`; meta z pliku obok (brak meta daje typ `?`)."""
    base = os.path.basename(path)
    aid = base[6:-6] if base.startswith('agent-') else base[:-6]
    meta = {}
    try:
        with open(path[:-6] + '.meta.json', encoding='utf-8') as f:
            meta = json.load(f)
    except (OSError, ValueError):
        pass
    agent = Agent(aid, meta)
    seen, index = {}, {}
    with open(path, encoding='utf-8', errors='ignore') as f:
        for line in f:
            try:
                e = json.loads(line)
            except ValueError:
                continue
            if not isinstance(e, dict):
                continue
            t = e.get('type')
            m = e.get('message') or {}
            if t == 'system' and e.get('subtype') == 'compact_boundary':
                agent.bounds.append(len(agent.turns))
            elif t == 'assistant' and isinstance(m.get('content'), list):
                _assistant(agent, e, seen, index)
            elif t == 'user' and isinstance(m.get('content'), list):
                _results(agent, m, index)
    agent.bounds.sort()
    return agent


def default_dir():
    """Katalog transkryptów: `KONTEKST_KATALOG` albo najnowszy `~/.claude/projects/*/*/subagents`."""
    env = os.environ.get('KONTEKST_KATALOG')
    if env:
        return env
    dirs = glob.glob(os.path.expanduser('~/.claude/projects/*/*/subagents'))
    return max(dirs, key=os.path.getmtime) if dirs else ''


def resolve(arg, directory):
    """Ścieżka `.jsonl` z identyfikatora agenta (z prefiksem `agent-` albo bez) lub z gotowej ścieżki."""
    if arg.endswith('.jsonl') or os.sep in arg:
        return arg
    name = arg if arg.startswith('agent-') else 'agent-' + arg
    return os.path.join(directory, name + '.jsonl')


def finished(directory, n):
    """N ostatnich zakończonych agentów (`finished` w meta), od najstarszego, po czasie zapisu transkryptu."""
    out = []
    for meta_path in glob.glob(os.path.join(directory, 'agent-*.meta.json')):
        try:
            with open(meta_path, encoding='utf-8') as f:
                meta = json.load(f)
        except (OSError, ValueError):
            continue
        jsonl = meta_path[:-len('.meta.json')] + '.jsonl'
        if meta.get('finished') is True and os.path.exists(jsonl):
            out.append((os.path.getmtime(jsonl), jsonl))
    out.sort()
    return [p for _, p in out[-n:]] if n > 0 else []
