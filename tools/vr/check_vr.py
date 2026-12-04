#!/usr/bin/env python3
"""Rules check for one G5 SOCIAL STUDIES VR week (On Assignment / Copy Desk, The Republic Gazette). Must print 0 FAIL before Bethany sees the page.
G5 adds the no-headset rules settled 2 Dec 2026: no video or PDF on the Copy Desk, a Copy button + Text Entry steps, notes for every
build piece or scout stop, 2 checked sentences, a 3-sentence reflection, 4+ choices, and reasons on two-way sorts.
  python3 check_vr.py weeks/17/week.json [built.html]
"""
import csv, html, json, os, re, sys

KIT = os.path.dirname(os.path.abspath(__file__))
fails, warns = [], []
def F(m): fails.append(m)
def Wn(m): warns.append(m)

wp = sys.argv[1]
wdir = os.path.dirname(os.path.abspath(wp))
W = json.load(open(wp, encoding='utf-8'))
cred = json.load(open(os.path.join(wdir, 'credits.json'), encoding='utf-8'))
rows = list(csv.DictReader(open(os.path.join(KIT, 'vr-assets.csv'), encoding='utf-8')))
maps = {r['name'] for r in rows if r['type'] == 'Location'}
models = {r['name'] for r in rows if r['type'] != 'Location'}
BANNED_MODELS = re.compile(r'Tribal Mask|Barbarian|Celtic (Running|Standing|Walking)|Cowboy|Cowgirl|Costume|Outfit|Mask|Businessman|Legionnaire|Statue - (Head|Torso)|Monument', re.I)

# lesson: Lesson B of the week (planning table: weeks have A + B; B codes are even within a unit's pairs)
if not re.match(r'^5\.\d\d\.\d\d$', W['lesson']): F('lesson code must look like 5.UU.LL')
if not W['canvasName'].startswith(W['lesson'] + ' VR · '): F('canvasName must be "<Lesson B code> VR · <Title>"')
if W.get('lessonA') and W['lessonA'] >= W['lesson']: F('lessonA must come before the VR lesson (VR goes with Lesson B)')

# map + models exactly in vr-assets.csv
if W['map'] == 'The Everglades': F('map: The Everglades is not in the app')
if W['map'] not in maps: F('map not in vr-assets.csv: ' + W['map'])
if W['mapWord'].lower() not in W['map'].lower(): F('mapWord must be part of the map name')
pat = W.get('pattern', 'A')
ms = [m for g in W['vr'].get('groups', []) for m in g['models']]
# Builds show the idea (Porter, 3 Dec 2026): 3 to 8 kinds, 24 pieces at most (warn above 20), text pieces a label only (3 at most),
# every model has a "why". Pattern B may build in its place map (then the video explains the build); a few deliberate weeks only walk.
TEXT_PIECE = re.compile(r'^(Number |Numbered |Capital Letter|Lowercase Letter|Greek Letter|Spanish Numbers|Book - (Community|Courage|Excellence|Integrity|Joy)|Label - |Percent Symbol|Radical Symbol|Prime Symbol|Pi symbol)'
                        r'|Sign( \(|$)|Greater Than|Less Than|\(Math Symbol\)|Whiteboard', re.I)
if ms or pat == 'A':
    kinds, pieces = len(ms), sum(m.get('count', 1) for m in ms)
    if not 3 <= kinds <= 8: F('the build needs 3 to 8 kinds of models (has %d)' % kinds)
    if pieces > 24: F('24 pieces or fewer (has %d)' % pieces)
    elif pieces > 20: Wn('%d pieces: check the build still fits in about 15 minutes' % pieces)
    tp = sum(m.get('count', 1) for m in ms if TEXT_PIECE.search(m['name']))
    if tp > 3: F('text pieces are a label only: 3 at most (has %d)' % tp)
    for m in ms:
        if m['name'] not in models: F('model not in vr-assets.csv: ' + m['name'])
        if not m.get('word'): F('model without a search word: ' + m['name'])
        if not m.get('why'): F('model without a "why" (what it stands for): ' + m['name'])
        if BANNED_MODELS.search(m['name']): F('costume/caricature model may not stand for a people: ' + m['name'])
    if '@MODELS@' not in json.dumps(W['vr']['steps']): F('step 1 must show the models (@MODELS@)')
    if not re.search(r'\d', W['vr']['full']): F('VR "Done when" needs a model count students can check: ' + W['vr']['full'])
