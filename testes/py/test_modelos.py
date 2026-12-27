"""Barrido estático: todo modelo, textura e som citado pelos arquivos do pack existe no pack, num mod ou no jogo base.

Só confere o que o pack traz (kubejs/assets e os resource packs dele). O que os mods trazem é visto dentro do jogo, pelo passo
"faltantes" da regressão visual. Precisa de tools/jarcache e do cliente em test/client-main; sem eles a prova é pulada.
  python testes/py/test_modelos.py --mods     lista também as referências quebradas dentro dos mods
"""
import glob
import json
import os
import re
import sys
import unittest
import zipfile

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PACK = os.path.join(os.environ.get('APOC_RAIZ') or RAIZ, 'pack')
JARS = os.path.join(RAIZ, 'tools', 'jarcache')
BASE = os.path.join(RAIZ, 'test', 'client-main', 'versions', '1.20.1', '1.20.1.jar')
EMBUTIDOS = re.compile(r'^(minecraft:)?builtin/|^(minecraft:)?missingno$')


def solto(t):
    """JSON do jogo aceita comentário e vírgula sobrando"""
    t = re.sub(r'"(?:\\.|[^"\\])*"|//[^\n]*|/\*.*?\*/', lambda m: m[0] if m[0][0] == '"' else '', t, flags=re.S)
    return json.loads(re.sub(r',(\s*[}\]])', r'\1', t), strict=False)


def nome(ref, padrao='minecraft'):
    return ref.split(':', 1) if ':' in ref else [padrao, ref]


def refs(caminho, d):
    """[(arquivo que precisa existir, citação)] de um blockstate, modelo ou sounds.json"""
    r = []
    m = re.match(r'assets/([^/]+)/(blockstates|models|sounds\.json)', caminho)
    if not m or not isinstance(d, dict):
        return r

    def modelo(x):
        if isinstance(x, str) and not EMBUTIDOS.match(x) and '#' not in x:
            ns, p = nome(x)
            r.append(('assets/%s/models/%s.json' % (ns, p), x))
    if m[2] == 'blockstates':
        def anda(o):
            if isinstance(o, dict):
                if isinstance(o.get('model'), str):
                    modelo(o['model'])
                for v in o.values():
                    anda(v)
            elif isinstance(o, list):
                for v in o:
                    anda(v)
        anda(d)
    elif m[2] == 'models':
        if 'loader' not in d or 'parent' in d:
            modelo(d.get('parent'))
        for v in (d.get('textures') or {}).values() if isinstance(d.get('textures'), dict) else ():
            v = v.get('sprite') if isinstance(v, dict) else v
            if isinstance(v, str) and v and not v.startswith('#') and not EMBUTIDOS.match(v):
                ns, p = nome(v)
                r.append(('assets/%s/textures/%s.png' % (ns, p), v))
        for o in d.get('overrides') or ():
            modelo(o.get('model'))
    else:
        for ev in d.values():
            for s in ev.get('sounds', ()) if isinstance(ev, dict) else ():
                if isinstance(s, dict) and s.get('type') == 'event':
                    continue
                ns, p = nome(s['name'] if isinstance(s, dict) else s)
                r.append(('assets/%s/sounds/%s.ogg' % (ns, p), '%s:%s' % (ns, p)))
    return r


def do_pack():
    """caminho no jogo -> arquivo, dos assets do pack"""
    r = {}
    for base in [os.path.join(PACK, 'kubejs')] + glob.glob(os.path.join(PACK, 'resourcepacks', '*', '')):
        for p in glob.glob(os.path.join(base, 'assets', '**', '*'), recursive=True):
            if os.path.isfile(p):
                r[os.path.relpath(p, base).replace(os.sep, '/')] = p
    return r


def dos_jars():
    """(tudo o que existe nos jars, {jar: zip aberto})"""
    tudo, zips = set(), {}
    for j in sorted(glob.glob(os.path.join(JARS, '*.jar')) + glob.glob(os.path.join(JARS, '*.zip'))) + [BASE]:
        z = zipfile.ZipFile(j)
        zips[os.path.basename(j)] = z
        tudo.update(n for n in z.namelist() if n.startswith('assets/'))
        # bibliotecas embutidas (jarJar)
        for n in z.namelist():
            if n.startswith('META-INF/jarjar/') and n.endswith('.jar'):
                import io
                tudo.update(k for k in zipfile.ZipFile(io.BytesIO(z.read(n))).namelist() if k.startswith('assets/'))
    # os sons do jogo base não vêm no jar: ficam no índice de assets
    for i in glob.glob(os.path.join(RAIZ, 'test', 'client-main', 'assets', 'indexes', '*.json')):
        tudo.update('assets/' + k for k in json.load(open(i, encoding='utf-8'))['objects'])
    return tudo, zips


@unittest.skipUnless(os.path.isfile(BASE) and glob.glob(os.path.join(JARS, '*.jar')), 'sem tools/jarcache ou test/client-main')
class Modelos(unittest.TestCase):
    def test_o_pack_nao_cita_modelo_textura_ou_som_que_nao_existe(self):
        meus = do_pack()
        tudo = dos_jars()[0] | set(meus)
        ruins, vistos = [], 0
        for c, p in meus.items():
            if not c.endswith('.json'):
                continue
            for alvo, cit in refs(c, solto(open(p, encoding='utf-8-sig').read())):
                vistos += 1
                if alvo not in tudo:
                    ruins.append('%s cita %s' % (c, cit))
        self.assertGreater(vistos, 50)
        self.assertEqual(ruins, [])


def mods():
    tudo, zips = dos_jars()
    tudo |= set(do_pack())
    for j, z in zips.items():
        ruins = {}
        for n in z.namelist():
            if re.match(r'assets/[^/]+/(blockstates/.*|models/.*|sounds)\.json$', n):
                try:
                    for alvo, cit in refs(n, solto(z.read(n).decode('utf-8-sig'))):
                        if alvo not in tudo:
                            ruins.setdefault(cit, n)
                except (ValueError, KeyError, AttributeError, TypeError) as e:
                    ruins.setdefault('arquivo ilegível: %s' % e, n)
        if ruins:
            print('%s: %d' % (j, len(ruins)))
            for c, n in ruins.items():
                print('   ', c, '<-', n)


if __name__ == '__main__':
    mods() if '--mods' in sys.argv else unittest.main()
