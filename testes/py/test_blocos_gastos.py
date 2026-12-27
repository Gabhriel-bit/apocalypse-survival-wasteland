"""Cidade abandonada não tem bloco de palácio nem de fantasia: mármore, taça de troféu, vaso florido, coral vivo, bloco de diamante, luz de sapo."""
import collections
import glob
import json
import os
import re
import unittest

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DADOS = os.path.join(RAIZ, 'pack', 'kubejs', 'data')
MUNDO = os.path.join(RAIZ, 'pack', 'resourcepacks', 'Apocalypse Survival - World', 'assets', 'doomsday_decoration', 'blockstates')
FORA = re.compile(r'(minecraft:(ochre|pearlescent|verdant)_froglight|minecraft:soul_lantern|minecraft:(fire|bubble|brain|horn|tube)_coral|minecraft:(diamond|emerald|gold)_block'
                  r'|minecraft:potted_(?!dead_bush|brown_mushroom|cactus)\w+|immersiveengineering:(slab_)?sheetmetal_colored_(pink|magenta))(\[|$)')
SO_EM = {'doomsday_decoration:marble_3': ('mansion',), 'doomsday_decoration:trophy': ('escuela',)}      # a escola guarda as taças e a mansão, o piso
COZINHA = re.compile(r'(electricoven|fridge|freezer|gasstove|rangehood|kitchen)')


def le(f):
    with open(f, encoding='utf-8') as a:
        return json.load(a)


def blocos(d):
    """cada "block" escrito num JSON do Lost Cities"""
    if isinstance(d, dict):
        for k, v in d.items():
            if k == 'block' and isinstance(v, str):
                yield v
            else:
                yield from blocos(v)
    elif isinstance(d, list):
        for v in d:
            yield from blocos(v)


class BlocosGastos(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        """{parte: {letra: bloco}} só com as letras que a parte usa"""
        lc = os.path.join(DADOS, 'apocalypse', 'lostcities')
        curto = lambda i: i.split(':')[-1]      # noqa: E731
        pal = {os.path.basename(f)[:-5]: {e['char']: e.get('block', '') for e in le(f)['palette']} for f in glob.glob(lc + '/palettes/*.json')}
        dono = {}
        for f in glob.glob(lc + '/buildings/*.json'):
            d = le(f)
            for p in d['parts']:
                dono[curto(p['part'])] = curto(d.get('refpalette') or '')
        cls.partes = {}
        for f in glob.glob(lc + '/parts/*.json'):
            n, d = os.path.basename(f)[:-5], le(f)
            q = pal.get(curto(d.get('refpalette') or dono.get(n) or ''), {})
            cls.partes[n] = (d['slices'], q)

    def test_nada_que_destoe_nos_predios(self):
        self.assertGreater(len(self.partes), 900)
        achou = collections.Counter()
        for n, (fatias, q) in self.partes.items():
            for c in set(''.join(''.join(f) for f in fatias)):
                b = q.get(c, '')
                nome = b.partition('[')[0]
                if FORA.match(b) or nome in SO_EM and not any(s in n for s in SO_EM[nome]):
                    achou[n, b] += 1
        self.assertEqual({}, dict(achou))

    def test_xadrez_so_perto_de_cozinha(self):
        """piso de xadrez fica onde se cozinha ou se serve; a mansão tem o dela"""
        ruim = []
        for n, (fatias, q) in self.partes.items():
            if 'mansion' in n:
                continue
            tem = [q[c] for c in set(''.join(''.join(f) for f in fatias)) if c in q]
            if any(b.startswith('doomsday_decoration:blackandwhiteceramictiles') for b in tem) and not any(COZINHA.search(b) for b in tem):
                ruim.append(n)
        self.assertLess(len(ruim), 40, ruim)      # a cozinha pode estar na parte vizinha

    def test_nem_nas_pecas_dos_outros_mods(self):
        for f in glob.glob(os.path.join(DADOS, 'l*', 'lostcities', '**', '*.json'), recursive=True):
            d = le(f)
            if 'slices' in d and isinstance(d.get('palette'), dict):      # letra que sobrou na paleta da parte e ninguém usa não nasce
                usa = set(''.join(''.join(q) for q in d['slices']))
                d = [e for e in d['palette'].get('palette', []) if e['char'] in usa]
            for b in blocos(d):
                if 'waterlogged=true' not in b:      # o coral da fonte cheia de água continua vivo
                    self.assertIsNone(FORA.match(b), (os.path.basename(f), b))

    def test_vidro_quebrado_e_nosso(self):
        # eram escamas brancas e chatas: agora são cacos com borda, em três montes e quatro giros
        for n in ('glassshards', 'glassshards_2', 'glassshards_3'):
            v = le(os.path.join(MUNDO, n + '.json'))['variants']
            self.assertEqual({'facing=' + d for d in ('north', 'south', 'east', 'west')}, set(v), n)
            for m in {q['model'] for l in v.values() for q in l}:
                d = le(os.path.join(RAIZ, 'pack', 'kubejs', 'assets', 'apocalypse', 'models', m.split(':')[1] + '.json'))
                self.assertGreaterEqual(len(d['elements']), 10, m)
                for t in d['textures'].values():
                    self.assertTrue(os.path.isfile(os.path.join(RAIZ, 'pack', 'kubejs', 'assets', 'apocalypse', 'textures', t.split(':')[1] + '.png')), t)


if __name__ == '__main__':
    unittest.main()
