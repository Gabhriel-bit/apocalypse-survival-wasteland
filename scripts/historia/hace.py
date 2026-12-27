"""Junta los textos de la historia y escribe los tres idiomas del pack: python scripts/historia/hace.py

Lee dialogos.txt (lo que se oye y se lee) y misiones.txt (título y línea del libro). Control: tres idiomas completos, sin claves repetidas,
los mismos %s y saltos de línea en los tres, nombres propios iguales, y ninguna clave que pida la historia sin texto.
"""
import json
import os
import re
import subprocess
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, '..', '..'))
SALE = os.path.join(RAIZ, 'pack', 'kubejs', 'assets', 'apocalypse_historia', 'lang')
IDIOMAS = ('en_us', 'es_es', 'pt_br')
NOMBRES = 'June|Odell|Toby|Nadine|Farrow|Kovalik|Pickering|Deegan|Tully|Arlo|Ana|Boyle|Reese|Rosa|Sayre|Tillery|Larkin|Vandermark|Cinder Gap|Stonebrook|Camp Ellery'.split('|')
t, malos = {}, []
for f in ('dialogos.txt', 'misiones.txt'):
    if not os.path.isfile(os.path.join(AQUI, f)):
        continue
    for n, r in enumerate(open(os.path.join(AQUI, f), encoding='utf-8'), 1):
        r = r.rstrip('\n')
        if not r or r.startswith('#'):
            continue
        c = r.split('|')
        if f == 'misiones.txt' and len(c) == 7:       # paso | título x3 | línea x3
            filas = [('apocalypse.quest.historia.%s.title' % c[0], c[1:4]), ('apocalypse.quest.historia.%s.desc' % c[0], c[4:7])]
        elif len(c) == 4:
            filas = [(re.sub(r'^S\.', 'apocalypse.story.', re.sub(r'^C\.', 'cine.seventh_night.', c[0])), c[1:4])]
        else:
            malos.append('%s:%d tiene %d campos' % (f, n, len(c)))
            continue
        for k, v in filas:
            v = [x.replace('\\n', '\n') for x in v]
            if k in t:
                malos.append('repetida: ' + k)
            if not all(x.strip() for x in v):
                malos.append('vacía: ' + k)
            if len({(x.count('%s'), x.count('\n')) for x in v}) > 1:
                malos.append('no coinciden %s o los renglones: ' + k)
            for p in NOMBRES:
                if len({bool(re.search(r'\b%s\b' % p, x, re.I)) for x in v}) > 1:
                    malos.append('%s: %s no está en los tres idiomas' % (k, p))
            t[k] = v
os.makedirs(SALE, exist_ok=True)
for i, l in enumerate(IDIOMAS):
    with open(os.path.join(SALE, l + '.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump({k: v[i] for k, v in t.items()}, f, ensure_ascii=False, indent=1)
        f.write('\n')
js = """const H=require(process.argv[1]),fs=require('fs');const L=l=>Object.assign({},JSON.parse(fs.readFileSync(H.raiz+'/pack/kubejs/assets/apocalypse_story/lang/'+l+'.json')),JSON.parse(fs.readFileSync(H.raiz+'/pack/kubejs/assets/apocalypse_historia/lang/'+l+'.json')));
const f=new Set();for(const l of ['en_us','es_es','pt_br']){const T=L(l);H.orden.filter(i=>/^a\\d/.test(i)).forEach(i=>H.textosDe(H.pasos[i]).concat(H.pasos[i].papel?[H.pasos[i].papel+'.title']:[]).forEach(k=>{if(!T[k])f.add(l+' '+k)}))}console.log([...f].join('\\n'))"""
r = subprocess.run(['node', '-e', js, os.path.join(AQUI, 'carga.js')], capture_output=True, text=True, encoding='utf-8')
faltan = [x for x in r.stdout.split('\n') if x]
print('%d textos en tres idiomas' % len(t))
for m in malos + ['falta ' + x for x in faltan[:20]] + ([r.stderr] if r.stderr else []):
    print('MAL', m)
print('faltan %d' % len(faltan))
sys.exit(1 if malos or faltan or r.stderr else 0)
