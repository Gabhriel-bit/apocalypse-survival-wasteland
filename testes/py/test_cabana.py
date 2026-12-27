"""Cabana abandonada do Simple Hearts: o Eternal Heart é raro e o resto do baú não traz comida, remédio, bala nem arma.

  python testes/py/test_cabana.py
"""
import json
import os
import unittest

DADOS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'pack', 'kubejs', 'data')
CHANCE = 10      # em cem baús


def le(*p):
    with open(os.path.join(DADOS, *p), encoding='utf-8') as f:
        return json.load(f)


class Cabana(unittest.TestCase):
    def test_coracao_raro_e_nada_que_mude_os_totais(self):
        ps = le('simple_hearts', 'loot_tables', 'blocks', 'abandoned_shack_loot.json')['pools']
        cor, *resto = ps[0]['entries']
        self.assertEqual((cor['name'], cor['weight'], sum(e['weight'] for e in ps[0]['entries']), ps[0]['rolls']), ('simple_hearts:eternal_heart', CHANCE, 100, 1))
        self.assertEqual(json.dumps(ps).count('eternal_heart'), 1)
        for e in resto:
            grupo = e['name'].split('grupo_')[1]
            self.assertIn(grupo, ('abrigo', 'vajilla', 'trapo', 'luz'))
            self.assertTrue(le('apocalypse', 'loot_tables', 'registro', 'grupo_%s.json' % grupo)['pools'])


if __name__ == '__main__':
    unittest.main()
