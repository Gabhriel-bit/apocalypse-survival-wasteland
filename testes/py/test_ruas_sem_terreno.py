"""O Lost Cities baixa o terreno até um bloco acima da rua e conta com a peça para tirar o resto. O vazio das nossas peças não tirava nada, e
manchas de grama cobriam o asfalto."""
import glob
import json
import os
import unittest

LC = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'pack', 'kubejs', 'data', 'apocalypse', 'lostcities')


def le(caminho):
    with open(caminho, encoding='utf-8') as f:
        return json.load(f)


class RuasSemTerreno(unittest.TestCase):
    def test_o_vazio_da_rua_apaga_o_que_estava_ali(self):
        # structure_void só vira ar de verdade com a marca forcedair na peça; "air" o Lost Cities pula, e cave_air deixa entulho flutuando
        for n in ('streets_n', 'streets_c'):
            self.assertIn({'char': '~', 'block': 'minecraft:structure_void'}, le(os.path.join(LC, 'palettes', n + '.json'))['palette'], n)

    def test_pecas(self):
        achadas = 0
        for f in glob.glob(os.path.join(LC, 'parts', 'street', '*.json')):
            p = le(f)
            if p.get('refpalette') not in ('apocalypse:streets_n', 'apocalypse:streets_c'):
                continue
            achadas += 1
            nome = os.path.basename(f)
            # no chão, o vazio abriria um buraco ao lado da calçada: ali vai o espaço, que não mexe em nada
            self.assertNotIn('~', ''.join(p['slices'][0]), nome)
            self.assertGreaterEqual(len(p['slices']), 2, nome)
            self.assertIn({'key': 'forcedair', 'boolean': True}, p.get('meta', []), nome)
        self.assertGreater(achadas, 300)


if __name__ == '__main__':
    unittest.main()
