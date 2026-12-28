"""A múmia do Rotten Creatures chama escaravelhos; o pack só tem zumbis e mutantes. A regra que os barra tem de vir antes das que deixam passar."""
import json, os, unittest
RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


class Mumia(unittest.TestCase):
    def setUp(self):
        with open(os.path.join(RAIZ, 'pack/config/incontrol/spawn.json'), encoding='utf-8') as f: self.regras = json.load(f)

    def test_escaravelho_barrado(self):
        r = self.regras[0]
        self.assertEqual((r.get('when'), r.get('mob'), r.get('result')), ('onjoin', ['rottencreatures:scarab'], 'deny'))

    def test_mumia_continua(self):
        negadas = [r for r in self.regras if r.get('result') == 'deny' and r.get('when') == 'onjoin' and 'rottencreatures:mummy' in r.get('mob', [])]
        self.assertEqual(negadas, [])
        self.assertTrue(any('rottencreatures:mummy' in r.get('mob', []) for r in self.regras if r.get('result') == 'default'))


if __name__ == '__main__': unittest.main()
