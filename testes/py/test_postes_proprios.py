"""Nenhuma peça de rua usa cerca de madeira do Minecraft como poste ou galho: o pack tem os seus postes e árvores secas."""
import glob
import json
import os
import re
import unittest

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
CIDADE = os.path.join(RAIZ, 'pack', 'kubejs', 'data', 'apocalypse', 'lostcities')
CERCA = re.compile(r'^minecraft:(dark_oak|spruce)_fence\b|^minecraft:stripped_dark_oak_log\b')


def ler(f):
    with open(f, encoding='utf8') as a:
        return json.load(a)


class PostesProprios(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pecas = []
        paletas = {}
        for f in sorted(glob.glob(os.path.join(CIDADE, 'parts', 'street', '*.json'))):
            d = ler(f)
            n = d['refpalette'].split(':')[1]
            if n not in paletas:
                paletas[n] = {e['char']: e.get('block', '') for e in ler(os.path.join(CIDADE, 'palettes', n + '.json'))['palette']}
            cls.pecas.append((os.path.basename(f), {(x, y, z): paletas[n].get(c, '') for y, capa in enumerate(d['slices'])
                                                    for z, fila in enumerate(capa) for x, c in enumerate(fila)}))

    def test_sem_cerca_de_madeira(self):
        self.assertGreater(len(self.pecas), 300)
        mal = {n for n, g in self.pecas for b in g.values() if CERCA.match(b)}
        self.assertEqual(sorted(mal), [])

    def test_isolador_tem_poste(self):
        """Cada isolador fica sobre um braço, e cada braço encosta num poste."""
        for n, g in self.pecas:
            for (x, y, z), b in g.items():
                if b.startswith('immersiveengineering:connector_lv'):
                    self.assertIn('wallmount', g.get((x, y - 1, z), ''), (n, x, y, z))
                if b.startswith('immersiveengineering:treated_wallmount'):
                    lado = [g.get((x + i, y, z + j), '') for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))]
                    self.assertTrue(any('post' in q for q in lado), (n, x, y, z))


if __name__ == '__main__':
    unittest.main()
