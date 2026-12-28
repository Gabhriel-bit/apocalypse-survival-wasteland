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
            self.assertEqual({b for q in nos(REGRAS[n].get('default_model_overrides', REGRAS[n].get('append_models'))) for b in q.get('blocks', [])}, ETIQUETA, n)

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
        for n in N.RALA:
            a = Image.open(os.path.join(N.TEX, f'rala{n}.png')).getchannel('A'); f = a.histogram()[0] / a.width / a.height; self.assertTrue(.01 < f < .08, (n, f))

    def test_a_neve_do_lado_e_quem_desenha(self):
        """a camada desenhada pelo mato sai mais clara no shader; o bloco só desenha quando nenhuma neve encosta de frente"""
        est = REGRAS['neve_estende']; self.assertEqual(est['targets'], ['minecraft:snow']); self.assertEqual(len(est['append_models']), 4)
        vistos = {b for q in nos(est) for b in q.get('blocks', [])}; self.assertLessEqual(set(N.PISO) | set(N.DUPLAS), vistos)
        for n in ('neve_no_piso', 'neve_no_mato', 'neve_no_mato_alto'):
            q = [q for q in nos(REGRAS[n]) if q.get('type') == 'not']; self.assertEqual(len(q), 1, n); self.assertEqual(sorted(q[0]['predicate']['offsets']), [[-1, 0, 0], [0, 0, -1], [0, 0, 1], [1, 0, 0]])
        alvos = [t for n in ('neve_no_piso', 'neve_no_mato') for t in REGRAS[n]['targets']]; self.assertEqual(sorted(alvos), sorted(N.PISO))

    def test_no_maximo_duas_camadas_por_casa_e_em_alturas_diferentes(self):
        """simula as 16 combinações de neve ao redor de um mato"""
        for i in range(16):
            neve = {d for k, d in enumerate(((1, 0), (-1, 0), (0, 1), (0, -1))) if i >> k & 1}; alt = []
            for f, m in zip(N.ESTENDE, REGRAS['neve_estende']['append_models']):
                (x, z), _ = N.ESTENDE[f]
                if (-x, -z) not in neve: continue
                if any((o[0] - x, o[2] - z) in neve for q in nos(m) if q.get('type') == 'not' for o in q['predicate']['offsets']): continue
                e = le(os.path.join(N.MOD, f'estende_{f}.json'))['elements'][0]; self.assertLess(2 - e['to'][1], .02); self.assertEqual((e['from'][0], e['from'][2]), (16 * x, 16 * z)); self.assertEqual(e['faces']['up']['uv'], [0, 0, 16, 16]); alt.append(e['to'][1])
            self.assertEqual(len(alt), len(set(alt))); self.assertLessEqual(len(alt), 2); self.assertEqual(bool(alt), bool(neve))

    def test_neve_ao_lado_de_neve_que_desceu_mostra_o_lado(self):
        """o jogo tira a face entre duas neves; sem estas o jogador vê através do chão"""
        for n in (1, 2, 3):
            L = REGRAS[f'neve_baixa_{n}']['append_models']; self.assertEqual(len(L), 4)
            for m in L:
                f = m['model'].split('_')[-2]; e = le(os.path.join(N.MOD, f'lado_{f}_{n}.json'))['elements'][0]; self.assertEqual((list(e['faces']), e['to'][1]), ([f], 2 * n)); self.assertNotIn('cullface', e['faces'][f])
                viz, desce, eu = m['conditions'][0]['predicates']; x, z = N.FRENTE[f]; self.assertEqual(viz['offset'], [x, 0, z]); self.assertEqual({tuple(q['offset']) for q in nos(desce) if 'offset' in q}, {(x, -1, z)})
                self.assertEqual({b for q in nos(desce) for b in q.get('blocks', [])}, ETIQUETA); self.assertEqual({tuple(q['offset']) for q in nos(eu) if 'offset' in q}, {(0, -1, 0)})


    def test_lados_nao_ficam_no_plano_do_bloco_de_baixo(self):
        """dois desenhos no mesmo plano piscam: a neve do entulho sai um pouco para fora, a saia da neve alta entra um pouco"""
        plano = lambda e, f: {'north': e['from'][2], 'south': e['to'][2], 'west': e['from'][0], 'east': e['to'][0]}[f]
        for m in ('monte_medio', 'monte_alto', 'saia'):
            for e in le(os.path.join(N.MOD, m + '.json'))['elements']:
                for f in set(e['faces']) & set(N.LADOS): self.assertGreater(min(plano(e, f) % 4, 4 - plano(e, f) % 4), .04, (m, f))


if __name__ == '__main__':
    unittest.main()
