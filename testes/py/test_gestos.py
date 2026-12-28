"""Gestos do jogador: cada nome usado nos scripts existe no JSON, e o JSON usa só ossos e formato que o Player Animator lê."""
import json
import re
import unittest
from pathlib import Path

K = Path(__file__).resolve().parents[2] / 'pack' / 'kubejs'
CLIPES = json.loads((K / 'assets/apocalypse/player_animation/gestos.json').read_text(encoding='utf-8'))['animations']
CLIENTE = (K / 'client_scripts/gestos_jogador.js').read_text(encoding='utf-8')
SERVIDOR = (K / 'server_scripts/gestos_jogador.js').read_text(encoding='utf-8')
OSSOS = {'head', 'torso', 'body', 'right_arm', 'left_arm', 'right_leg', 'left_leg', 'right_item', 'left_item'}


class Gestos(unittest.TestCase):
    def test_nomes_usados_existem(self):
        usados = set(re.findall(r"'(bandage_\w+|open_door|search)'", CLIENTE + SERVIDOR))
        lista = re.search(r'GJS_TRABALHO = \{([^}]*)\}', SERVIDOR).group(1)
        usados |= {'work_' + n for n in re.findall(r'(\w+):', lista)}
        self.assertEqual(usados, set(CLIPES))

    def test_uma_por_ferramenta(self):
        mao = (K / 'startup_scripts/herramienta_mano.js').read_text(encoding='utf-8')
        periodo = {n: int(v) for n, v in re.findall(r'(\w+): (\d+)', re.search(r'HER_PERIODO = \{([^}]*)\}', mao).group(1))}
        for nome, ms in periodo.items():
            c = CLIPES['work_' + nome]
            self.assertTrue(c['loop'], nome)
            voltas = c['animation_length'] * 1000 / ms
            self.assertGreater(voltas, 1.9, nome)                       # várias repetições por volta: não parece máquina

    def test_ossos_e_chaves(self):
        for nome, c in CLIPES.items():
            self.assertLessEqual(set(c['bones']), OSSOS, nome)
            for osso, canais in c['bones'].items():
                for canal, chaves in canais.items():
                    if not isinstance(chaves, dict) or 'vector' in chaves:
                        continue
                    for t, v in chaves.items():
                        self.assertLessEqual(float(t), c['animation_length'] + 1e-3, (nome, osso, canal))
                        self.assertIn('vector', v, (nome, osso, canal, t))     # lista solta fica em degraus

    def test_ciclos(self):
        for nome in ['search', 'bandage_loop'] + [n for n in CLIPES if n.startswith('work_')]:
            self.assertTrue(CLIPES[nome]['loop'], nome)
            for osso, canais in CLIPES[nome]['bones'].items():              # a volta começa onde termina
                for canal, chaves in canais.items():
                    v = [chaves[t]['vector'] for t in sorted(chaves, key=float)]
                    for a, b in zip(v[0], v[-1]):
                        self.assertAlmostEqual((a - b + 180) % 360, 180, delta=0.01, msg=(nome, osso, canal))

    def test_so_com_player_animator(self):
        for s in (CLIENTE, SERVIDOR):
            self.assertIn("Platform.isLoaded('playeranimator')", s)
        self.assertIn('if (!GJS_LIGADO', SERVIDOR)

    def test_mesmo_canal(self):
        self.assertIn("dataReceived('apoc_gesto'", CLIENTE)
        self.assertIn("sendData('apoc_gesto'", SERVIDOR)

    def test_itens_na_frente(self):
        """Lanterna, rádio e medidores são segurados na frente do corpo (Not Enough Animations)."""
        c = json.loads((K.parent / 'config/notenoughanimations.json').read_text(encoding='utf-8'))
        cinto = (K / 'startup_scripts/cinturon.js').read_text(encoding='utf-8')
        for item in ('kubejs:flashlight', 'mekanism:geiger_counter', 'nolandoapocalypse:radio', 'legendarysurvivaloverhaul:thermometer'):
            self.assertIn(item, c['holdingItems'])
            self.assertIn(item, cinto)


if __name__ == '__main__':
    unittest.main()
