"""Fit loop of a character card to the reference views (ADR-0132 step 5, E2): coordinate descent on the parts.

    python3 -I tools/blender/characters/fit.py --card chars/<id>/character.json --ref REF --out DIR
        [--ref-scale S] [--style S] [--res 512] [--step 0.5] [--passes 1] [--max-evals 80]

The agent's loop reads `report.json` (`hints`, `parts`, `groups`) and corrects the card by hand; this script does the
same blindly. One pass goes over the measured parts in the order of `parts.json` (a pair once, both sides), skips a
part whose region has fewer than `--min-px` wrong pixels in the last report, tries the part's `grow_mm` one `--step`
up and, if that is not better, one step down, and keeps a change only when the score (sum of IoU of the views front,
left and top: the others are their mirrors) rises. Fixed step and order, deterministic runs of `views.py`: the same
inputs give the same card. Out: DIR/character.json (the card with the corrections), DIR/fit.json (every try and its
score), DIR/last/ (the last report).
"""
import argparse
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import body  # noqa: E402

SCORED = ('front', 'left', 'top')


def run(card, args, out):
    path = os.path.join(out, 'try.json')
    with open(path, 'w', encoding='utf-8') as fh:
        json.dump(card, fh, ensure_ascii=False)
    cmd = [sys.executable, '-I', os.path.join(HERE, 'views.py'), '--ref', args.ref, '--ref-scale', str(args.ref_scale),
           '--model', path, '--out', os.path.join(out, 'last'), '--res', str(args.res), '--no-blend']
    if args.style:
        cmd += ['--style', args.style]
    done = subprocess.run(cmd, capture_output=True, text=True)
    if done.returncode == 2:
        sys.exit('błąd przebiegu views.py:\n' + done.stderr[-2000:])
    with open(os.path.join(out, 'last', 'report.json'), encoding='utf-8') as fh:
        rep = json.load(fh)
    return round(sum(rep['views'][v]['iou_pct'] for v in SCORED), 2), rep


def wrong_px(rep, part):
    total = 0
    for v in SCORED:
        for name, s in rep['parts'][v].items():
            if name == part or name.startswith(part + '_') and name[len(part) + 1:] in ('L', 'R'):
                total += s['missing_px'] + s['extra_px']
    return total


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    p.add_argument('--card', required=True)
    p.add_argument('--ref', required=True)
    p.add_argument('--out', required=True)
    p.add_argument('--ref-scale', type=float, default=1.0)
    p.add_argument('--style', default=None)
    p.add_argument('--res', type=int, default=512)
    p.add_argument('--step', type=float, default=0.5, help='millimetres of grow_mm a try')
    p.add_argument('--passes', type=int, default=1)
    p.add_argument('--max-evals', type=int, default=80)
    p.add_argument('--min-px', type=int, default=40)
    a = p.parse_args(argv)
    a.ref = os.path.abspath(a.ref)
    out = os.path.abspath(a.out)
    os.makedirs(out, exist_ok=True)
    with open(a.card, encoding='utf-8') as fh:
        card = json.load(fh)
    card.setdefault('parts', {})
    best, rep = run(card, a, out)
    log = [{'part': None, 'grow_mm': None, 'score': best, 'kept': True}]
    order = [s['id'] for s in body.load_parts() if s['kind'] == 'loft']
    evals = 1
    for _ in range(a.passes):
        for part in order:
            if evals >= a.max_evals:
                break
            if wrong_px(rep, part) < a.min_px:
                continue
            now = card['parts'].get(part, {}).get('grow_mm', 0.0)
            for g in (now + a.step, now - a.step):
                trial = json.loads(json.dumps(card))
                trial['parts'].setdefault(part, {})['grow_mm'] = round(g, 3)
                score, r = run(trial, a, out)
                evals += 1
                kept = score > best
                log.append({'part': part, 'grow_mm': round(g, 3), 'score': score, 'kept': kept})
                if kept:
                    card, best, rep = trial, score, r
                    break
    with open(os.path.join(out, 'character.json'), 'w', encoding='utf-8') as fh:
        json.dump(card, fh, indent=1, ensure_ascii=False)
        fh.write('\n')
    with open(os.path.join(out, 'fit.json'), 'w', encoding='utf-8') as fh:
        json.dump({'scored_views': list(SCORED), 'evals': evals, 'start': log[0]['score'], 'end': best, 'tries': log},
                  fh, indent=1, ensure_ascii=False)
        fh.write('\n')
    print('FIT', log[0]['score'], '->', best, f'{evals} przebiegów')
    return 0


if __name__ == '__main__':
    sys.exit(main())
