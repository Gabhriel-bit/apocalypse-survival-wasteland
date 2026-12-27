"""Chapa pintada dos prédios, barcos e trailers: parede inteira não pode parecer recém-pintada."""
import glob
import json
import os
import re
import unittest

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
IE = os.path.join(RAIZ, 'pack', 'resourcepacks', 'Apocalypse Survival - World', 'assets', 'immersiveengineering')
CORES = ('white', 'yellow', 'orange', 'light_blue')
TETO = .56      # brilho médio de uma parede; a chapa do mod tinha entre 0,57 e 0,66

try:
    from PIL import Image
except ImportError:
    Image = None


def brilho(arquivo):
    im = Image.open(arquivo).convert('RGB').resize((1, 1), Image.BOX)
    r, g, b = im.getpixel((0, 0))
    return (.2126 * r + .7152 * g + .0722 * b) / 255


class ChapaPintada(unittest.TestCase):
    @unittest.skipUnless(Image, 'precisa do Pillow')
    def test_parede_inteira_nao_brilha(self):
        for c in CORES:
            f = os.path.join(IE, 'textures', 'block', 'metal', 'sheetmetal_%s.png' % c)
            self.assertLess(brilho(f), TETO, c)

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
