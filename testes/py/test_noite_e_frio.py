"""Noite de lua clara e frio de estar molhado pela metade (decisão do dono do pack)."""
import glob
import os
import re
import unittest

PACK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'pack')


def le(*p):
    with open(os.path.join(PACK, *p), encoding='utf8') as f:
        return f.read()


class NoiteEFrio(unittest.TestCase):
    def setUp(self):
        with open(glob.glob(os.path.join(PACK, 'shaderpacks', 'ComplementaryUnbound_*.zip.txt'))[0], encoding='utf8') as f:
            linhas = [l.strip() for l in f if l.strip() and not l.startswith('#')]
        self.nomes = [l.split('=')[0] for l in linhas]
        self.d = dict(l.split('=') for l in linhas)

    def test_opcoes_da_noite_uma_vez_so(self):
        for n in ('LIGHT_NIGHT_I', 'MOON_PHASE_INF_LIGHT', 'MOON_PHASE_FULL', 'MOON_PHASE_PARTIAL', 'MOON_PHASE_DARK'):
            self.assertEqual(self.nomes.count(n), 1, n)      # a repetida some sem aviso

    def test_lua_cheia_clareia_e_lua_nova_fica_como_era(self):
        self.assertEqual(self.d['MOON_PHASE_INF_LIGHT'], 'true')
        luz = {f: float(self.d['LIGHT_NIGHT_I']) * float(self.d['MOON_PHASE_' + f]) for f in ('FULL', 'PARTIAL', 'DARK')}
        self.assertAlmostEqual(luz['DARK'], 0.85, delta=0.05)      # 0,85 era a luz de todas as noites
        self.assertGreater(luz['PARTIAL'], luz['DARK'])
        self.assertGreater(luz['FULL'], luz['PARTIAL'])

    def test_molhado_esfria_cinco_graus(self):
        t = le('config', 'legendarysurvivaloverhaul', 'legendarysurvivaloverhaul-common.toml')
        self.assertEqual(re.findall(r'"Wetness Modifier" = (\S+)', t), ['-5.0'])


if __name__ == '__main__':
    unittest.main()
