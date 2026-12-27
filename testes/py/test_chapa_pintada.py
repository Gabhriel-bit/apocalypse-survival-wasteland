"""Chapa pintada dos prédios, barcos e trailers: parede inteira não pode parecer recém-pintada."""
import glob
import json
import os
import re
import unittest

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
IE = os.path.join(RAIZ, 'pack', 'resourcepacks', 'Apocalypse Survival - World', 'assets', 'immersiveengineering')
CORES = ('white', 'yellow', 'orange', 'light_blue')
TETO, COR = .56, .63      # norma visual do pack: 0,56 de brilho e 0,63 de saturação. A chapa do mod tem entre 0,57 e 0,66 de brilho

try:
    from PIL import Image
except ImportError:
    Image = None


def mede(im):
    """(brilho, saturação) médios. Brilho é o canal mais alto de cada pixel, a conta da norma: com a luminância, a chapa amarela, a laranja e a azul do mod também passavam. Sem reduzir a imagem, que mistura as cores"""
    im = im.convert('RGB')
    cores = im.getcolors(im.width * im.height)
    n = sum(q for q, _ in cores)
    return sum(q * max(c) for q, c in cores) / n / 255, sum(q * (max(c) - min(c)) / max(max(c), 1) for q, c in cores) / n


class ChapaPintada(unittest.TestCase):
    @unittest.skipUnless(Image, 'precisa do Pillow')
    def test_parede_inteira_nao_brilha(self):
        for c in CORES:
            b, s = mede(Image.open(os.path.join(IE, 'textures', 'block', 'metal', 'sheetmetal_%s.png' % c)))
            self.assertLessEqual(b, TETO, c)
            self.assertLessEqual(s, COR, c)

    @unittest.skipUnless(Image, 'precisa do Pillow')
    def test_a_conta_ve_uma_cor_viva(self):
        """regressão: amarelo e laranja vivos passavam pela luminância"""
        for cor in ((158, 124, 52), (150, 88, 48)):
            b, s = mede(Image.new('RGB', (2, 2), cor))
            self.assertTrue(b > TETO or s > COR, cor)
        self.assertEqual((1, 1), mede(Image.new('RGB', (2, 2), (255, 128, 0))))

    def test_lamina_continua(self):
        # sem o modelo do Fusion a lâmina de 6 x 6 blocos sai espremida em cada bloco
        for c in CORES:
            with open(os.path.join(IE, 'textures', 'block', 'metal', 'sheetmetal_%s.png.mcmeta' % c), encoding='utf-8') as f:
                self.assertEqual({'type': 'continuous', 'rows': 6, 'columns': 6}, json.load(f)['fusion'])
            nomes = ['sheetmetal_colored_' + c] + ['slab_sheetmetal_colored_%s_%s' % (c, q) for q in ('bottom', 'top', 'double')]
            for n in nomes:
                with open(os.path.join(IE, 'models', 'block', n + '.json'), encoding='utf-8') as f:
                    m = json.load(f)
                self.assertEqual(('fusion:model', {'immersiveengineering:block/metal/sheetmetal_' + c}), (m['loader'], set(m['textures'].values())), n)

    def test_cor_limpa_nova_nao_entra(self):
        """as outras chapas claras do mod continuam sem desenho gasto: não servem para parede de cidade"""
        limpas = re.compile(r'immersiveengineering:(slab_)?sheetmetal_colored_(lime)\b')
        for f in glob.glob(os.path.join(RAIZ, 'pack', 'kubejs', 'data', '*', 'lostcities', 'palettes', '*.json')):
            with open(f, encoding='utf-8') as a:
                self.assertIsNone(limpas.search(a.read()), os.path.basename(f))


if __name__ == '__main__':
    unittest.main()
