"""A lista do JEI fica escondida até a pessoa buscar, sem mexer no que cada um já escolheu."""
import configparser
import json
import os
import unittest

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
JEI = os.path.join(RAIZ, 'pack', 'config', 'jei')
CHAVE = 'jei.tooltip.ingredient.list.hidden.when.not.searching'


class Lista(unittest.TestCase):
    def test_escondida_ate_buscar_e_o_resto_como_no_mod(self):
        c = configparser.ConfigParser(); c.optionxform = str
        self.assertTrue(c.read(os.path.join(JEI, 'client', 'default', 'jei-client.ini'), encoding='utf-8'))
        self.assertEqual({s: dict(c[s]) for s in c.sections()}, {'ingredientList': {'hideIngredientsWhenNotSearching': 'true'}})     # overlaysEnabled = false apagaria também a caixa de busca

    def test_o_arquivo_de_cada_pessoa_nao_vai_no_pack(self):
        """config/jei/client/jei-client.ini é o que a pessoa mudou: se fosse no pack, cada atualização apagaria a escolha"""
        self.assertFalse(os.path.exists(os.path.join(JEI, 'client', 'jei-client.ini')))

    def test_o_aviso_esta_traduzido(self):
        for lang in ('es_es', 'pt_br'):
            with open(os.path.join(RAIZ, 'pack', 'kubejs', 'assets', 'jei', 'lang', lang + '.json'), encoding='utf-8') as f:
                self.assertTrue(json.load(f)[CHAVE], lang)


if __name__ == '__main__':
    unittest.main()