if pat == 'B':
    if len(W['vr'].get('say', [])) != 2: F('Pattern B: exactly 2 sentences to say in the video')
    if W['vr'].get('seconds', 30) > 30: F('Pattern B: the video is 30 seconds or less')
    t = json.dumps(W['vr']['steps'])
    if 'Record video' not in t: F('Pattern B: a step must say Record video')
    if re.search(r'Take photo', t): F('Pattern B: one video only, no photo')
    if '@SAY@' not in t or '@TIMER@' not in t: F('Pattern B: Step 1 needs @SAY@ and the @TIMER@ practice')
    if re.search(r'\bfind (the|a|an) ', t, re.I): F('never "find" one object on a map')
    if not ms:
        if not W['vr'].get('walk'): F('Pattern B without a build must be marked "walk": true (a deliberate walk week) and say why in walkWhy')
        if not 3 <= len(W['vr'].get('stops', [])) <= 5: F('Pattern B walk: 3 to 5 scout stops (the Copy Desk writes a note for each)')
        if '@STOPS@' not in t: F('Pattern B walk: the scout step must list the stops (@STOPS@)')
elif pat != 'A':
    F('pattern must be A or B')
if re.search(r'(and|then) (upload|download) .*PDF', json.dumps(W['vr']), re.I): F('VR path turns in ONE thing (no PDF on the VR path)')

steps = W['vr']['steps']
if len(steps) != 5: F('VR path needs exactly 5 steps (has %d)' % len(steps))
if '@CANVAS@' not in json.dumps(steps): F('a step must name the Canvas assignment (@CANVAS@)')

# G5 VR pages are TEXT ONLY (oao-audio-budget): no voice lines, no clips
if W.get('voice'): F('G5 VR pages have no audio: remove "voice"')
if os.path.isdir(os.path.join(wdir, 'audio')) and os.listdir(os.path.join(wdir, 'audio')): F('G5 VR pages have no audio files')
for k in ('brief', 'desk'):
    if not W.get('avery', {}).get(k): F('missing Ms. Avery line: avery.' + k)
    else:
        n = len(W['avery'][k].split())
        if not 8 <= n <= 30: Wn('Ms. Avery %s is %d words (aim 8-30)' % (k, n))
# nothing written in VR (vr-context hard limits): words only live in Canvas
vt = json.dumps(W['vr']['steps'] + [W['vr'].get('extra', {})])
for bad in [r'\bwrite\b', r'\bdraw', r'sticky', r'whiteboard', r'\blabel\b', r'\bsign\b']:
    if re.search(bad, vt, re.I): F('VR step asks for writing/labels in VR: ' + bad)

# one game type per week across the course (no repeats). "source" is not one of the 17: only the no-game weeks (30, 33, 36) use it.
if W['studio']['game']['type'] == 'source' and not W.get('nogame'): F('the source card set is only for the no-game weeks (set "nogame")')
if W.get('nogame') and W['studio']['game']['type'] != 'source': F('a no-game week uses the source card set, not a game')
here = os.path.basename(wdir)
for d in sorted(os.listdir(os.path.dirname(wdir))):
    p2 = os.path.join(os.path.dirname(wdir), d, 'week.json')
    if d != here and os.path.exists(p2):
        try:
            if W['studio']['game']['type'] != 'source' and json.load(open(p2, encoding='utf-8'))['studio']['game']['type'] == W['studio']['game']['type']: F('Copy Desk game type %s already used in week %s' % (W['studio']['game']['type'], d))
        except Exception: pass

