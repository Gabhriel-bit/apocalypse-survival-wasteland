"""Neve sem buracos: as regras do Fusion carregam, cobrem o mesmo que a etiqueta e nunca sobem em baú, porta ou móvel de busca."""
import glob
import json
import os
import pathlib
import sys
import unittest

R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(R, 'scripts'))
import gen_neve as N

A = os.path.join(R, 'pack', 'kubejs', 'assets', 'apocalypse')
le = lambda p: json.loads(pathlib.Path(p).read_text(encoding='utf-8'))
REGRAS = {os.path.basename(p)[:-5]: le(p) for p in glob.glob(os.path.join(N.REGRA, 'neve_*.json')) + [os.path.join(N.REGRA, 'arbusto_nevado.json')]}
ETIQUETA = {v if isinstance(v, str) else v['id'] for v in le(N.TAG)['values']}


def nos(x):
    if isinstance(x, dict):
        yield x
        for v in x.values(): yield from nos(v)
    elif isinstance(x, list):
        for v in x: yield from nos(v)


class Neve(unittest.TestCase):
    def test_fusion_so_olha_um_bloco_ao_redor(self):
        """um deslocamento maior que 1 derruba o arquivo inteiro na leitura"""
        for n, d in REGRAS.items():
            for q in nos(d):
                for o in q.get('offsets', []) + ([q['offset']] if 'offset' in q else []): self.assertLessEqual(max(map(abs, o)), 1, n)

    def test_modelos_e_texturas_existem(self):
        for n, d in REGRAS.items():
            M = [q['model'] for q in nos(d) if 'model' in q]; self.assertTrue(M, n)
            for m in M:
                p = os.path.join(A, 'models', *m.split(':')[1].split('/')) + '.json'; self.assertTrue(os.path.exists(p), m)
                for t in le(p)['textures'].values():
                    if t.startswith('apocalypse:'): self.assertTrue(os.path.exists(os.path.join(A, 'textures', *t.split(':')[1].split('/')) + '.png'), t)

    def test_onde_a_neve_pousa_o_desenho_desce(self):
        """bloco na etiqueta e sem regra deixaria a neve flutuando; regra sem etiqueta nunca seria usada"""
        for n in ('neve_baixa_1', 'neve_baixa_2', 'neve_baixa_3', 'neve_alta'):
            self.assertEqual({b for q in nos(REGRAS[n]) for b in q.get('blocks', [])}, ETIQUETA, n)

    def test_todas_as_camadas_tem_regra(self):
        c = []
        for n in ('neve_baixa_1', 'neve_baixa_2', 'neve_baixa_3', 'neve_alta'):
            v = REGRAS[n]['targets'][0]['properties']['layers']; c += v if isinstance(v, list) else [v]
        self.assertEqual(sorted(c), list('1234567'))

    def test_bau_porta_e_movel_ficam_de_fora(self):
        alvos = ETIQUETA | {t if isinstance(t, str) else t['block'] for d in REGRAS.values() for t in d['targets']}
        for b in alvos:
            for ruim in ('chest', 'barrel', 'door', 'shulker', 'furnace', 'cabinet', 'locker', 'shelf', 'fridge', 'crate', 'searched', 'bed'): self.assertNotIn(ruim, b)

    def test_escada_igual_a_do_jogo(self):
        """giros do blockstate do jogo: em 0 graus, reta = leste; canto de fora = sudeste; canto de dentro = tudo menos noroeste"""
        gira = lambda q, g: gira({(8 - z, x) for x, z in q}, g - 90) if g else frozenset(q)
        reta, fora, dentro = {(8, 0), (8, 8)}, {(8, 8)}, {(8, 0), (8, 8), (0, 8)}
        for f, g in (('east', 0), ('south', 90), ('west', 180), ('north', 270)):
            e = (g + 270) % 360
            for s, q, y in (('straight', reta, g), ('outer_right', fora, g), ('outer_left', fora, e), ('inner_right', dentro, g), ('inner_left', dentro, e)):
                self.assertEqual(N.quartos(f, s), gira(q, y), (f, s))

    def test_neve_rala_deixa_ver_o_que_ha_embaixo(self):
        from PIL import Image
        for n, lo, hi in (('neve_rala', .1, .25), ('neve_funda', .02, .1)):
            a = Image.open(os.path.join(N.TEX, n + '.png')).getchannel('A'); f = a.histogram()[0] / a.width / a.height; self.assertTrue(lo < f < hi, (n, f))


if __name__ == '__main__':
    unittest.main()
