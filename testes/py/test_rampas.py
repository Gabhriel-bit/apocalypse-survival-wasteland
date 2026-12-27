"""As rampas e as pontes das ruas têm o mesmo asfalto do resto: eram de ardósia profunda, no meio da avenida."""
import json
import os
import unittest

LCMT = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'pack', 'kubejs', 'data', 'lcmt', 'lostcities')


def le(*p):
    with open(os.path.join(LCMT, *p), encoding='utf-8') as f:
        return json.load(f)


def comum(blocos):
    """o bloco que ocupa mais lugares: o Lost Cities enche 128 casas, na ordem da lista"""
    resta, n = 128, {}
    for b in blocos:
        k = min(resta, b['random'])
        n[b['block']] = n.get(b['block'], 0) + k
        resta -= k
    m = max(n, key=n.get)
    return m, n[m] / 128


class Rampas(unittest.TestCase):
    def test_avenida(self):
        p = {e['char']: e for e in le('palettes', 'streets_large.json')['palette']}
        # as partes do mod usam todas estas letras; faltando uma, o chunk não gera
        self.assertEqual(set(p), set('SsOTAaBbjPQVkmn'))
        self.assertNotIn('deepslate', json.dumps(p))
        self.assertEqual(comum(p['S']['blocks'])[0], 'minecraft:gray_concrete')
        self.assertGreater(comum(p['S']['blocks'])[1], .8)
        self.assertEqual(comum(p['s']['blocks'])[0], 'tfmg:asphalt_slab[type=bottom,waterlogged=false]')

    def test_rua_estreita(self):
        cheio, laje = (le('variants', n + '.json')['blocks'] for n in ('small_street_bricks', 'small_street_bricks_slab'))
        self.assertEqual(comum(cheio)[0], 'minecraft:gray_concrete')
        self.assertGreater(comum(cheio)[1], .8)
        self.assertEqual(comum(laje)[0], 'tfmg:asphalt_slab[type=bottom,waterlogged=false]')


if __name__ == '__main__':
    unittest.main()
