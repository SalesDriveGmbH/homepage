#!/usr/bin/env python3
"""Fasst das CSS der Unterseiten zu je einer kleinen Datei unter /assets/u-*.css zusammen.

Die Quellen (style.css, sub.css, sub29.css usw.) bleiben im Hauptordner und werden dort bearbeitet.
Nach jeder Änderung an CSS, HTML-Klassen oder Skripten einmal ausführen:
    python3 tools/css-buendeln.py
Jede Seite merkt sich ihre Quellen im Attribut data-q. Startseite und Formular bleiben unberührt.
"""
import glob, hashlib, os, re
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
AUS = {'index.html', 'formular.html'}
LINK = re.compile(r'<link rel="stylesheet" href="/([\w.-]+\.css)(?:\?[^"]*)?">')
BUND = re.compile(r'<link rel="stylesheet" href="/assets/u-\w+\.css" data-q="([^"]*)">')

def bloecke(css):
    """[(kopf, inhalt oder None)] der obersten Ebene, Kommentare entfernt, Zeichenketten geschützt."""
    out, i, n, start = [], 0, len(css), 0
    while i < n:
        c = css[i]
        if c in '"\'':
            j = i + 1
            while css[j] != c: j += 2 if css[j] == '\\' else 1
            i = j + 1
        elif c == '(' and css[i-3:i] == 'url' and css[i+1] not in '"\'':
            i = css.index(')', i) + 1
        elif c == ';':
            out.append((css[start:i].strip(), None)); i += 1; start = i
        elif c == '{':
            kopf, t, j = css[start:i].strip(), 1, i + 1
            while t:
                d = css[j]
                if d in '"\'':
                    k = j + 1
                    while css[k] != d: k += 2 if css[k] == '\\' else 1
                    j = k
                elif d == '(' and css[j-3:j] == 'url' and css[j+1] not in '"\'':
                    j = css.index(')', j)
                elif d == '{': t += 1
                elif d == '}': t -= 1
                j += 1
            out.append((kopf, css[i+1:j-1])); i = j; start = i
        else: i += 1
    return out

def ohne_kommentar(css):
    return re.sub(r'("(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\')|/\*.*?\*/', lambda m: m[1] or '', css, flags=re.S)

def teile(s):
    out, t, a = [], 0, 0
    for i, c in enumerate(s):
        if c in '([': t += 1
        elif c in ')]': t -= 1
        elif c == ',' and not t: out.append(s[a:i]); a = i + 1
    return out + [s[a:]]

def oben(sel):
    """Selektor ohne Klammerinhalt: nur das, was sicher vorhanden sein muss."""
    out, t = '', 0
    for c in sel:
        if c in '([': t += 1
        if not t: out += c
        if c in ')]': t -= 1
    return out

def eng(s): return re.sub(r'\s+', ' ', s).strip()

def deklarationen(s):
    teil = re.split(r'("(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\')', s)
    for i in range(0, len(teil), 2):
        x = re.sub(r'\s+', ' ', teil[i])
        teil[i] = re.sub(r'\s*;\s*', ';', x)
    return ''.join(teil).strip().strip(';')

def bauen(css, da):
    out = []
    for kopf, inhalt in bloecke(css):
        if inhalt is None:
            if kopf: out.append(eng(kopf) + ';')
        elif kopf.startswith(('@media', '@supports', '@layer', '@container')):
            x = bauen(inhalt, da)
            if x: out.append(eng(kopf) + '{' + x + '}')
        elif kopf.startswith('@'):
            out.append(eng(kopf) + '{' + eng(inhalt) + '}')
        else:
            sel = [eng(x) for x in teile(kopf) if all(da(k) for k in re.findall(r'[.#]((?:[\w-])+)', oben(x)))]
            if sel and inhalt.strip(): out.append(','.join(sel) + '{' + deklarationen(inhalt) + '}')
    return ''.join(out)

seiten = {}
for f in sorted(glob.glob('*.html') + glob.glob('*/*.html')):
    if f in AUS: continue
    t = open(f, encoding='utf-8').read()
    m = BUND.search(t)
    q = m[1].split() if m else LINK.findall(t)
    if q: seiten.setdefault(tuple(q), []).append((f, t))

js = '\n'.join(open(f, encoding='utf-8').read() for f in glob.glob('*.js') + glob.glob('assets/js/*.js') + ['assets/legal.js'] if os.path.exists(f))
vorn = {x for x in re.findall(r'["\'\s]([A-Za-z][\w-]*)["\']\s*\+', js)}
alt = set(glob.glob('assets/u-*.css')); neu = set()
for q, liste in seiten.items():
    wort = set(re.findall(r'[\w-]+', js + ' '.join(t for _, t in liste)))
    da = lambda k: k in wort or any(k.startswith(v) for v in vorn)
    roh = '\n'.join(open(x, encoding='utf-8').read().lstrip('\ufeff').replace('@charset "UTF-8";', '') for x in q)
    css = bauen(ohne_kommentar(roh), da)
    css = re.sub(r'url\((["\']?)(?!["\']|data:|/|#|https?:)', r'url(\1/', css)
    ziel = 'assets/u-' + hashlib.sha256(css.encode()).hexdigest()[:10] + '.css'
    open(ziel, 'w', encoding='utf-8').write(css); neu.add(ziel)
    tag = f'<link rel="stylesheet" href="/{ziel}" data-q="{" ".join(q)}">'
    for f, t in liste:
        if BUND.search(t): t2 = BUND.sub(tag, t, count=1)
        else:
            erste = [True]
            def ers(m):
                if erste[0]: erste[0] = False; return tag
                return ''
            t2 = LINK.sub(ers, t)
        if t2 != t: open(f, 'w', encoding='utf-8').write(t2)
    print(f'{len(liste):3} Seiten  {len(roh)//1024:4} KB -> {len(css)//1024:4} KB  {ziel}')
for f in alt - neu: os.remove(f)
