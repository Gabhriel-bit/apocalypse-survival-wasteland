"""Uma cerca ou grade sozinha aparece como poste; ligada a outra, continua exatamente como no jogo."""
import itertools
import json
import os
import re
import unittest

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
RECURSOS = os.path.join(RAIZ, 'pack', 'resourcepacks', 'Apocalypse Survival - World', 'assets')
LADOS = ('north', 'east', 'south', 'west')
MADEIRAS = ('oak', 'spruce', 'birch', 'jungle', 'acacia', 'dark_oak', 'mangrove', 'cherry', 'crimson', 'warped', 'bamboo')


def ler(*partes):
    with open(os.path.join(RECURSOS, *partes), encoding='utf8') as f:
        return json.load(f)


def vale(quando, estado):
    if 'OR' in quando:
        return any(vale(q, estado) for q in quando['OR'])
    return all(estado[k] == v for k, v in quando.items())


def modelos(bloco, estado):
    """[(modelo, giro)] que o jogo desenha nesse estado"""
    partes = ler('minecraft', 'blockstates', bloco + '.json')['multipart']
    return sorted((p['apply']['model'], p['apply'].get('y', 0)) for p in partes if vale(p.get('when', {}), estado))


def estados():
    return [dict(zip(LADOS, v)) for v in itertools.product(('false', 'true'), repeat=4)]


def cerca_do_jogo(madeira, estado):
    if madeira == 'bamboo':
        lados = [('minecraft:block/bamboo_fence_side_' + l, 0) for l in LADOS if estado[l] == 'true']
    else:
        lados = [(f'minecraft:block/{madeira}_fence_side', 90 * i) for i, l in enumerate(LADOS) if estado[l] == 'true']
    return sorted([(f'minecraft:block/{madeira}_fence_post', 0)] + lados)


def grade_do_jogo(estado):
    ligados = [l for l in LADOS if estado[l] == 'true']
    peca = {'north': ('side', 0), 'east': ('side', 90), 'south': ('side_alt', 0), 'west': ('side_alt', 90)}
    r = [('minecraft:block/iron_bars_post_ends', 0)] + [('minecraft:block/iron_bars_' + peca[l][0], peca[l][1]) for l in ligados]
    if len(ligados) == 1:
        nome, giro = peca[ligados[0]]
        r.append(('minecraft:block/iron_bars_' + nome.replace('side', 'cap'), giro))
    return sorted(r)


class CercaSolta(unittest.TestCase):
    def test_sozinha_e_um_poste_da_mesma_madeira(self):
        sozinha = dict.fromkeys(LADOS, 'false')
        texturas = set()
        for m in MADEIRAS:
            self.assertEqual([('apocalypse:block/post/' + m, 0)], modelos(m + '_fence', sozinha))
            lado = ler('apocalypse', 'models', 'block', 'post', m + '.json')['textures']['lado']
            self.assertRegex(lado, rf'^minecraft:block/(stripped_)?{m}_')
            texturas.add(lado)
        self.assertEqual(len(MADEIRAS), len(texturas), 'cada madeira tem o seu desenho')
        self.assertEqual([('apocalypse:block/post/pipe', 0)], modelos('iron_bars', sozinha))

    def test_ligada_continua_igual_ao_jogo(self):
        for estado in estados():
            if 'true' not in estado.values():
                continue
            for m in MADEIRAS:
                self.assertEqual(cerca_do_jogo(m, estado), modelos(m + '_fence', estado), m)
            self.assertEqual(grade_do_jogo(estado), modelos('iron_bars', estado))

    def test_tem_a_grossura_da_colisao(self):
        # a cerca sozinha ocupa de 6 a 10 e a grade de 7 a 9, nos dois eixos, de baixo até em cima
        for nome, de, ate in [('wood', 6, 10), ('cherry', 6, 10), ('pipe', 7, 9)]:
            caixas = ler('apocalypse', 'models', 'block', 'post', nome + '.json')['elements']
            for eixo in (0, 2):
                self.assertEqual((de, ate), (min(c['from'][eixo] for c in caixas), max(c['to'][eixo] for c in caixas)), nome)
            self.assertEqual({(0, 16)}, {(c['from'][1], c['to'][1]) for c in caixas})

    def test_as_texturas_do_pack_existem(self):
        for m in MADEIRAS:
            for t in ler('apocalypse', 'models', 'block', 'post', m + '.json')['textures'].values():
                if t.startswith('minecraft:'):
                    nome = re.sub('^minecraft:', '', t)
                    self.assertTrue(os.path.exists(os.path.join(RECURSOS, 'minecraft', 'textures', nome + '.png')), nome)


if __name__ == '__main__':
    unittest.main()
