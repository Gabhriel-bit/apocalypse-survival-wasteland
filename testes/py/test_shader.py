"""O perfil do shader: cada opção aparece uma vez só (a repetida some sem aviso), e a luz da sombra de dia fica acima do padrão."""
import glob
import os
import unittest

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'pack', 'shaderpacks')


class Shader(unittest.TestCase):
    def setUp(self):
        with open(glob.glob(os.path.join(RAIZ, 'ComplementaryUnbound_*.zip.txt'))[0], encoding='utf8') as f:
            self.linhas = [l.strip() for l in f if l.strip() and not l.startswith('#')]

    def test_cada_opcao_uma_vez(self):
        nomes = [l.split('=')[0] for l in self.linhas]
        self.assertEqual(sorted(nomes), sorted(set(nomes)))

    def test_sombra_de_dia_acima_do_padrao(self):
        d = dict(l.split('=') for l in self.linhas)
        self.assertGreater(int(d['AMBIENT_MULT']), 100)      # 100 é o padrão: interiores e sombra quase pretos de dia


if __name__ == '__main__':
    unittest.main()
