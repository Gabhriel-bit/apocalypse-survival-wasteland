"""O passo de ruínas do Lost Cities também passa pelas ruas: em uma de cada cinco colunas põe o entulho do prédio sorteado sobre a primeira
coisa que encontra, mesmo uma poça ou um parquímetro. A rua só conhece a paleta do estilo; o prédio soma a própria. Com a letra do entulho
na paleta do prédio, a rua não a encontra e o mod não põe nada; o prédio em ruínas continua com o entulho dele."""
import glob
import json
import os
import unittest

DADOS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'pack', 'kubejs', 'data')


def le(p):
    with open(p, encoding='utf-8') as f:
        return json.load(f)


def do_id(tipo, i):
    ns, n = i.split(':')
    return os.path.join(DADOS, ns, 'lostcities', tipo, n + '.json')


class RuasSemEntulhoSolto(unittest.TestCase):
    def test_o_entulho_de_cada_predio_sorteado_so_existe_na_paleta_dele(self):
        usa = set()
        for p in glob.glob(os.path.join(DADOS, '*', 'lostcities', 'citystyles', '*.json')):
            usa |= {b['value'] for b in le(p).get('selectors', {}).get('buildings') or []}
        self.assertGreaterEqual(len(usa), 8)
        geral = {'}'}               # a letra de sempre do entulho, que os estilos definem
        for p in glob.glob(os.path.join(DADOS, '*', 'lostcities', 'palettes', '**', '*.json'), recursive=True):
            geral |= {e['char'] for e in le(p)['palette']}
        for i in sorted(usa):
            p = do_id('buildings', i)
            self.assertTrue(os.path.exists(p), i + ' usa o arquivo do mod, com o entulho que cai nas ruas')
            d = le(p)
            self.assertNotIn(d['rubble'], geral, i)
            e = [q for q in d['palette']['palette'] if q['char'] == d['rubble']]
            self.assertEqual([q.get('frompalette') for q in e], ['}'], i + ': o prédio perderia o entulho')
            self.assertTrue(d['parts'], i)


if __name__ == '__main__':
    unittest.main()
