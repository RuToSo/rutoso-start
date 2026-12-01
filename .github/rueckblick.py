"""Sammelt die Zahlen für den Jahresrückblick und schreibt rueckblick/<Jahr>/daten.json.
Läuft im Workflow rueckblick.yml. Quellen: dieses Repo (Neuigkeiten, Entdecken) und das
öffentliche Repo RuToSo/rutoso.github.io (App-Versionen aus den neuigkeiten.txt)."""
import datetime, glob, json, os, re, subprocess

JAHR = int(os.environ.get('JAHR', '2026'))
APPS = os.environ.get('APPS_REPO', '../apps-repo')
BOT = 'github-actions[bot]'


def commits(repo):
    """Änderungen im Jahr, ohne die automatischen Commits des Workflows"""
    roh = subprocess.run(['git', '-C', repo, 'log', f'--since={JAHR}-01-01', f'--until={JAHR}-12-31T23:59:59',
                          '--format=%an'], capture_output=True, text=True, check=True).stdout.split('\n')
    return sum(1 for a in roh if a and a != BOT)


def versionen():
    liste = []
    for f in glob.glob(os.path.join(APPS, 'apps', '**', 'neuigkeiten.txt'), recursive=True):
        app = os.path.basename(os.path.dirname(f))
        for z in open(f, encoding='utf-8'):
            m = re.match(r'^##\s*(\d+(?:\.\d+)*)\s*[–-]\s*(\d{1,2})\.(\d{1,2})\.(\d{4})', z)
            if m and int(m.group(4)) == JAHR:
                liste.append({'app': app, 'v': m.group(1), 'd': f'{m.group(4)}-{int(m.group(3)):02d}-{int(m.group(2)):02d}'})
    return sorted(liste, key=lambda x: (x['d'], x['app']))


def neuigkeiten(datei):
    s = open(datei, encoding='utf-8').read()
    return [{'d': d, 't': t.strip()} for d, t in
            re.findall(r'<article class="eintrag"><time datetime="(\d{4}-\d\d-\d\d)">[^<]*</time><p>(.*?)</p></article>', s)
            if d.startswith(str(JAHR))][::-1]


def entdecken():
    n = 0
    for f in glob.glob('entdecken/*.html'):
        s = open(f, encoding='utf-8').read()
        if not f.endswith('index.html') and 'http-equiv="refresh"' not in s:
            n += 1
    return n


def main():
    v = versionen()
    daten = {
        'jahr': JAHR,
        'stand': datetime.date.today().isoformat(),
        'versionen': v,
        'neue_apps': sorted({x['app'] for x in v if x['v'] in ('1.0.0', '1.0')}),
        'entdecken': entdecken(),
        'aenderungen': commits('.') + commits(APPS),
        'neuigkeiten': {'de': neuigkeiten('neues.html'), 'en': neuigkeiten('en/news.html'), 'sv': neuigkeiten('sv/nyheter.html')},
    }
    os.makedirs(f'rueckblick/{JAHR}', exist_ok=True)
    with open(f'rueckblick/{JAHR}/daten.json', 'w', encoding='utf-8') as f:
        json.dump(daten, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(len(v), 'Versionen,', daten['aenderungen'], 'Änderungen,', daten['entdecken'], 'Entdecken-Seiten')


if __name__ == '__main__':
    main()
