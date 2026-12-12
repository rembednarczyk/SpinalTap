"""Hook `SubagentStop` (ADR-0122 P6): sonda kontekstu dla agenta, który właśnie skończył.

  python3 -I tools/kontekst/hook.py < wejście hooka (JSON)

Harness podaje na stdin JSON z `agent_id`, `agent_type` i `agent_transcript_path` (plik
`subagents/agent-<id>.jsonl`), a także `transcript_path` sesji. Bez `agent_transcript_path` hook składa ścieżkę
z `transcript_path` i `agent_id`. Dopisuje jedną linię (agent, typ, czytane na starcie, budżet roli, tury,
tokeny, linia „Kontekst: …”, opis) do `~/.claude/kontekst-dziennik.md` (poza repo; `KONTEKST_DZIENNIK` zmienia
plik). Nic nie pisze na stdout i zawsze kończy kodem 0: błąd sondy trafia do dziennika jako linia z „błąd sondy”
i nigdy nie zatrzymuje agenta.
"""
import datetime
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # `python3 -I` nie dodaje katalogu skryptu

DIARY = os.path.join(os.path.expanduser('~'), '.claude', 'kontekst-dziennik.md')
DESC = 60  # znaków opisu zadania w linii


def transcript(inp):
    """Ścieżka transkryptu agenta z wejścia hooka."""
    path = inp.get('agent_transcript_path')
    if path:
        return path
    aid, session = inp.get('agent_id'), inp.get('transcript_path')
    if not aid or not session:
        raise ValueError('wejście bez agent_transcript_path i bez agent_id z transcript_path')
    aid = aid if aid.startswith('agent-') else 'agent-' + aid
    base = session[:-6] if session.endswith('.jsonl') else session
    return os.path.join(base, 'subagents', aid + '.jsonl')


def line(inp):
    from kontekst import REPO, analyze, budgets, k, kontekst_line, mln
    from transkrypt import read_agent

    path = transcript(inp)
    if not os.path.exists(path):
        raise FileNotFoundError('brak transkryptu %s' % path)
    agent = read_agent(path)
    if agent.type == '?' and inp.get('agent_type'):
        agent.type = inp['agent_type']
    rep = analyze(agent, budgets(os.path.join(REPO, '.claude', 'agents')))
    if not rep['tury']:
        raise ValueError('transkrypt bez tur z usage (zmiana formatu?)')
    s, b = rep['start'], rep['budzet']
    start = 'czytane na starcie %s' % k(s['czytane']) if s else 'brak pierwszej pracy'
    budget = ' / budżet %s' % k(b) if b is not None else ' / budżet: brak'
    desc = ' '.join((rep['opis'] or '').split())
    desc = desc if len(desc) <= DESC else desc[:DESC - 1] + '…'
    return '%s (%s): %s%s; tury %d, %s; %s | %s' % (
        rep['id'], rep['typ'], start, budget, rep['tury'], mln(rep['tokeny']), kontekst_line(rep['flagi']), desc)


def main():
    stamp = datetime.datetime.now().strftime('%Y-%m-%d %H:%M')
    inp = {}
    try:
        inp = json.loads(sys.stdin.read() or '{}')
        text = line(inp)
    except Exception as e:  # noqa: BLE001 — sonda nie może zatrzymać agenta
        who = (inp.get('agent_id') if isinstance(inp, dict) else None) or '?'
        text = 'agent %s: błąd sondy: %s: %s' % (who, type(e).__name__, e)
    try:
        diary = os.environ.get('KONTEKST_DZIENNIK') or DIARY
        os.makedirs(os.path.dirname(os.path.abspath(diary)), exist_ok=True)
        with open(diary, 'a', encoding='utf-8') as f:
            f.write('- %s %s\n' % (stamp, text.replace('\n', ' ')))
    except Exception:  # noqa: BLE001
        pass
    return 0


if __name__ == '__main__':
    sys.exit(main())
