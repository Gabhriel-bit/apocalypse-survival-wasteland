"""A lista do JEI fica escondida até a pessoa buscar (quem esconde é o Chloride) e o aviso da engrenagem sai no idioma dela."""
import json
import os
import re
import unittest

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PACK = os.path.join(RAIZ, 'pack')
# as linhas do aviso da engrenagem, vistas em inglês no jogo
CHAVES = ['jei.tooltip.' + k for k in ('ingredient.list.hidden.when.not.searching', 'ingredient.list.show.always.hotkey', 'config.open.quick', 'config.open.full', 'config.open.full.direct')]


class Lista(unittest.TestCase):
    def test_escondida_ate_buscar(self):
        with open(os.path.join(PACK, 'config', 'chloride-client.toml'), encoding='utf-8') as f:
            self.assertRegex(f.read(), re.compile(r'^\s*hideJREMI = true\s*$', re.M))

    def test_uma_chave_so(self):
        """o JEI tem uma opção igual: ligada também, quem quisesse a lista de volta teria de achar as duas"""
        for p in ('jei-client.ini', os.path.join('default', 'jei-client.ini')):
            self.assertFalse(os.path.exists(os.path.join(PACK, 'config', 'jei', 'client', p)), p)

    def test_o_aviso_esta_traduzido(self):
        for lang in ('es_es', 'pt_br'):
            with open(os.path.join(PACK, 'kubejs', 'assets', 'jei', 'lang', lang + '.json'), encoding='utf-8') as f:
                m = json.load(f)
            for k in CHAVES:
                self.assertTrue(m.get(k), lang + ': ' + k)
            self.assertEqual(m[CHAVES[1]].count('%s'), 1)


if __name__ == '__main__':
    unittest.main()
