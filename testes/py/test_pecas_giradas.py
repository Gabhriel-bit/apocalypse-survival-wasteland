"""Os blocos do pack não giram o facing com `place template`: cada tipo de molde que os leva precisa de um molde por giro, em dia, e valle_ruta.js tem de saber quais são."""
import gzip
import os
import re
import sys
import unittest

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(RAIZ, 'scripts'))
import gen_pecas_giradas as g  # noqa: E402

LADO = [b'north', b'east', b'south', b'west']


class PecasGiradas(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.quer = g.moldes()

    def test_todos_existem_e_estao_em_dia(self):
        self.assertGreater(len(self.quer), 100)
        velhos = [os.path.basename(f) for f, b in self.quer.items() if not os.path.isfile(f) or gzip.decompress(open(f, 'rb').read()) != b]
        self.assertEqual(velhos, [], 'rode scripts/gen_pecas_giradas.py')

    def test_so_muda_o_lado_de_cada_bloco(self):
        for f, b in self.quer.items():
            if not f.endswith('_g3.nbt'):
                continue
            reto = gzip.decompress(open(f.replace('_g3', ''), 'rb').read())
            self.assertEqual([LADO[(LADO.index(v) + 3) % 4] for _, v in g.facings(reto)], [v for _, v in g.facings(b)], f)
            self.assertEqual(g.gira(b, 1), reto, f)

    def test_o_script_sabe_os_tipos(self):
        s = open(os.path.join(RAIZ, 'pack/kubejs/server_scripts/valle_ruta.js'), encoding='utf-8').read()
        r = re.compile(re.search(r'var VR_GIRADOS = /(.*)/\n', s)[1].replace('\\/', '/'))
        for d in g.PASTAS:
            for n in os.listdir(os.path.join(RAIZ, 'pack/kubejs/data/apocalypse/structures', d)):
                if re.search(r'_g[123]\.nbt$', n):
                    continue
                f = os.path.join(RAIZ, 'pack/kubejs/data/apocalypse/structures', d, n[:-4] + '_g1.nbt')
                self.assertEqual(bool(r.match(d + '/' + n[:-4])), os.path.isfile(f), d + '/' + n)


if __name__ == '__main__':
    unittest.main()
