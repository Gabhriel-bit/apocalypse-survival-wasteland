"""O desenho do Toby no folheto do vale: 47 pontinhos de giz e um lugar apagado, cada um no seu lugar."""
import importlib.util
import os
import re
import unittest

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
IMG = os.path.join(RAIZ, 'pack', 'kubejs', 'assets', 'apocalypse', 'textures', 'mapa', 'filas.png')

try:
    import numpy as np
    from PIL import Image
except ImportError:
    Image = None


@unittest.skipIf(Image is None, 'precisa de Pillow e numpy')
class Fila(unittest.TestCase):
    def setUp(self):
        sp = importlib.util.spec_from_file_location('fila', os.path.join(RAIZ, 'scripts', 'gen_mapa_fila.py')); self.g = importlib.util.module_from_spec(sp); sp.loader.exec_module(self.g)
        self.im = Image.open(IMG).convert('RGBA'); self.a = np.asarray(self.im).astype(float)

    def lugar(self, i, r=22):
        x, y = (round(v * 2) for v in self.g.LUGARES[i])
        return self.a[max(0, y - r):y + r, max(0, x - r):x + r], max(0, x - r), max(0, y - r)

    def test_sao_47_pontos_pequenos_no_lugar_de_cada_pessoa(self):
        self.assertEqual(self.im.size, (400, 248)); n = 0
        for i in range(48):
            p, x0, y0 = self.lugar(i); m = p[..., 3] > 110
            if not m.any():
                self.assertEqual((i // 8, i % 8), self.g.VAZIO); continue
            n += 1; y, x = np.nonzero(m); X, Y = (v * 2 for v in self.g.LUGARES[i])
            self.assertLess(abs(x.mean() + x0 - X), 4, i); self.assertLess(abs(y.mean() + y0 - Y), 4, i)
            self.assertLess(max(np.ptp(x), np.ptp(y)), 24, i); self.assertGreater(m.sum(), 60, i)
        self.assertEqual(n, 47)

    def test_o_lugar_vazio_e_um_borrao_fraco(self):
        p, _, _ = self.lugar(self.g.VAZIO[0] * 8 + self.g.VAZIO[1]); self.assertGreater(p[..., 3].max(), 40); self.assertLess(p[..., 3].max(), 110)

    def test_dois_gizes_e_a_borda_tem_a_cor_da_cera(self):
        # com a transparência escura, a borda filtrada vira um contorno preto
        self.assertGreater(self.a[..., :3].max(2).min(), 100)
        c = self.a[self.a[..., 3] > 110][:, :3]; d = np.stack([np.abs(c - k).max(1) for k in (self.g.VERMELHO, self.g.AZUL)]).min(0); self.assertLess(d.max(), 30)

    def test_a_imagem_sai_do_gerador(self):
        self.assertLessEqual(int(np.abs(np.asarray(self.g.desenha()).astype(int) - self.a).max()), 2)

    def test_no_pe_do_folheto_cabe_entre_o_texto_e_a_dobra(self):
        """visto no jogo: sem terra livre perto de Larkin ele vai para o pé, e a última coluna caía em cima da água"""
        with open(os.path.join(RAIZ, 'pack', 'kubejs', 'client_scripts', 'a_mapa_rotulos.js'), encoding='utf-8') as f:
            x, y, w, h = map(int, re.search(r'return me \|\| \[(\d+), (\d+), (\d+), (\d+)\]', f.read()).groups())
        self.assertLessEqual(x + w, 1840 // 4 - 4); self.assertLess(y + h, 1066)
        for i in ('en', 'es', 'pt'):
            t = np.asarray(Image.open(os.path.join(os.path.dirname(IMG), 'letras_0_%s.png' % i)).convert('RGBA'))[y:y + h, :1840 // 4, 3]
            self.assertGreater(x, np.nonzero((t > 40).any(0))[0].max() + 6, i)


if __name__ == '__main__':
    unittest.main()
