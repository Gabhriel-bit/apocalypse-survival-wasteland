"""O Minecraft sorteia lagos de lava depois que a cidade já está pronta: caíam na avenida e queimavam os prédios."""
import json
import os
import unittest

PASTA = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'pack', 'kubejs', 'data', 'minecraft', 'worldgen', 'placed_feature')


def regras(nome):
    with open(os.path.join(PASTA, nome + '.json'), encoding='utf-8') as f:
        return {p['type'].split(':')[1]: p for p in json.load(f)['placement']}


class SemLavaNaCidade(unittest.TestCase):
    def test_nenhum_lago_na_superficie(self):
        self.assertEqual(regras('lake_lava_surface')['count']['count'], 0)

    def test_lago_de_caverna_fica_abaixo_dos_poroes(self):
        # o porão mais fundo das cidades desce até y 53, e o lago ocupa 8 blocos de altura
        a = regras('lake_lava_underground')['height_range']['height']
        self.assertEqual((a['min_inclusive']['absolute'], a['max_inclusive']['absolute']), (0, 40))


if __name__ == '__main__':
    unittest.main()
