"""Telas de mods desenhadas de novo (scripts/gen_telas_*.py), sem o jogo.

  python -m unittest discover -s testes/py

Com os jars dos mods em APOC_JARS também confere se cada espaço de item ficou no lugar em que o mod põe o item.
"""
import glob
import io
import os
import sys
import unittest
import zipfile

try:
    import numpy as np
    from PIL import Image
except ImportError:
    raise unittest.SkipTest('precisa de numpy e Pillow')

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SAI = os.path.join(RAIZ, 'pack', 'resourcepacks', 'Apocalypse Survival - Interface', 'assets')
OUTRAS = ('player_inventory.png', 'decoration_table.png')      # estas vêm do gen_interface.py
JARS = os.environ.get('APOC_JARS', '')
MODS = {'ae2': ('appliedenergistics2-forge-*', 'ExtendedAE-*', 'ae2wtlib-*'), 'create': ('create-1.20.1-*',), 'tacz': ('tacz-forge-*',),
        'sophisticatedstorage': ('sophisticatedstorage-*',), 'doomsday_decoration': ('doomsday_decoration-*',), 'radiotowers': ('radiotowers-*',)}
NOVAS = sorted(f for m in MODS for f in glob.glob(os.path.join(SAI, m, 'textures', '**', '*.png'), recursive=True) if not f.endswith(OUTRAS))
CINZA_VAZIO = 0x8B8B8B      # fundo de um espaço de item nas telas do jogo
ICONES = {('create/textures/gui/curiosities.png', 22, 155)}      # mesmo cinza, mas é um desenho e não um espaço


def abre(f):
    return np.asarray(Image.open(f).convert('RGBA')).astype(int)


def espacos(a):
    """cantos dos quadrados de 16x16 da cor de um espaço vazio, com moldura em volta"""
    c = (a[..., 0] << 16 | a[..., 1] << 8 | a[..., 2]) == CINZA_VAZIO
    c &= a[..., 3] > 200
    s = np.pad(c.astype(int).cumsum(0).cumsum(1), ((1, 0), (1, 0)))
    cheio = s[16:, 16:] - s[:-16, 16:] - s[16:, :-16] + s[:-16, :-16] == 256
    r = []
    for y, x in np.argwhere(cheio):
        if 0 < y and 0 < x and x + 16 < c.shape[1] and y + 16 < c.shape[0] and not (c[y - 1, x:x + 16].any() or c[y:y + 16, x - 1].any() or c[y + 16, x:x + 16].any() or c[y:y + 16, x + 16].any()):
            r.append((int(x), int(y)))
    return r


class Telas(unittest.TestCase):
    maxDiff = None

    def test_todas_estao_aqui(self):
        self.assertEqual(len(NOVAS), 85)

    def test_nenhuma_volta_ao_cinza_de_fabrica(self):
        ruins = []
        for f in NOVAS:
            a = abre(f)
            p = a[a[..., 3] > 200][:, :3]
            claro = ((p.max(1) - p.min(1) < 12) & (p.mean(1) > 170)).mean() if len(p) else 0
            if claro > .02:
                ruins.append((os.path.relpath(f, SAI), round(float(claro), 2)))
        self.assertEqual(ruins, [])

    @unittest.skipUnless(JARS, 'sem APOC_JARS')
    def test_espacos_no_lugar_do_mod(self):
        original = {}
        for ns, nomes in MODS.items():
            for n in nomes:
                for j in glob.glob(os.path.join(JARS, n + '.jar')):
                    original.setdefault(ns, []).append(zipfile.ZipFile(j))
        ruins, vistos = [], 0
        for f in NOVAS:
            rel = os.path.relpath(f, SAI).replace(os.sep, '/')
            z = [z for z in original.get(rel.split('/')[0], ()) if 'assets/' + rel in z.namelist()]
            self.assertTrue(z, 'o mod não tem mais a textura ' + rel)
            velha, nova = abre(io.BytesIO(z[0].read('assets/' + rel))), abre(f)
            k = nova.shape[1] / velha.shape[1]
            if abs(nova.shape[0] / velha.shape[0] - k) > 1e-6 or (k != int(k)):
                ruins.append((rel, 'proporção', velha.shape[:2], nova.shape[:2]))
                continue
            k = int(k)
            for x, y in espacos(velha):
                if (rel, x, y) in ICONES:
                    continue
                vistos += 1
                m = nova[y * k:(y + 16) * k, x * k:(x + 16) * k]
                luz = m[..., :3].mean(-1)
                # por dentro, escuro e liso; logo à direita e embaixo, a borda clara. Um pixel de diferença para qualquer lado falha
                dir_ = nova[y * k:(y + 16) * k, (x + 16) * k, :3].mean()
                baixo = nova[(y + 16) * k, x * k:(x + 16) * k, :3].mean()
                if m[..., 3].min() < 200 or luz.max() - luz.min() > 28 or min(dir_, baixo) < luz.mean() + 25:
                    ruins.append((rel, x, y, round(float(luz.mean())), round(float(dir_)), round(float(baixo))))
        self.assertEqual(ruins, [])
        self.assertGreater(vistos, 1000)
        print('%d espaços no lugar' % vistos, file=sys.stderr)


if __name__ == '__main__':
    unittest.main()
