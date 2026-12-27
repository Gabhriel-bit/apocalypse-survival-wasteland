"""Clima: a chuva vale no servidor, a estação acompanha a horda e a frequência de chuva é a combinada."""
import os
import re
import tomllib
import unittest

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CFG = os.path.join(RAIZ, 'pack', 'config')
HORDA = 7                       # dias entre hordas (hordes-common.toml)
DURA = (12000 + 24000) / 2      # quanto dura uma chuva, em ticks, pela regra do jogo


def toml(*p):
    with open(os.path.join(CFG, *p), 'rb') as f:
        return tomllib.load(f)


class Clima(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.s = toml('sereneseasons', 'seasons.toml')

    def test_chuva_de_verdade(self):
        self.assertTrue(toml('Weather2', 'Misc.toml')['general']['overcastMode'])
        self.assertFalse(toml('Weather2', 'Storm.toml')['general']['preventServerThunderstorms'])

    def test_estacao_dura_tres_hordas(self):
        with open(os.path.join(CFG, 'hordes-common.toml'), encoding='utf-8') as f:
            self.assertEqual(int(re.search(r'hordeSpawnDays\s*=\s*(\d+)', f.read())[1]), HORDA)
        t = self.s['time_settings']
        self.assertEqual(t['sub_season_duration'] * 3, HORDA * 3)
        self.assertEqual((t['starting_sub_season'], t['day_duration']), (1, 24000))

    def test_doze_etapas_e_a_chuva_combinada(self):
        e = {p['season']: p for p in self.s['season_properties']}
        self.assertEqual(len(e), 12)
        for nome, p in e.items():
            menor, maior = p['min_rain_time'], p['max_rain_time']
            # o jogo sorteia de 12000 a 180000; acima do máximo da estação, o Serene Seasons sorteia de novo dentro dela
            fica = (maior - 12000) / 168000
            espera = fica * (12000 + maior) / 2 + (1 - fica) * (menor + maior) / 2
            quer = {'SPRING': 25, 'SUMMER': 25, 'AUTUMN': 16, 'WINTER': 43}[nome.split('_')[1]]
            self.assertAlmostEqual(100 * DURA / (DURA + espera), quer, delta=1, msg=nome)
            self.assertEqual(p['min_thunder_time'] == -1, 'WINTER' in nome, nome)

    def test_inverno_junta_neve(self):
        self.assertTrue(self.s['weather_settings']['generate_snow_ice'] and self.s['weather_settings']['change_weather_frequency'])


if __name__ == '__main__':
    unittest.main()