# Copy Desk (no headset)
S = W['studio']; G = S['game']
if S['write']['min'] < 20: F('Copy Desk writing minimum is 20 words')
if len(S['write']['frames']) != 2: F('Copy Desk needs exactly 2 sentence frames')
# notes: one per build piece / scout stop; the detail check ignores words already in the model or stop names
NS = S.get('notes') or {}
if not NS: F('Copy Desk needs notes (build it in words)')
items = W['vr'].get('stops', []) if (pat == 'B' and not ms) else [m['name'] for m in ms]
namew = set(w for x in items for w in re.findall(r"[a-z0-9’']+", x.lower()))
terms = NS.get('terms', [])
def isname(w):
    w = re.sub(r"[’']s?$", '', w)
    return w in namew or re.sub(r'es$', '', w) in namew or re.sub(r's$', '', w) in namew
usable = [t for t in terms if any(not isname(w) for w in re.findall(r"[a-z0-9’']+", t.lower()))]
if len(usable) < 8: F('notes need 8+ lesson-detail terms that are not just model/stop-name words (has %d)' % len(usable))
for t in terms:
    if t not in usable: Wn('note term is only model-name words, it will be ignored: ' + t)
if not NS.get('head') or not NS.get('do'): F('notes need a head and a do line')
elif not re.search(r'10', NS['do']) or not re.search(r'because', NS['do']) or not re.search(r'stands for', NS['do']) or not re.search(r'detail', NS['do']): F('notes do-line must state: 10 or more words, a lesson detail, "because" or "stands for"')
RF = S.get('reflect') or {}
if len(RF.get('leads', [])) != 3: F('reflection needs 3 leads (noticed, hardest part and why, next time)')
if len(RF.get('starters', [])) < 3: F('reflection needs sentence starters (behind Need help starting?)')
if not str(S.get('copyLabel', '')).startswith('Copy my'): F('copy button label must start with "Copy my"')
# NO VIDEO, NO PDF on the no-headset path
alt_txt = json.dumps([S, W['avery'].get('desk', '')], ensure_ascii=False)
for bad in [r'video', r'\bPDF\b', r'\brecord(ing|ed)?\b', r'\btimer\b', r'download']:
    if re.search(bad, alt_txt, re.I): F('the no-headset path must not mention: ' + bad.replace('\\b', ''))
if re.search(r'\bOpti\b', json.dumps(W, ensure_ascii=False)): F('G5 has no Opti: Ms. Avery is the voice')
def need(*ks):
    for k in ks:
        if k not in G: F('%s game needs "%s"' % (G['type'], k))
def pic(o, what):
    if not (o.get('img') or o.get('icon')): F('%s needs img or icon: %s' % (what, o.get('name', '?')))
t = G['type']
if t == 'timeline':
    need('slots', 'cards', 'miss', 'done'); keys = {s['key'] for s in G['slots']}
    for c in G['cards']:
        if c['slot'] not in keys: F('card slot missing: ' + c['name'])
elif t == 'match':
    need('pairs', 'miss', 'done')
    for p in G['pairs']: pic(p['left'], 'match left')
    if 'order' in G and sorted(G['order']) != list(range(len(G['pairs']))): F('match order must list every pair once')
elif t == 'sort':
    need('bins', 'cards', 'miss', 'done'); bk = {b['key'] for b in G['bins']}
    for c in G['cards']:
        pic(c, 'sort card')
        if c['bin'] not in bk: F('sort card bin missing: ' + c['name'])
    for b in G['bins']:
        if not any(c['bin'] == b['key'] for c in G['cards']): F('empty bin: ' + b['name'])
elif t == 'order':
    need('steps', 'miss', 'done')
    if 'show' in G and sorted(G['show']) != list(range(len(G['steps']))): F('order show must list every step once')
    if G.get('show') == list(range(len(G['steps']))): F('order: the steps start already in order')
elif t == 'odd':
    need('rounds', 'miss', 'done')
    for r in G['rounds']:
        if not 0 <= r['odd'] < len(r['items']): F('odd index out of range: ' + r['q'])
