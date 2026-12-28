"""Nenhum infectado chama Phantom nem Guardian para montar: as duas chances do Improved Mobs ficam em zero."""
import os
import re
import unittest

RAIZ = os.environ.get('APOC_RAIZ') or os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


class Montarias(unittest.TestCase):
    def test_as_duas_chances_em_zero(self):
        with open(os.path.join(RAIZ, 'pack', 'config', 'improvedmobs', 'common.toml'), encoding='utf-8') as f:
            s = f.read()
        achadas = dict(re.findall(r'(?m)^\s*"((?:Guardian|Phantom) Chance)" = (\S+)$', s))
        self.assertEqual({k: float(v) for k, v in achadas.items()}, {'Guardian Chance': 0.0, 'Phantom Chance': 0.0})


if __name__ == '__main__':
    unittest.main()
