#!/usr/bin/env python3
"""Build the self-contained documentation and offline release from local sources."""
from pathlib import Path
import base64, hashlib, html, json, re, shutil, textwrap, zipfile
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Preformatted, PageBreak, KeepTogether
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

ROOT=Path(__file__).resolve().parent
DOC=ROOT/'docs'
DOWNLOAD=ROOT/'dist/downloads';DOWNLOAD.mkdir(exist_ok=True)
WORK=Path('/workspace/scratch/0760947d90b2')
if not WORK.exists():WORK=ROOT/'build_assets'
ORIGIN='https://ciq-spektrallabor-keile.t-keile.chatgpt.site'
font=Path('/usr/share/fonts/truetype/dejavu')
for name,file in [('DV','DejaVuSans.ttf'),('DVB','DejaVuSans-Bold.ttf'),('DVM','DejaVuSansMono.ttf')]:pdfmetrics.registerFont(TTFont(name,str(font/file)))
pdfmetrics.registerFontFamily('DV',normal='DV',bold='DVB',italic='DV',boldItalic='DVB')
styles={
 'p':ParagraphStyle('p',fontName='DV',fontSize=9.4,leading=14,spaceAfter=9,textColor=colors.HexColor('#263e4c')),
 'h1':ParagraphStyle('h1',fontName='DVB',fontSize=25,leading=30,spaceAfter=18,textColor=colors.HexColor('#133d48')),
 'h2':ParagraphStyle('h2',fontName='DVB',fontSize=15,leading=20,spaceBefore=15,spaceAfter=10,keepWithNext=True,textColor=colors.HexColor('#087f77')),
 'small':ParagraphStyle('small',fontName='DV',fontSize=8,leading=11,spaceAfter=3,textColor=colors.HexColor('#3b5966')),
 'code':ParagraphStyle('code',fontName='DVM',fontSize=8,leading=11,spaceBefore=4,spaceAfter=12,backColor=colors.HexColor('#edf4f5'),leftIndent=10,rightIndent=7,borderPadding=8),
}
def inline(text):
    out=html.escape(text)
    out=re.sub(r'\*\*(.+?)\*\*',r'<b>\1</b>',out)
    out=re.sub(r'`(.+?)`',r'<font name="DVM">\1</font>',out)
    return out