elif t == 'clue':
    need('people', 'rounds', 'miss', 'done')
    if sorted(r['answer'] for r in G['rounds']) != sorted(set(r['answer'] for r in G['rounds'])): F('clue: each person is the answer once')
    for r in G['rounds']:
        if len(r['clues']) < 2: F('clue: give 2 or 3 clues per round')
elif t == 'regionmap':
    need('regions', 'cards', 'miss', 'done')
    if [r['key'] for r in G['regions']] != ['w', 'sw', 'mw', 'se', 'ne']: F('regionmap regions must be w, sw, mw, se, ne in that order')
    for c in G['cards']:
        if c['region'] not in {'w', 'sw', 'mw', 'se', 'ne'}: F('bad region: ' + c['name'])
elif t == 'trade':
    need('rounds', 'done')
    for r in G['rounds']:
        for sd in ('a', 'b'):
            if not 0 <= r[sd]['give'] < len(r[sd]['goods']): F('trade give out of range')
            if not r[sd].get('miss'): F('trade side needs a miss line')
elif t == 'checks':
    need('tests', 'things', 'miss', 'done'); tk = {x['key'] for x in G['tests']}
    for k in G['things']:
        if not set(k['pass']) <= tk: F('checks: unknown test in ' + k['name'])
elif t == 'route':
    need('places', 'cargo', 'miss', 'done'); pk = {p['key'] for p in G['places']}
    for c in G['cargo']:
        if c['from'] not in pk or c['to'] not in pk or c['from'] == c['to']: F('route cargo places wrong: ' + c['name'])
    for p in G['places']:
        if not (8 <= p['x'] <= 92 and 6 <= p['y'] <= 64): F('route place too close to the edge: ' + p['name'])
elif t == 'dilemma':
    need('rounds', 'miss', 'done')
    for r in G['rounds']:
        if not 0 <= r['right'] < len(r['options']): F('dilemma right out of range')
elif t == 'fill':
    need('sentences', 'words', 'miss', 'done')
    for x in G['sentences']:
        if x['text'].count('___') != 1: F('fill sentence needs exactly one ___')
        if x['answer'] not in G['words']: F('fill answer not in words: ' + x['answer'])
elif t == 'memory':
    need('pairs', 'layout', 'miss', 'done')
    L = G['layout']
    if sorted((c['p'], c['s']) for c in L) != sorted([(i, s) for i in range(len(G['pairs'])) for s in 'ab']): F('memory layout must hold each pair once as a and b')
elif t == 'calendar':
    need('cards', 'kinds', 'months', 'miss', 'done'); kk = {k['key'] for k in G['kinds']}
    if len(G['months']) != 12: F('calendar needs 12 months')
    for c in G['cards']:
        if c['kind'] not in kk or not 1 <= c['month'] <= 12: F('calendar card wrong: ' + c['name'])
elif t == 'reveal':
    need('rounds', 'miss', 'done')
    for r in G['rounds']:
        if not r.get('img'): F('reveal rounds need a photo')
elif t == 'panel':
    need('parts', 'done')
    for p in G['parts']:
        if sum(1 for c in p['choices'] if c.get('good')) != 1: F('panel: exactly one good choice per part: ' + p['name'])
elif t == 'wheel':
    need('slices', 'miss', 'done')
    if len(G['slices']) != 6: F('wheel needs 6 slices')
elif t == 'source':
    need('rounds', 'miss', 'done')
    for r in G['rounds']:
        if not 0 <= r['right'] < len(r['options']): F('source right out of range')
else:
    F('unknown Copy Desk game type: ' + t)

# 4+ CHOICES on every multiple-choice card (two-way sorts: a 3-reason second step instead)
def four(n, what):
    if n < 4: F('%s: 4 or more choices (has %d)' % (what, n))
if t == 'timeline': four(len(G['slots']), 'timeline slots')
elif t == 'match': four(len(G['pairs']), 'match pairs')
elif t == 'sort':
    if len(G['bins']) < 4:
        for c in G['cards']:
            if len(c.get('reasons', [])) != 3 or not 0 <= c.get('reason', -1) < 3: F('two-way sort: card needs 3 reasons + the right one: ' + c['name'])
