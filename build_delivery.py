#!/usr/bin/env python3
"""Build the standalone HTML and v1.4.1 release from tracked local files."""
from pathlib import Path
import base64
import hashlib
import shutil
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parent
NAME = 'CIQ_IRP_Simulator_v1_4_1'
DOCS = ['CIQ_IRP_Anleitung_fuer_KI_v1_4.pdf', 'CIQ_IRP_Anleitung_fuer_KI_v1_4.md',
        'AN_ANDERE_KI.md', 'DATENSCHEMA.json']

offline = (ROOT / 'dist/index.html').read_text(encoding='utf-8')
offline = offline.replace('<link rel="stylesheet" href="style.css">',
                          '<style>\n' + (ROOT / 'dist/style.css').read_text(encoding='utf-8') + '\n</style>')
for name in ['engine.js', 'examples.js', 'app.js']:
    offline = offline.replace(f'<script src="{name}"></script>',
                              '<script>\n' + (ROOT / 'dist' / name).read_text(encoding='utf-8') + '\n</script>')
for name in DOCS:
    mime = 'application/pdf' if name.endswith('.pdf') else 'application/json' if name.endswith('.json') else 'text/markdown'
    encoded = base64.b64encode((ROOT / 'docs' / name).read_bytes()).decode('ascii')
    offline = offline.replace(f'href="../docs/{name}"', f'href="data:{mime};base64,{encoded}" download="{name}"')
offline = offline.replace('href="../CIQ_IRP_Offline.html"', 'href="#" id="saveSelf"')
offline = offline.replace('</body>', '<script>document.getElementById("saveSelf").addEventListener("click",function(e){e.preventDefault();const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["<!doctype html>\\n"+document.documentElement.outerHTML],{type:"text/html"}));a.download="CIQ_IRP_Offline.html";a.click();});</script></body>')
(ROOT / 'CIQ_IRP_Offline.html').write_text(offline, encoding='utf-8')

with tempfile.TemporaryDirectory(prefix='ciq-release-') as tmp:
    release = Path(tmp) / NAME
    release.mkdir()
    for name in ['README.md', 'CHANGELOG.md', 'cli.cjs', 'package.json',
                 'build_delivery.py', 'CIQ_IRP_Offline.html']:
        shutil.copy2(ROOT / name, release / name)
    for name in ['dist', 'docs', 'examples', 'tests', 'originale', 'upload_originale', 'audit_2026-12-03']:
        shutil.copytree(ROOT / name, release / name, ignore=shutil.ignore_patterns('downloads', '__pycache__'))
    files = sorted(p for p in release.rglob('*') if p.is_file())
    (release / 'SHA256SUMS.txt').write_text(
        ''.join(hashlib.sha256(p.read_bytes()).hexdigest() + '  ' + p.relative_to(release).as_posix() + '\n' for p in files),
        encoding='utf-8')
    with zipfile.ZipFile(ROOT / (NAME + '.zip'), 'w', zipfile.ZIP_DEFLATED) as archive:
        for path in sorted(p for p in release.rglob('*') if p.is_file()):
            archive.write(path, (Path(NAME) / path.relative_to(release)).as_posix())
    with zipfile.ZipFile(ROOT / (NAME + '.zip')) as archive:
        if archive.testzip() is not None:
            raise RuntimeError('ZIP-Integritätsprüfung fehlgeschlagen.')

files = [p for p in ROOT.iterdir() if p.is_file() and p.name != 'SHA256SUMS.txt']
for name in ['dist', 'docs', 'examples', 'tests', 'originale', 'upload_originale', 'audit_2026-12-03']:
    files.extend(p for p in (ROOT / name).rglob('*')
                 if p.is_file() and 'downloads' not in p.parts and '__pycache__' not in p.parts)
(ROOT / 'SHA256SUMS.txt').write_text(
    ''.join(hashlib.sha256(p.read_bytes()).hexdigest() + '  ' + p.relative_to(ROOT).as_posix() + '\n'
            for p in sorted(files)),
    encoding='utf-8')
