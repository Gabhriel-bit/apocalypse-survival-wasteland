"""Gerar de novo o Round Assembler dá os mesmos arquivos que estão no pack: nenhum foi mexido à mão e o visual antigo não volta.

  python -m unittest test_round_assembler     (em testes/py)
"""
import importlib
import os
import struct
import sys
import tempfile
import unittest
import zlib

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TEX = os.path.join(RAIZ, 'pack', 'kubejs', 'assets', 'kubejs', 'textures')
sys.path.insert(0, os.path.join(RAIZ, 'scripts'))


def pixels(p):
    """tamanho e pixels de um PNG RGBA escrito pelo gerador (sem filtro). O arquivo em si muda com a versão do zlib"""
    with open(p, 'rb') as f:
        b = f.read()
    i, dados, tam = 8, b'', None
    while i < len(b):
        n, t = struct.unpack('>I4s', b[i:i + 8])
        if t == b'IHDR':
            tam = struct.unpack('>IIBBBBB', b[i + 8:i + 8 + n])
        if t == b'IDAT':
            dados += b[i + 8:i + 8 + n]
        i += 12 + n
    return tam, zlib.decompress(dados)


class RoundAssembler(unittest.TestCase):
    def test_texturas(self):
        m = importlib.import_module('gen_ammo_matrix_art')
        antes = m.TEX
        with tempfile.TemporaryDirectory() as d:
            m.TEX = d
            try:
                m.main()
            finally:
                m.TEX = antes
            feitos = [os.path.relpath(os.path.join(p, f), d) for p, _, fs in os.walk(d) for f in fs]
            self.assertEqual(len(feitos), 17)
            for f in feitos:
                with self.subTest(f):
                    if f.endswith('.png'):
                        self.assertEqual(pixels(os.path.join(d, f)), pixels(os.path.join(TEX, f)))
                    else:
                        with open(os.path.join(d, f), encoding='utf-8') as a, open(os.path.join(TEX, f), encoding='utf-8') as b:
                            self.assertEqual(a.read(), b.read())

    def test_maquina(self):
        m = importlib.import_module('gen_ammo_matrix_sm')
        antes, certo = m.OUT, m.OUT
        with tempfile.TemporaryDirectory() as d:
            m.OUT = os.path.join(d, 'a.sm')
            try:
                m.main()
                with open(m.OUT, 'rb') as a, open(certo, 'rb') as b:
                    self.assertEqual(a.read(), b.read())
            finally:
                m.OUT = antes

    def test_mundos_antigos(self):
        """o que a máquina guarda no mundo: nome, lugares e filtro de cada depósito. Mudar isto perde o que está dentro dela"""
        m = importlib.import_module('gen_ammo_matrix_sm')
        d = m.definition()
        self.assertEqual(d['id'], 'kubejs:ammo_matrix')
        self.assertEqual([(t['name'], t.get('slotSize'), t.get('slotLimit')) for t in d['machineSettings']['traitDefinitions']],
                         [('input', 9, 64), ('pattern', 1, 16), ('output', 1, 64), ('upgrade_speed', 1, 8), ('upgrade_energy', 1, 8), ('energy', None, None)])
        ids = [w['data']['id'] for w in m.ui()['children'] if w['data']['id']]
        # os upgrades antes do grid: o shift-clique segue esta ordem
        self.assertEqual(ids, ['ui:energy', 'ui:upgrade_speed_0', 'ui:upgrade_energy_0', 'ui:pattern_0']
                         + ['ui:input_%d' % i for i in range(9)] + ['ui:output_0', 'ui:progress_bar'])


if __name__ == '__main__':
    unittest.main()