elif t == 'order': four(len(G['steps']), 'order steps')
elif t == 'odd':
    for r in G['rounds']: four(len(r['items']), 'odd round ' + r['q'][:30])
elif t == 'clue': four(len(G['people']), 'clue people')
elif t == 'trade':
    for r in G['rounds']: four(len(r['a']['goods']), 'trade ' + r['a']['name']); four(len(r['b']['goods']), 'trade ' + r['b']['name'])
elif t == 'checks': four(len(G['tests']) + 1, 'checks tests (recheck makes 4+ sets)')
elif t == 'route': four(len(G['places']) - 1, 'route places')
elif t in ('dilemma', 'source'):
    for r in G['rounds']: four(len(r['options']), t + ' ' + r.get('q', '')[:30])
elif t == 'fill': four(len(G['words']), 'fill words')
elif t == 'memory': four(len(G['pairs']), 'memory pairs')
elif t == 'calendar': four(len(G['kinds']), 'calendar kinds')
elif t == 'reveal':
    for r in G['rounds']: four(len(r['options']), 'reveal options')
elif t == 'panel':
    for p in G['parts']: four(len(p['choices']), 'panel part ' + p['name'])
elif t == 'wheel':
    for x in G['slices']: four(len(x['options']), 'wheel ' + x['name'])

# ---------- give-aways, throwaway choices, answer-key sources, leaks (Porter, 3 Dec 2026) ----------
import glob as _glob
REPO = os.path.abspath(os.path.join(KIT, '..', '..'))
STOP = set('the a an and or of to in on for is are was were be it its this that with from as at by you your they their them he she his her we our i my me '
           'what which who why how when where not but if so than then there these those one two each do does did can will has have had into out up very '
           'yes no all some any more most many much'.split())
def _stems(s):
    out = set()
    for w in re.findall(r"[a-z0-9]+", s.lower().replace('’', "'")):
        if w in STOP or len(w) <= 2: continue
        for suf in ('ies', 'es', 's', 'ing', 'ed'):
            if len(w) > len(suf) + 3 and w.endswith(suf): w = w[:-len(suf)]; break
        out.add(w)
    return out
def _plain(s):
    s = re.sub(r'(?s)<script.*?</script>|<style.*?</style>|<svg.*?</svg>', ' ', s)
    return html.unescape(re.sub(r'<[^>]+>', '\n', s))
def _lesson(code):
    u, l = code.split('.')[1:]
    fs = _glob.glob(os.path.join(REPO, 'ss-5-%s[._-]%s-*.html' % (u, l)))
    return open(fs[0], encoding='utf-8').read() if fs else ''
LT = ' '.join(re.sub(r'\s+', ' ', _plain(_lesson(c))) for c in (W['lesson'], W.get('lessonA')) if c).lower().replace('’', "'")
pool = []
for c in (W['lesson'], W.get('lessonA')):
    if not c: continue
    s = _lesson(c); i = s.find('id="panel-factcheck"')
    if i >= 0:
        j = s.find('You did it!', i)
        pool += [x.strip() for x in _plain(s[i:j if j > i else i + 20000]).split('\n') if len(x.split()) >= 4]
qf = [x for x in _glob.glob(os.path.join(REPO, 'assessment-g5-u%02d-*.html' % int(W['lesson'].split('.')[1]))) if 'answer-key' not in x]
if qf:
    L = [x.strip() for x in _plain(open(qf[0], encoding='utf-8').read()).split('\n') if x.strip()]
    i = next((k for k, x in enumerate(L) if x.startswith('Part 1')), 0)
    j = next((k for k, x in enumerate(L) if 'Rubric' in x), len(L))
    pool += [re.sub(r'^[A-D]\)\s*', '', x) for x in L[i:j] if len(x.split()) >= 4]
def _strs(o, out, skip=('img', 'alt', 'key', 'icon', 'type', 'id', 'src', 'ksrc', 'cite', 'x', 'y', 'slot', 'bin', 'region', 'from', 'to', 'kind', 'month', 'pass', 'layout', 'show', 'order', 'cols', 'labels', 'right', 'odd', 'good')):
    if isinstance(o, str): out.append(o)
    elif isinstance(o, dict):
        for k, v in o.items():
            if k not in skip: _strs(v, out, skip)
    elif isinstance(o, list):
        for v in o: _strs(v, out, skip)
    return out
