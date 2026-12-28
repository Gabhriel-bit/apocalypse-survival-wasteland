"""Nomes dos chefes do Apotheosis (pack/config/apotheosis/names.cfg): gente de Larkin, sem piadas, sem títulos medievais e sem repetir ninguém da história."""
import os
import re
import unittest

RAIZ = os.environ.get('APOC_RAIZ') or os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PIADAS = ['Morbius', 'Dragonborn', 'Son of Herobrine', 'AC Rizzlord', 'Burger Chef', 'Ninja', 'Mr. President', 'Senpai', 'Cheese', 'Doominator', 'Alien', 'WhatTheDrunk',
          'Lord', 'Lady', 'Sir', 'Duke', 'Duchess', 'Dame', 'Count', 'Viscount', 'Earl', 'Knight', 'Bishop', 'Warrior', 'Ogre', 'Overseer', 'Godly', 'Magical', 'Mythical', 'Legendary']
HISTORIA = ['June', 'Walter', 'Rosa', 'Dennis', 'Carol', 'Paul', 'Joan', 'Nadine', 'Lonnie', 'Stan', 'Hal', 'Wes', 'Ellery', 'Don', 'Ana', 'Arlo', 'Aren', 'Reese', 'Odell', 'Boyle', 'Dunn',
            'Sayre', 'Kovalik', 'Lund', 'Pickering', 'Cutler', 'Deegan', 'Adler', 'Harrow', 'Haddad', 'Vitale', 'Ostrow', 'Tillery', 'Reyes', 'Kessinger', 'Ashe', 'Osborne', 'Burns', 'Vandermark']


class NomesDosChefes(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with open(os.path.join(RAIZ, 'pack', 'config', 'apotheosis', 'names.cfg'), encoding='utf-8') as f:
            cls.texto = f.read()
        cls.listas = {k.strip('"'): [x.strip() for x in v.split('\n') if x.strip()] for k, v in re.findall(r'S:("[^"]+"|\w+) <\n(.*?) *>', cls.texto, re.S)}

    def test_as_quatro_listas(self):
        self.assertEqual(set(self.listas), {'Names', 'Name Parts', 'Prefixes', 'Suffixes'})
        self.assertEqual(self.listas['Name Parts'], [])      # com pedaços, 1 de cada 5 sairia inventado
        self.assertGreaterEqual(len(self.listas['Names']), 200)
        self.assertGreaterEqual(len(self.listas['Suffixes']), 70)

    def test_nada_repetido_nem_com_sinais(self):
        for k, l in self.listas.items():
            self.assertEqual(len(l), len(set(l)), k)
            for x in l:
                self.assertRegex(x, r'^[A-Z][a-z]+( [A-Z][a-z]+)?$', k)

    def test_sem_piadas_nem_titulos_medievais(self):
        for k in ('Names', 'Prefixes', 'Suffixes'):
            self.assertEqual([x for x in self.listas[k] if x in PIADAS or any(p in x for p in PIADAS if ' ' in p)], [], k)

    def test_ninguem_da_historia(self):
        self.assertEqual([x for x in self.listas['Names'] if x in HISTORIA], [])


if __name__ == '__main__':
    unittest.main()