def pdf_from_md(source,dest):
    lines=source.read_text().splitlines(); story=[];i=0
    while i<len(lines):
        line=lines[i]
        if not line.strip():i+=1;continue
        if line.startswith('# '):story.append(Paragraph(inline(line[2:]),styles['h1']));i+=1;continue
        if line.startswith('## '):story.append(Paragraph(inline(line[3:]),styles['h2']));i+=1;continue
        if line.startswith('|'):
            rows=[]
            while i<len(lines) and lines[i].startswith('|'):
                fields=[f.strip() for f in lines[i].strip().strip('|').split('|')]
                if not all(re.fullmatch(r'[:\- ]+',f) for f in fields):rows.append(fields)
                i+=1
            width=515/len(rows[0]);cells=[[Paragraph(inline(c),styles['small']) for c in r] for r in rows]
            t=Table(cells,colWidths=[width]*len(rows[0]),repeatRows=1,hAlign='LEFT')
            t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),colors.HexColor('#dceceb')),('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.white,colors.HexColor('#f2f7f8')]),('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),8),('RIGHTPADDING',(0,0),(-1,-1),8),('TOPPADDING',(0,0),(-1,-1),7),('BOTTOMPADDING',(0,0),(-1,-1),5)]))
            story.extend([t,Spacer(1,12)]);continue
        if line.startswith('    '):
            code=[]
            while i<len(lines) and (lines[i].startswith('    ') or (not lines[i].strip() and i+1<len(lines) and lines[i+1].startswith('    '))):
                code.extend(textwrap.wrap(lines[i][4:],width=91,replace_whitespace=False,drop_whitespace=False) or ['']);i+=1
            story.append(Preformatted('\n'.join(code),styles['code']));continue
        text=[]
        while i<len(lines) and lines[i].strip() and not lines[i].startswith(('#','|','    ')):
            text.append(lines[i]);i+=1
        story.append(Paragraph(inline(' '.join(text)),styles['p']))
    def foot(c,d):
        c.setStrokeColor(colors.HexColor('#d7e4e6'));c.line(40,38,555,38)
        c.setFont('DV',7);c.setFillColor(colors.HexColor('#5b7580'))
        c.drawString(40,25,'CIQ IR-P 1.4 · Vollständige Anleitung · 03.12.2026')
        c.drawRightString(555,25,str(d.page))
    doc=SimpleDocTemplate(str(dest),pagesize=(595.28,841.89),leftMargin=40,rightMargin=40,topMargin=40,bottomMargin=52,title='CIQ IR-P 1.4: vollständige Anleitung für Menschen und KIs',author='CIQ / Tobias Keilholz (Keile)')
    doc.build(story,onFirstPage=foot,onLaterPages=foot)

pdf=DOC/'CIQ_IRP_Anleitung_fuer_KI_v1_4.pdf'
pdf_from_md(DOC/'CIQ_IRP_Anleitung_fuer_KI_v1_4.md',pdf)
for name in ['CIQ_IRP_Anleitung_fuer_KI_v1_4.pdf','CIQ_IRP_Anleitung_fuer_KI_v1_4.md','AN_ANDERE_KI.md','DATENSCHEMA.json']:
    shutil.copyfile(DOC/name,DOWNLOAD/name)

offline=(ROOT/'dist/index.html').read_text()
offline=offline.replace('<link rel="stylesheet" href="style.css">','<style>\n'+(ROOT/'dist/style.css').read_text()+'\n</style>')
for name in ['engine.js','examples.js','app.js']:
    offline=offline.replace(f'<script src="{name}"></script>','<script>\n'+(ROOT/'dist'/name).read_text()+'\n</script>')
for name in ['CIQ_IRP_Anleitung_fuer_KI_v1_4.pdf','CIQ_IRP_Anleitung_fuer_KI_v1_4.md','AN_ANDERE_KI.md','DATENSCHEMA.json']:
    mime='application/pdf' if name.endswith('.pdf') else 'application/json' if name.endswith('.json') else 'text/markdown'
    encoded=base64.b64encode((DOC/name).read_bytes()).decode()
    offline=offline.replace('href="downloads/'+name+'"',f'href="data:{mime};base64,{encoded}" download="{name}"')
offline=offline.replace('href="downloads/CIQ_IRP_Simulator_v1_4.zip"',f'href="{ORIGIN}/downloads/CIQ_IRP_Simulator_v1_4.zip"')
offline=offline.replace('href="downloads/CIQ_IRP_Offline.html"','href="#" id="saveSelf"')
offline=offline.replace('</body>','<script>document.getElementById("saveSelf").addEventListener("click",function(e){e.preventDefault();const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["<!doctype html>\\n"+document.documentElement.outerHTML],{type:"text/html"}));a.download="CIQ_IRP_Offline.html";a.click();});</script></body>')
(DOWNLOAD/'CIQ_IRP_Offline.html').write_text(offline)

release=ROOT/'build/CIQ_IRP_Simulator_v1_4' if (ROOT/'originale').exists() else WORK/'output/CIQ_IRP_Simulator_v1_4';release.mkdir(parents=True,exist_ok=True)
for name in ['README.md','cli.cjs','package.json','build_delivery.py']:
    shutil.copyfile(ROOT/name,release/name)
for folder in ['docs','examples','tests']:
    shutil.copytree(ROOT/folder,release/folder,dirs_exist_ok=True)
for name in ['index.html','engine.js','examples.js','app.js','style.css']:
    target=release/'dist'/name;target.parent.mkdir(exist_ok=True);shutil.copyfile(ROOT/'dist'/name,target)
shutil.copyfile(DOWNLOAD/'CIQ_IRP_Offline.html',release/'CIQ_IRP_Offline.html')
original=release/'originale';original.mkdir(exist_ok=True)
original_inputs=ROOT/'originale' if (ROOT/'originale').exists() else WORK/'project_sources'
for p in original_inputs.iterdir():
    if p.suffix in ['.zip','.pdf']:shutil.copyfile(p,original/p.name)
for name in ['CIQ_Speicherpunkt_R24_IRP_Messmethoden_2026-12-02.md','CIQ_R24_IRP_Entstehungsgeschichte_Messmethode_2026-12-02.pdf','CIQ_IRP_Handbuch_v1_2.pdf']:
    candidate=original_inputs/name
    if not candidate.exists():candidate=WORK/'upload'/name
    shutil.copyfile(candidate,original/name)
aud=release/'audit_2026-12-03';aud.mkdir(exist_ok=True)
for name in ['CIQ_IRP_Pruefbericht_2026-12-03.pdf','CIQ_IRP_Reproduktion_2026-12-03.zip']:
    audit_inputs=ROOT/'audit_2026-12-03' if (ROOT/'audit_2026-12-03').exists() else WORK/'output/CIQ_IRP_Pruefung_2026-12-03'
    shutil.copyfile(audit_inputs/name,aud/name)
manifest=[]
for f in sorted(release.rglob('*')):
    if f.is_file() and f.name!='SHA256SUMS.txt':manifest.append(hashlib.sha256(f.read_bytes()).hexdigest()+'  '+str(f.relative_to(release)))
(release/'SHA256SUMS.txt').write_text('\n'.join(manifest)+'\n')
archive=DOWNLOAD/'CIQ_IRP_Simulator_v1_4.zip'
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as z:
    for f in sorted(release.rglob('*')):
        if f.is_file():z.write(f,str(Path('CIQ_IRP_Simulator_v1_4')/f.relative_to(release)))
with zipfile.ZipFile(archive) as z:assert z.testzip() is None
print(json.dumps({'pdf':str(pdf),'pdf_bytes':pdf.stat().st_size,'offline_bytes':(DOWNLOAD/'CIQ_IRP_Offline.html').stat().st_size,'zip':str(archive),'zip_bytes':archive.stat().st_size,'files':len(manifest)+1}))
