"""Prédios: poste é poste, não cerca do Minecraft; e as cinco cidades não têm a mesma parede."""
import collections
import glob
import json
import os
import re
import unittest

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
KJ = os.path.join(RAIZ, 'pack', 'kubejs')
LC = os.path.join(KJ, 'data', 'apocalypse', 'lostcities')
REGIOES = ('haven', 'mills', 'landing', 'gap', 'ridge')


def pasta(tipo):
    r = {}
    for p in glob.glob(os.path.join(LC, tipo, '*.json')):
        with open(p, encoding='utf-8') as f:
            r['apocalypse:' + os.path.basename(p)[:-5]] = json.load(f)
    return r


class ParedesEPostes(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.multi, cls.predio, cls.parte, cls.paleta = (pasta(t) for t in ('multibuildings', 'buildings', 'parts', 'palettes'))
        cls.letra = {n: {e['char']: e.get('block', '') for e in p['palette']} for n, p in cls.paleta.items()}

    def blocos(self, multi):
        """{(x, y, z): bloco} do prédio inteiro, como o mod resolve: primeiro a paleta da parte, depois a do prédio"""
        r = {}
        for cx, linha in enumerate(self.multi[multi]['buildings']):
            for cz, b in enumerate(linha):
                p = self.predio[b]
                for q in p['parts']:
                    a = int(q['range'].split(',')[0])
                    t = self.parte[q['part']]
                    m = {**self.letra.get(p['refpalette'], {}), **self.letra.get(t.get('refpalette'), {})}
                    for y, fatia in enumerate(t['slices']):
                        for z, l in enumerate(fatia):
                            for x, c in enumerate(l):
                                if c != ' ':
                                    r[cx * 16 + x, a * 6 + y, cz * 16 + z] = m[c]
        return r

    def test_nenhum_poste_e_cerca(self):
        """dois de cerca, um em cima do outro e sem nada do lado, é um poste"""
        for n in self.multi:
            g = self.blocos(n)
            cerca = {k for k, b in g.items() if re.match(r'minecraft:\w+_fence\[', b)}
            solta = [k for k in cerca if (k[0], k[1] + 1, k[2]) in cerca and not re.search('(north|south|east|west)=true', g[k])]
            self.assertEqual([], solta[:3], n)

    def test_braco_e_isolador_presos_ao_poste(self):
        for n in self.multi:
            g = self.blocos(n)
            for (x, y, z), b in g.items():
                if b.startswith('immersiveengineering:treated_wallmount'):
                    self.assertTrue(any('treated_post' in g.get((x + i, y, z + j), '') for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))), (n, x, y, z))

    def test_toda_letra_tem_bloco(self):
        """uma letra sem bloco para o jogo com erro ao gerar o chunk"""
        for r in REGIOES:
            self.assertEqual(set(self.letra['apocalypse:paredes_haven']), set(self.letra['apocalypse:paredes_' + r]), r)
        for n in self.multi:
            self.blocos(n)

    def test_as_cinco_cidades_tem_paredes_diferentes(self):
        base = [n for n in self.multi if n.startswith('apocalypse:pueblo_') and n.replace('pueblo_', 'mills_') in self.multi]
        self.assertGreater(len(base), 12)
        tot = {}
        for r in REGIOES:
            c = tot[r] = collections.Counter()
            for n in base:
                m = n if r == 'haven' else n.replace('pueblo_', r + '_')
                for i, l in enumerate(self.multi[m]['buildings']):
                    for j, b in enumerate(l):
                        self.assertEqual(self.predio[b]['parts'], self.predio[self.multi[n]['buildings'][i][j]]['parts'])
                        self.assertEqual('apocalypse:paredes_' + r, self.predio[b]['refpalette'])
                        p = self.letra['apocalypse:paredes_' + r]
                        for q in self.predio[b]['parts']:
                            t = self.parte[q['part']]
                            de = self.letra.get(t.get('refpalette'), {})
                            c.update(p[x].split('[')[0] for f in t['slices'] for s in f for x in s if x != ' ' and x in p and x not in de)
        for i, a in enumerate(REGIOES):
            for b in REGIOES[i + 1:]:
                s = sum(min(tot[a][k] / sum(tot[a].values()), tot[b][k] / sum(tot[b].values())) for k in tot[a])
                self.assertLess(s, .45, (a, b))


if __name__ == '__main__':
    unittest.main()
