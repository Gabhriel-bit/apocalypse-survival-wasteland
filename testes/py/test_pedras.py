"""As pedras de cor do Create e do TFMG: tom de pedra, cada uma reconhecível, todas as variantes redesenhadas e o que está guardado sai do gerador."""
import colorsys
import itertools
import os
import sys
import unittest

from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(RAIZ, 'scripts'))
import gen_pedras as g      # noqa: E402

PASTAS = ('natural', 'cut', 'polished', 'slab', 'brick', 'small_brick', 'cap', 'layered', 'pillar')
FOLHA = {'cap': 128, 'layered': 32, 'pillar': 64}      # casas de 16 na folha que o Create usa para juntar vizinhos


def pixels(m):
    b = m.convert('RGB').tobytes()
    return [tuple(b[i:i + 3]) for i in range(0, len(b), 3)]


def lab(c):
    r = [v / 255 / 12.92 if v / 255 <= .04045 else ((v / 255 + .055) / 1.055) ** 2.4 for v in c]
    x, y, z = (.4124 * r[0] + .3576 * r[1] + .1805 * r[2]) / .95047, .2126 * r[0] + .7152 * r[1] + .0722 * r[2], (.0193 * r[0] + .1192 * r[1] + .9505 * r[2]) / 1.08883
    x, y, z = (t ** (1 / 3) if t > .008856 else 7.787 * t + 16 / 116 for t in (x, y, z))
    return 116 * y - 16, 500 * (x - y), 200 * (y - z)


class Pedras(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.t = g.tudo()

    def test_guardado_e_o_que_o_gerador_faz(self):
        ruins = [c for c, m in self.t.items() if not os.path.exists(os.path.join(RAIZ, 'pack', c)) or Image.open(os.path.join(RAIZ, 'pack', c)).convert('RGB').tobytes() != m.tobytes()]
        self.assertEqual(ruins, [], 'rode python scripts/gen_pedras.py')

    def test_todas_as_variantes(self):
        self.assertEqual(len(self.t), 75)
        for p, (mod, _) in g.PEDRAS.items():
            d = 'kubejs/assets/%s/textures/block/palettes/stone_types/' % mod
            for v in PASTAS:
                nome = [p + '_%d' % i for i in range(4)] if v == 'natural' else [p + '_cut' + ('' if v == 'cut' else '_' + v)]
                for n in nome:
                    self.assertEqual(self.t[d + v + '/' + n + '.png'].size, (16, 16))
            for v, lado in FOLHA.items():
                self.assertEqual(self.t['%s%s/%s_cut_%s_connected.png' % (d, v, p, v)].size, (lado, lado))

    def test_tom_de_pedra(self):
        """a pedra mais viva do Minecraft no terreno é o granito, com saturação perto de 0,3; as antigas iam de 0,38 a 0,72"""
        for c, m in self.t.items():
            s = [colorsys.rgb_to_hsv(*[v / 255 for v in q])[1] for q in pixels(m)]
            self.assertLess(sum(s) / len(s), 0.37, c)

    def test_cada_pedra_se_distingue(self):
        cor = {}
        for p in g.PEDRAS:
            q = [x for c, m in self.t.items() if '/natural/' + p in c for x in pixels(m)]
            cor[p] = lab([sum(x[i] for x in q) / len(q) for i in range(3)])
        for a, b in itertools.combinations(cor, 2):
            self.assertGreater(sum((x - y) ** 2 for x, y in zip(cor[a], cor[b])) ** .5, 9, a + ' e ' + b)

    def test_as_quatro_naturais_tem_a_mesma_luz(self):
        for p in g.PEDRAS:
            luz = [sum(map(sum, pixels(m))) / 768 for c, m in self.t.items() if '/natural/' + p in c]
            self.assertLess(max(luz) - min(luz), 9, p)

    def test_as_quatro_naturais_emendam_entre_si(self):
        """o jogo mistura as quatro. Compara faixas de 3 pixels, que é o que se vê de longe: entre dois blocos o salto de luz não passa de 1,5 vez o de dentro"""
        for p in g.PEDRAS:
            v = []
            for c, m in self.t.items():
                if '/natural/' + p in c:
                    q = [sum(x) / 3 for x in pixels(m)]
                    v.append([q[i:i + 16] for i in range(0, 256, 16)])
            for lado, w in (('lado', v), ('cima', [[list(l) for l in zip(*a)] for a in v])):
                faixa = lambda l, x: sum(l[x:x + 3]) / 3
                dentro = [abs(faixa(l, x) - faixa(l, x + 3)) for a in w for l in a for x in range(11)]
                borda = [abs(faixa(a[y], 13) - faixa(b[y], 0)) for a in w for b in w if a is not b for y in range(16)]
                self.assertLess(sum(borda) / len(borda) / (sum(dentro) / len(dentro)), 1.5, p + ' de ' + lado)

    def test_moldura_so_onde_acaba_o_conjunto(self):
        for p in g.PEDRAS:
            for faz, cheio in ((g.tampa, g.oito(54)), (g.camadas, g.dois(1)), (g.pilar, g.quatro(6))):
                so, junto = (faz(p, g.sorte(p, faz.__name__), {**g.NADA, **c}).imagem(p) for c in (g.NADA, cheio))
                self.assertNotEqual(so.tobytes(), junto.tobytes(), faz.__name__)
        meio = pixels(g.tampa('ochrum', g.sorte('ochrum', 'tampa'), {**g.NADA, **g.oito(54)}).imagem('ochrum'))
        self.assertLess(len(set(meio)), 4, 'a casa do meio do topo não tem moldura')


if __name__ == '__main__':
    unittest.main()
