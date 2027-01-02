"""Comprueba, sin abrir el juego, que cada persona y cada marca puesta dentro de un edificio provisorio tenga piso y lugar, y ninguna jaula de monstruos cerca:
python -I scripts/historia/obras.py CARPETA_DE_MODS     (los .jar solo se leen)
"""
import glob
import gzip
import io
import json
import os
import struct
import subprocess
import sys
import zipfile

AQUI = os.path.dirname(os.path.abspath(__file__))
JS = "const H=require(process.argv[1]),r=[];for(const l of Object.values(H.lugares)){if(!l.obra)continue;const p=[];for(const m of Object.values(H.marcas))if(m.lugar==l.id)p.push([m.id,m.en_obra||m.en||null,0]);" \
     "for(const q of Object.values(H.personas))q.esta.forEach(e=>{if(e.lugar==l.id)p.push([q.id,e.en_obra||e.en||null,1])});r.push({id:l.id,obra:l.obra,p})}console.log(JSON.stringify(r))"
BLANDO = ('air', 'vine', 'carpet', 'torch', 'lever', 'button', 'door', 'sign', 'fern', 'void', 'pressure', 'rail')


def lee(b):
    try:
        b = gzip.decompress(b)
    except OSError:
        pass
    f = io.BytesIO(b)

    def r(q):
        return struct.unpack('>' + q, f.read(struct.calcsize(q)))[0]

    def st():
        return f.read(r('H')).decode('utf-8', 'replace')

    def v(t):
        if t < 7:
            return r(' bhiqfd'[t])
        if t in (7, 11, 12):
            return f.seek(r('i') * {7: 1, 11: 4, 12: 8}[t], 1)
        if t == 8:
            return st()
        if t == 9:
            k, n = r('b'), r('i')
            return [v(k) for _ in range(n)]
        d = {}
        while True:
            k = r('b')
            if k == 0:
                return d
            nm = st()
            d[nm] = v(k)
    r('b'), st()
    return v(10)


def main():
    lug = json.loads(subprocess.run(['node', '-e', JS, os.path.join(AQUI, 'carga.js')], capture_output=True, text=True, check=True).stdout.strip().split('\n')[-1])
    jars, mal = {}, 0
    for j in glob.glob(sys.argv[1] + '/*.jar'):
        z = zipfile.ZipFile(j)
        for n in z.namelist():
            p = n.split('/')
            if len(p) > 3 and p[0] == 'data' and p[2] == 'structures' and n.endswith('.nbt'):
                jars[p[1] + ':' + '/'.join(p[3:])[:-4]] = (z, n)
    for l in lug:
        for i, o in enumerate(l['obra']):
            if o['de'] not in jars:
                mal += 1
                print('FALLA %s: no existe %s' % (l['id'], o['de']))
                continue
            z, n = jars[o['de']]
            d = lee(z.read(n))
            if [d['size'][0], d['size'][2]] != o['mide']:
                mal += 1
                print('FALLA %s: %s mide %s' % (l['id'], o['de'], d['size']))
            if i:
                continue
            g = {tuple(b['pos']): d['palette'][b['state']]['Name'].split(':')[1] for b in d['blocks']}

            jaulas = [p for p, b in g.items() if 'spawner' in b]

            def pasa(x, y, zz):
                b = g.get((x, y, zz), 'air')
                return b != 'grass_block' and any(k in b for k in BLANDO)
            for k, en, persona in l['p']:
                if en is None:
                    t = 'sin sitio dentro del edificio'
                else:
                    x, y, zz = en[:3]
                    if y < 0:         # al aire libre: nada encima, y que el terreno no quede tapado
                        t = '' if all(pasa(x, h, zz) for h in range(1, d['size'][1])) else 'tapado por ' + str([g[(x, h, zz)] for h in range(1, d['size'][1]) if not pasa(x, h, zz)][:3])
                    elif len(en) > 3:
                        t = '' if not pasa(x, y, zz) and pasa(x, y + 1, zz) else 'no hay mesa: ' + g.get((x, y, zz), 'air')
                    else:
                        t = 'ocupado por ' + g[(x, y, zz)] if not pasa(x, y, zz) else 'sin piso' if persona and pasa(x, y - 1, zz) else 'techo bajo' if persona and not pasa(x, y + 1, zz) else ''
                if en and not t:
                    cerca = min([((p[0] - en[0]) ** 2 + (p[2] - en[2]) ** 2) ** .5 for p in jaulas], default=99)
                    t = 'a %d bloques de una jaula de monstruos' % cerca if cerca < 19 else ''
                mal += bool(t)
                print('%s %s: %s %s %s' % ('FALLA' if t else 'OK   ', l['id'], k, en, t))
    print('%d fallas' % mal)
    return 1 if mal else 0


if __name__ == '__main__':
    sys.exit(main())
