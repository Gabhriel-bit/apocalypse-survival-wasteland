"""Telas de personagem, extras, atributos e estatísticas em lona: medidas, píxeis inteiros, leitura do texto e fim da ferrugem."""
import os
import re
import unittest

import numpy as np
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GUI = os.path.join(RAIZ, 'pack', 'kubejs', 'assets', 'kubejs', 'textures', 'gui')
JS = os.path.join(RAIZ, 'pack', 'kubejs', 'client_scripts')
FOLHAS = {'classes_fundo_1': (636, 452), 'classes_fundo_2': (636, 452), 'atributos_fundo': (636, 452), 'classes_icones': (1024, 512),
          'estatisticas_fundo': (580, 424), 'estatisticas_icones': (256, 128)}


def abre(n):
    return np.asarray(Image.open(os.path.join(GUI, n + '.png')).convert('RGBA')).astype(float)


def luz(c):
    c = np.asarray(c, float) / 255
    c = np.where(c <= .03928, c / 12.92, ((c + .055) / 1.055) ** 2.4)
    return c @ [.2126, .7152, .0722]


def contraste(texto, fundo):
    """O texto é claro: conta o ponto mais claro do fundo."""
    return (luz(texto) + .05) / (luz(fundo).max() + .05)


def cores(arq):
    with open(os.path.join(JS, arq), encoding='utf-8') as f:
        s = f.read()
    return s, {k: tuple(int(v[i:i + 2], 16) for i in (2, 4, 6)) for k, v in re.findall(r'(\w+): 0x([0-9A-F]{8})', s)}


class TelasDeLona(unittest.TestCase):
    def test_medidas_nao_mudam(self):
        for n, (w, h) in FOLHAS.items():
            self.assertEqual(abre(n).shape[:2], (h, w), n)

    def test_um_pixel_de_desenho_por_pixel_de_tela(self):
        for n in FOLHAS:
            a = abre(n)
            self.assertTrue(np.array_equal(a, np.repeat(np.repeat(a[::2, ::2], 2, 0), 2, 1)), n)

    def test_fundos_sem_ferrugem(self):
        for n in ('classes_fundo_1', 'classes_fundo_2', 'atributos_fundo', 'estatisticas_fundo'):
            a = abre(n)
            self.assertLess((a[..., 0] - a[..., 1]).max(), 20, n)

    def test_texto_se_le(self):
        _, c = cores('classes.js')
        _, e = cores('estatisticas.js')
        f1, f2, est, ico = abre('classes_fundo_1'), abre('classes_fundo_2'), abre('estatisticas_fundo'), abre('classes_icones')
        casos = {'título': (c['titulo'], f1[12:34, 20:300]), 'ficha': (c['texto'], f1[60:380, 250:600]), 'nota': (c['fraco'], f1[60:380, 250:600]),
                 'pontos': (c['titulo'], f2[414:438, 20:230]), 'ajuda': (e['fraco'], est[324:392, 18:158]), 'lista': (e['nome'], est[60:380, 190:540]),
                 'botão': (c['texto'], ico[10:22, 410:560]), 'botão com o mouse': (c['titulo'], ico[42:54, 410:560])}
        for n, (t, f) in casos.items():
            self.assertGreater(contraste(t, f[..., :3]), 3, n)

    def test_scripts_sem_as_cores_velhas(self):
        for arq in ('classes.js', 'estatisticas.js'):
            s, _ = cores(arq)
            for velha in ('86401C', 'F08222', 'C06024', '684228', 'FFC890'):
                self.assertNotIn(velha, s, arq)


if __name__ == '__main__':
    unittest.main()