# leak: one page string carries most of one Fact-Check or quiz item (3+ shared words = 60% of the item and half the page string)
for it in _strs(G, []):
    a = _stems(it)
    if len(a) < 4: continue
    for p in pool:
        b = _stems(p)
        if len(b) >= 4 and len(a & b) >= 3 and len(a & b) / len(b) >= 0.6 and len(a & b) / len(a) >= 0.5:
            F('leak: "%s" reuses a Fact-Check or quiz item: "%s"' % (it[:70], p[:90])); break
# give-aways: the same word on both sides of a pair
def _give(a, b, what):
    c = {w for w in _stems(a) & _stems(b) if not w.isdigit() or len(w) > 2}
    if c: F('%s: the same word on both sides gives the answer away (%s): %s / %s' % (what, ', '.join(sorted(c)), a[:50], b[:50]))
if t == 'match':
    for p in G['pairs']: _give(p['left']['name'], p['right'], 'match pair')
elif t == 'sort':
    bk = {b['key']: b['name'] for b in G['bins']}
    for c in G['cards']: _give(c['name'] + ' ' + c.get('what', ''), bk.get(c['bin'], ''), 'sort card')
elif t == 'route':
    pk = {p['key']: p['name'] for p in G['places']}
    for c in G['cargo']: _give(c['name'] + ' ' + c.get('what', ''), pk.get(c['to'], ''), 'route cargo')
elif t == 'memory':
    for p in G['pairs']: _give(p['a'].get('cap', ''), p['b'], 'memory pair')
# throwaway choices: a wrong choice must be a real Grade 5 mistake, not filler
THROW = re.compile(r'^(nothing|nobody|no one|nowhere|none|a king|the herald|the loudest voice|they can.?t|it can.?t help|nothing (ever )?changed|nothing connects|fewer words|more dates|tea tastes bad|britain is mean|maybe, maybe not|it tells the weather|someone said so.*|it just feels unfair\.?)\.?$', re.I)
def _choices():
    out = []
    for r in G.get('rounds', []):
        o = r.get('options') or [i.get('name') for i in r.get('items', []) if isinstance(i, dict)]
        if o: out.append((r, o))
    for p in G.get('parts', []): out.append((p, [c['text'] for c in p['choices']]))
    for s in G.get('slices', []): out.append((s, s['options']))
    return out
for r, o in _choices():
    for x in o:
        if THROW.match(x.strip()): F('throwaway choice (use a real Grade 5 mistake): "%s"' % x)
# answer keys are checked, not guessed: every multiple-choice key stores the lesson line that supports it ("ksrc")
if t in ('source', 'dilemma', 'odd', 'reveal', 'panel', 'wheel'):
    for r, o in _choices():
        k = r.get('ksrc')
        if not k: F('%s: the key needs "ksrc", a line copied from the lesson: %s' % (t, (r.get('q') or r.get('name') or '?')[:60]))
        elif k.lower().replace('’', "'") not in LT: F('%s: ksrc is not on the lesson page: %s' % (t, k[:80]))

# images + credits + alt text
imgs = set()
def walk(o):
    if isinstance(o, dict):
        if isinstance(o.get('img'), str):
            imgs.add(o['img'])
            if not o.get('alt'): F('image without alt text: ' + o['img'])
        for v in o.values(): walk(v)
    elif isinstance(o, list):
        for v in o: walk(v)
walk(W)
for k in imgs:
    if not os.path.exists(os.path.join(wdir, 'img', k + '.jpg')): F('image file missing: ' + k)
    if k not in cred: F('no credit for image: ' + k)
    elif not cred[k].get('line') or not cred[k].get('from'): F('credit must be a "line" copied from the lesson + "from" (repo file): ' + k)
    elif not re.search(r'Library of Congress|Archives|NASA|Public Library|National Park|public domain|Wikimedia|Smithsonian|Museum|Library|Air Force|National Archives|CC0|CC BY|Optima', cred[k]['line'], re.I): F('credit line names no real source: ' + k)

