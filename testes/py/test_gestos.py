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
        self.assertEqual(usados, set(CLIPES))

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
        for nome in ('search', 'bandage_loop'):
            self.assertTrue(CLIPES[nome]['loop'], nome)

    def test_so_com_player_animator(self):
        for s in (CLIENTE, SERVIDOR):
            self.assertIn("Platform.isLoaded('playeranimator')", s)
        self.assertIn('if (!GJS_LIGADO', SERVIDOR)

    def test_mesmo_canal(self):
        self.assertIn("dataReceived('apoc_gesto'", CLIENTE)
        self.assertIn("sendData('apoc_gesto'", SERVIDOR)


if __name__ == '__main__':
    unittest.main()
