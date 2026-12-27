"""Larkin e os lugares impressos no mapa não podem sumir numa cratera sorteada pelo Lost Cities."""
import json
import os
import unittest

PACK = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'pack')


def le(*p):
    with open(os.path.join(PACK, *p), encoding='utf-8') as f:
        return json.load(f)


class SemCrateras(unittest.TestCase):
    def test_explosao_grande_desligada_no_perfil(self):
        # raio de 15 a 40 blocos: apagava prédios inteiros do mapa e cortava as avenidas
        self.assertEqual(le('config', 'lostcities', 'profiles', 'apocalipse.json')['explosions']['explosionChance'], 0)

    def test_larkin_e_os_povoados_sem_explosao_nenhuma(self):
        # o Lost Cities multiplica a explosão pela chance do estilo de onde ela nasce; sem a chave, vale sempre
        for n in ('larkin_center', 'larkin_suburb'):
            self.assertEqual(le('kubejs', 'data', 'apocalypse', 'lostcities', 'citystyles', n + '.json').get('explosionchance'), 0, n)


if __name__ == '__main__':
    unittest.main()