# banned words, dashes, flag emojis in student text
txt = json.dumps({k: v for k, v in W.items() if k not in ('id',)}, ensure_ascii=False)
for bad in ['bonus', 'go back']:
    if re.search(bad, txt, re.I): F('banned word: ' + bad)
if re.search(r' [—–] |—', txt): F('dash in student text')
if re.search('[\U0001F1E6-\U0001F1FF]', txt): F('flag emoji (Windows shows letters)')

# built page: reading load per path (top + ONE path), measured the G3 way (Opti's bubbles left out) so the two grades compare; bubble words are printed too.
if len(sys.argv) > 2:
    s = open(sys.argv[2], encoding='utf-8').read()
    s = re.sub(r'(?s)<details class="vr-help".*?</details>', '', s)
    bubw = len(re.findall(r"[A-Za-z0-9’']+", html.unescape(re.sub(r'<[^>]+>', ' ', ' '.join(re.findall(r'(?s)<div class="bub">(.*?)</div>', s))))))
    s = re.sub(r'(?s)<div class="bub">.*?</div>', '', s)
    s = re.sub(r'(?s)<div id="optima-read-aloud">.*?<!-- END OPTIMA READ-ALOUD PLAYER -->|<style.*?</style>|<script.*?</script>|<footer.*?</footer>|<textarea.*?</textarea>|<span class="vr-word">.*?</span>|<div class="vr-video".*?</video></div></div>|<div class="vr-badge".*?</div></div>|<div class="wl-details".*?</div>', '', s)
    def wc(x): return len(re.findall(r"[A-Za-z0-9’']+", html.unescape(re.sub(r'<[^>]+>', ' ', x))))
    a = s.find('<section class="vr-pane on"'); b = s.find('<section class="vr-pane" id="vr-studio"')
    stu = s[b:]
    for need_html in ('id="vr-copy"', 'Start Assignment', 'Text Entry', 'Submit Assignment', 'id="vr-notes"', 'id="vr-refl"', 'id="vr-checklist"', 'Need help starting?', 'Ctrl+V'):
        if need_html not in stu: F('Copy Desk page is missing: ' + need_html)
    if re.search(r'video|\bPDF\b|\brecord(ing|ed)?\b|\btimer\b|download', re.sub(r'(?s)<script.*?</script>', '', stu), re.I): F('the Copy Desk part of the page mentions video/PDF/record/timer/download')
    if stu.count('class="vr-note-i"') != len(items): F('Copy Desk needs one note box per build piece or scout stop')
    top, vr, st = wc(s[:a]), wc(s[a:b]), wc(s[b:])
    def strs(o):
        if isinstance(o, str): return [] if o.endswith('.jpg') or o.startswith('data:') else [o]
        if isinstance(o, dict): return [x for k, v in o.items() if k not in ('img', 'alt', 'key', 'icon', 'type', 'miss', 'hint', 'why', 'cols', 'order', 'show', 'layout') for x in strs(v)]
        if isinstance(o, list): return [x for v in o for x in strs(v)]
        return []
    gw = sum(len(re.findall(r"[A-Za-z0-9’']+", x)) for x in strs(G))
    print('reading words (G3 measure): top %d + On Assignment %d = %d; top + Copy Desk %d (+ game cards %d) = %d; Ms. Avery bubbles +%d' % (top, vr, top + vr, st, gw, top + st + gw, bubw))
    for name, n in (('On Assignment', top + vr), ('Copy Desk', top + st + gw)):
        if n >= 650: F('%s reading load %d words (Grade 5: under 650)' % (name, n))
        elif n > 580: Wn('%s reading load %d words (limit: under 650)' % (name, n))

for m in warns: print('warn:', m)
for m in fails: print('FAIL:', m)
print('%d FAIL, %d warn' % (len(fails), len(warns)))
sys.exit(1 if fails else 0)
