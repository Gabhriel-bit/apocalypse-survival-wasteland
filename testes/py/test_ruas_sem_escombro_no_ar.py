"""O Lost Cities tem um passo de ruínas que também corre nas ruas: em 75 % delas sorteia uma altura e, ali, põe entulho em cima de qualquer bloco que
não seja minecraft:air. O vazio das nossas peças era cave_air, que parece ar mas não conta como ar: sobrava uma camada de pedras flutuando sobre a rua.
Aqui se repete esse passo em cada peça, no pior caso, e se confere que nada fica sem apoio."""
import glob
import json
import os
import unittest

LC = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'pack', 'kubejs', 'data', 'apocalypse', 'lostcities')
PARECE_AR = {'minecraft:cave_air', 'minecraft:void_air', 'minecraft:structure_void', 'minecraft:light', 'minecraft:barrier'}
AR = 'minecraft:air'


def le(caminho):
    with open(caminho, encoding='utf-8') as f:
        return json.load(f)


def paletas():
    p = {}
    for n in ('streets_n', 'streets_c'):
        p['apocalypse:' + n] = {e['char']: [e['block']] if 'block' in e else [b['block'] for b in e['blocks']] for e in le(os.path.join(LC, 'palettes', n + '.json'))['palette']}
    return p


def colunas(p, pal):
    """{(x, z): [bloco por altura]} do jeito que o Lost Cities coloca a peça; None onde ele não mexe"""
    forca = any(m['key'] == 'forcedair' and m.get('boolean') for m in p.get('meta', []))
    o = {}
    for camada in p['slices']:
        for z, linha in enumerate(camada):
            for x, c in enumerate(linha):
                b = pal[c][0].split('[')[0] if c in pal else AR
                if b == 'minecraft:structure_void' and forca:
                    b = 'vazio de verdade'
                o.setdefault((x, z), []).append(None if b == AR else AR if b == 'vazio de verdade' else b)
    return o


def entulho_no_ar(p, pal):
    """alturas em que o entulho ficaria apoiado em algo que não se vê"""
    return [(x, y + 1, z) for (x, z), l in colunas(p, pal).items() for y, b in enumerate(l) if y > 0 and b in PARECE_AR]


def soltos(p):
    """blocos da peça que não chegam ao chão, nem em diagonal"""
    todos = {(x, y, z) for y, s in enumerate(p['slices']) for z, r in enumerate(s) for x, c in enumerate(r) if c not in ' ~'}
    ja = {q for q in todos if q[1] <= 1}
    fila = list(ja)
    while fila:
        x, y, z = fila.pop()
        for a in (-1, 0, 1):
            for b in (-1, 0, 1):
                for c in (-1, 0, 1):
                    q = (x + a, y + b, z + c)
                    if q in todos and q not in ja:
                        ja.add(q)
                        fila.append(q)
    return todos - ja


class RuasSemEntulhoNoAr(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pal = paletas()
        cls.pecas = [(os.path.basename(f), p) for f, p in ((f, le(f)) for f in sorted(glob.glob(os.path.join(LC, 'parts', 'street', '*.json')))) if p.get('refpalette') in cls.pal]

    def test_o_passo_de_ruinas_nao_deixa_entulho_flutuando(self):
        self.assertGreater(len(self.pecas), 300)
        for nome, p in self.pecas:
            self.assertEqual(entulho_no_ar(p, self.pal[p['refpalette']])[:3], [], nome)

    def test_nada_da_peca_fica_sem_apoio(self):
        for nome, p in self.pecas:
            self.assertEqual(sorted(soltos(p))[:3], [], nome)

    def test_a_simulacao_ve_o_defeito(self):
        ruim = {'slices': [['a'], ['~'], ['~']]}
        self.assertTrue(entulho_no_ar(ruim, {'a': ['minecraft:stone'], '~': ['minecraft:cave_air']}))
        self.assertTrue(entulho_no_ar(ruim, {'a': ['minecraft:stone'], '~': ['minecraft:structure_void']}))
        bom = dict(ruim, meta=[{'key': 'forcedair', 'boolean': True}])
        self.assertFalse(entulho_no_ar(bom, {'a': ['minecraft:stone'], '~': ['minecraft:structure_void']}))


if __name__ == '__main__':
    unittest.main()
