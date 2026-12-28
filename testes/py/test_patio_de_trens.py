"""O pátio de trens de Larkin: as duas vias principais atravessam a peça inteira, continuam nas mesmas colunas da peça de via do lado, e toda curva do Create tem as duas pontas."""
import json
import os
import re
import unittest

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'pack', 'kubejs')
LC = os.path.join(RAIZ, 'data', 'apocalypse', 'lostcities')


def le(pasta, nome):
    with open(os.path.join(LC, pasta, nome.split(':')[-1] + '.json'), encoding='utf8') as f:
        return json.load(f)


def blocos(peca):
    """{(x, y, z): (bloco, tag)} da peça montada, com y = 0 no nível da rua"""
    m, r = le('multibuildings', peca), {}
    for cx, linha in enumerate(m['buildings']):
        for cz, nome in enumerate(linha):
            for p in le('buildings', nome)['parts']:
                piso = int(p['range'].split(',')[0])
                if p['part'].endswith(':vacio'):
                    continue
                q = le('parts', p['part'])
                pal = {c['char']: (c['block'], c.get('tag')) for c in le('palettes', q['refpalette'])['palette'] if 'block' in c}
                for y, fatia in enumerate(q['slices']):
                    for z, l in enumerate(fatia):
                        for x, c in enumerate(l):
                            if c != ' ':
                                r[cx * 16 + x, piso * 6 + y, cz * 16 + z] = pal[c]
    return r


class Patio(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.b = blocos('larkin_patio')
        cls.vias = {n: blocos('larkin_via_' + n) for n in ('0_2', '1_2', '2_2', '3_2')}

    def test_as_duas_vias_principais_atravessam_a_peca(self):
        for x in (96, 102):
            falta = [z for z in range(112) if not self.b.get((x, 1, z), ('',))[0].startswith('create:track')]
            self.assertEqual(falta, [], x)

    def test_toda_curva_tem_as_duas_pontas(self):
        # em texto (SNBT), com o tipo de cada número: pelo JSON o Lost Cities guarda 0.0 como byte e o Create lê a curva toda em zero
        def vai(tag):
            return [tuple(int(b) - int(a) for a, b in zip(p[:3], p[3:])) for p in re.findall(r'Positions:\[\{X:(-?\d+),Y:(-?\d+),Z:(-?\d+)\},\{X:(-?\d+),Y:(-?\d+),Z:(-?\d+)\}\]', tag)]
        n = 0
        for (x, y, z), (bloco, tag) in self.b.items():
            if not bloco.startswith('create:track') or not tag:
                continue
            self.assertIsInstance(tag, str)
            self.assertIn('turn=true', bloco)
            for v in re.findall(r'V:\[([^\]]*)\]', tag):
                self.assertRegex(v, r'^-?[\d.]+d,-?[\d.]+d,-?[\d.]+d$')
            for d in vai(tag):
                outra = self.b[x + d[0], y + d[1], z + d[2]]
                self.assertTrue(outra[0].startswith('create:track'))
                self.assertIn(tuple(-v for v in d), vai(outra[1]))
                n += 1
        self.assertGreaterEqual(n, 12)

    def test_vagoes_em_cima_da_via(self):
        # nas peças de via: cada vagão é de verdade, e debaixo dele a via está inteira
        for n, b in self.vias.items():
            for x in (32, 38):
                carro = {z for (a, y, z), v in b.items() if a in (x - 1, x + 1) and y == 2 and v[0].startswith('apocalypse:rolling_stock')}
                self.assertTrue(carro, (n, x))
                self.assertEqual([z for z in sorted(carro) if not b.get((x, 1, z), ('',))[0].startswith('create:track')], [], (n, x))
        self.assertEqual({k: v for b in self.vias.values() for k, v in b.items() if 'polished_blackstone' in v[0]}, {})   # as rodas dos vagões antigos, de blocos

    def test_cada_vagao_tem_modelo_e_registro(self):
        with open(os.path.join(RAIZ, 'startup_scripts', 'patio_de_trens.js'), encoding='utf8') as f:
            novos = {l.split("'")[1] for l in f if l.startswith("  c('")}
        A = os.path.join(RAIZ, 'assets', 'apocalypse')
        for bloco in sorted({v[0] for b in [self.b, *self.vias.values()] for v in b.values() if v[0].startswith('apocalypse:')}):
            nome, _, est = bloco.split(':')[1].rstrip(']').partition('[')
            f = os.path.join(A, 'blockstates', nome + '.json')
            if nome in novos:
                self.assertTrue(os.path.isfile(f), nome)
            if not os.path.isfile(f):
                continue
            with open(f, encoding='utf8') as q:
                d = json.load(q)
            if 'variants' not in d or 'part=' not in est:
                continue
            quer = set(est.split(','))
            v = [m for k, m in d['variants'].items() if set(k.split(',')) <= quer]
            self.assertTrue(v, bloco)
            m = (v[0] if isinstance(v[0], dict) else v[0][0])['model'].split(':')[1]
            self.assertTrue(os.path.isfile(os.path.join(A, 'models', m + '.json')), bloco)


if __name__ == '__main__':
    unittest.main()
