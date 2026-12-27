"""Prédios: poste é poste, não cerca do Minecraft; e as cinco cidades não têm a mesma parede."""
import collections
import glob
import json
import os
import re
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from test_achados_de_estrada import le_nbt      # noqa: E402

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
KJ = os.path.join(RAIZ, 'pack', 'kubejs')
LC = os.path.join(KJ, 'data', 'apocalypse', 'lostcities')
REGIOES = ('haven', 'mills', 'landing', 'gap', 'ridge')

LADO = ((1, 0), (-1, 0), (0, 1), (0, -1))
CERCA = re.compile(r'(_fence|_bars|:iron_bars|:fence)$')
POSTE = re.compile(r'(_post|metal_girder|_truss|:pole|roadsignpole|scaffolding_standard)$')
FINO = re.compile(r'(air|void|torch|_sign|button|lever|carpet|snow|vine|web|rail|tripwire|string|redstone_wire|leaf_litter|rose|flower|tulip|grass|fern|banner|head|skull|candle|lichen|water|lava|barrier|light'
                  r'|structure_block|jigsaw|bush|sapling|mushroom|fire|leaves|puddle|wire_|cables|ivy|moss_carpet)$')
VAZADO = re.compile(r'(pane|_door|ladder|chain|rod|lantern|_bed|pot|potted|scaffold|post|pole|mount|connector|chest|barrel)')
LUZ = re.compile(r'(lantern|lamp|light(?!_gray|_blue|ning)|glowstone|shroomlight|torch|candle|campfire|froglight)')
CABO = re.compile(r'(connector|insulator|wallmount|cable|:chain$|_chain$|:rope$|tender)')
PLACA = re.compile(r'(_sign$|banner$|billboard|roadsign|warningpost|:board_|:sign_)')


def e_cerca(b):
    n, _, p = b.partition('[')
    return bool(CERCA.search(n)) or n.endswith('_wall') and (n.startswith('minecraft:') or 'up=' in p)


def cercas_que_seguram(g):
    """{pé: (o que faz, altura)} de cada cerca, muro ou grade que segura luz, placa, cabo, teto ou outra cerca. Cerca de quintal, corrimão e grade de janela não entram"""
    cerca, r = {c for c, b in g.items() if e_cerca(b)}, {}

    def nome(c):
        return g.get(c, 'minecraft:air').partition('[')[0]

    def cheio(c):
        return c in cerca or nome(c) != 'minecraft:air' and not FINO.search(nome(c)) and not VAZADO.search(nome(c))

    for x, y, z in cerca:
        if (x, y - 1, z) in cerca:
            continue
        h = 1
        while (x, y + h, z) in cerca:
            h += 1
        em_volta = [[(x + i, y + k, z + j) for i, j in LADO] for k in range(h)]
        unida = [sum(cheio(c) or bool(POSTE.search(nome(c))) for c in v) for v in em_volta]
        cima, baixo = (x, y + h, z), (x, y - 1, z)
        juntas, fila = {(x, z)}, [(x, z)]      # quatro grades coladas embaixo de uma caixa d'água são pernas, não uma grade
        while fila and len(juntas) < 60:
            a, b = fila.pop()
            for i, j in LADO:
                if (a + i, y + h - 1, b + j) in cerca and (a + i, b + j) not in juntas:
                    juntas.add((a + i, b + j))
                    fila.append((a + i, b + j))
        parede = any(cheio(c) and c not in cerca for a, b in juntas for i, j in LADO for c in [(a + i, y + h - 1, b + j)])
        quadrado = len(juntas) == 4 and len({a for a, _ in juntas}) == 2 == len({b for _, b in juntas})      # dois por dois e alto: um mastro
        pernas = len(juntas) <= 4 and not parede and (cheio(cima) or quadrado and h > 2)
        janela = '_bars' in g[x, y, z] and parede and min(unida) >= 1 and any(cheio((a, y + h, b)) for a, b in juntas)
        do_lado = [nome(c) for v in em_volta for c in v]
        f = None
        if LUZ.search(nome(cima)) and 'hanging=true' not in g[cima] or LUZ.search(nome(baixo)) and 'hanging=true' in g[baixo]:
            f = 'luz'
        elif any(re.search('wall_(sign|banner)$|wall_hanging', n) for n in do_lado) and unida[-1] <= 1 or PLACA.search(nome(cima)):
            f = 'placa'
        elif CABO.search(nome(cima)) or CABO.search(nome(baixo)) or any('connector' in n for n in do_lado):
            f = 'cabo'
        elif min(unida) >= 2 and not pernas or janela:      # faz parte de uma cerca comprida: a alta precisa de um poste de verdade por perto
            if h > 2 and not cheio(cima) and not janela and not any(POSTE.search(nome((x + i * k, y + 1, z + j * k))) for i, j in LADO for k in range(1, 5)):
                f = 'cerca alta sem poste'
        elif re.search('carpet|pressure_plate', nome(cima)):
            f = 'mesa'
        elif cheio(cima) and (unida[-1] <= 1 or pernas):
            f = 'teto'
        elif h > 2 or h == 2 and not any(unida):
            f = 'poste'
        elif not cheio(baixo) and nome(baixo) == 'minecraft:air' and not cheio(cima):
            f = 'pendurada'
        if f:
            r[x, y, z] = (f, h)
    return r


def pasta(tipo):
    r = {}
    for p in glob.glob(os.path.join(LC, tipo, '*.json')):
        with open(p, encoding='utf-8') as f:
            r['apocalypse:' + os.path.basename(p)[:-5]] = json.load(f)
    return r


class ParedesEPostes(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.multi, cls.predio, cls.parte, cls.paleta = (pasta(t) for t in ('multibuildings', 'buildings', 'parts', 'palettes'))
        cls.letra = {n: {e['char']: e.get('block', '') for e in p['palette']} for n, p in cls.paleta.items()}

    def blocos(self, multi):
        """{(x, y, z): bloco} do prédio inteiro, como o mod resolve: primeiro a paleta da parte, depois a do prédio"""
        r = {}
        for cx, linha in enumerate(self.multi[multi]['buildings']):
            for cz, b in enumerate(linha):
                p = self.predio[b]
                for q in p['parts']:
                    a = int(q['range'].split(',')[0])
                    t = self.parte[q['part']]
                    m = {**self.letra.get(p['refpalette'], {}), **self.letra.get(t.get('refpalette'), {})}
                    for y, fatia in enumerate(t['slices']):
                        for z, l in enumerate(fatia):
                            for x, c in enumerate(l):
                                if c != ' ':
                                    r[cx * 16 + x, a * 6 + y, cz * 16 + z] = m[c]
        return r

    def test_a_regra_acha_cada_caso(self):
        c, luz = 'minecraft:oak_fence', 'minecraft:lantern[hanging=false]'
        coluna = {(0, y, 0): c for y in range(3)}
        casos = {'luz': {(0, 0, 0): c, (0, 1, 0): luz}, 'teto': {**coluna, (0, 3, 0): 'minecraft:stone'}, 'placa': {**coluna, (1, 2, 0): 'minecraft:oak_wall_sign'},
                 'cabo': {**coluna, (0, 3, 0): 'immersiveengineering:connector_lv'}, 'poste': coluna, 'mesa': {(0, 0, 0): c, (0, 1, 0): 'minecraft:oak_pressure_plate'},
                 'cerca alta sem poste': {(x, y, 0): c for x in range(9) for y in range(3)}}
        mastro = cercas_que_seguram({(x, y, z): 'minecraft:iron_bars' for x in (0, 1) for z in (0, 1) for y in range(4)})
        self.assertEqual({('poste', 4)}, set(mastro.values()))
        self.assertEqual(4, len(mastro))
        for f, g in casos.items():
            self.assertIn(f, {q[0] for q in cercas_que_seguram(g).values()}, f)
        quintal = {(x, y, 0): c if y else 'minecraft:dirt' for x in range(9) for y in range(2)}
        self.assertEqual({}, cercas_que_seguram(quintal))
        com_poste = {(x, y, 0): 'immersiveengineering:steel_post' if x % 4 == 0 else c for x in range(9) for y in range(3)}
        self.assertEqual({}, cercas_que_seguram(com_poste))

    def confere(self, n, g):
        self.assertEqual({}, dict(list(cercas_que_seguram(g).items())[:3]), n)

    def test_cerca_nao_segura_nada_nos_predios(self):
        self.assertGreater(len(self.multi), 100)
        for n in self.multi:
            if not re.match('apocalypse:(mills|landing|gap|ridge)_', n):      # as outras cidades usam as mesmas peças, só mudam as paredes
                self.confere(n, self.blocos(n))

    def test_cerca_nao_segura_nada_nas_ruas_e_nas_pecas_do_lost_cities(self):
        fora = []
        for ns in ('apocalypse', 'lcmt', 'lostcities'):
            raiz = os.path.join(KJ, 'data', ns, 'lostcities', 'parts', 'street' if ns == 'apocalypse' else '')
            fora += glob.glob(os.path.join(raiz, '**', '*.json'), recursive=True)
        self.assertGreater(len(fora), 500)
        for f in fora:
            with open(f, encoding='utf-8') as a:
                d = json.load(a)
            m = dict(self.letra.get(d.get('refpalette'), {}))
            m.update({e['char']: e['block'] if 'block' in e else max(e['blocks'], key=lambda q: q.get('random', 0))['block'] if 'blocks' in e else 'x:cheio' for e in (d.get('palette') or {}).get('palette', [])})
            g = {}
            for y, fatia in enumerate(d['slices']):
                for z, l in enumerate(fatia):
                    for x, c in enumerate(l):
                        b = m.get(c, 'x:cheio')      # letra que vem do estilo de cada prédio: parede ou vidro
                        if c != ' ' and not re.search(':(air|cave_air|structure_void)', b):
                            g[x, y, z] = b
            self.confere(os.path.relpath(f, KJ), g)

    def test_cerca_nao_segura_nada_nas_estruturas(self):
        for f in glob.glob(os.path.join(KJ, 'data', 'apocalypse', 'structures', '**', '*.nbt'), recursive=True):
            t = le_nbt(f)
            pal = [e['Name'] + ('[' + ','.join(k + '=' + v for k, v in e['Properties'].items()) + ']' if e.get('Properties') else '') for e in t['palette']]
            self.confere(os.path.relpath(f, KJ), {tuple(b['pos']): pal[b['state']] for b in t['blocks'] if not pal[b['state']].endswith(':air')})

    def test_sem_nome_de_bloco_de_versao_mais_nova(self):
        """short_grass só existe a partir da 1.20.3: aqui o parque ficava pelado"""
        for f in glob.glob(os.path.join(KJ, 'data', '*', 'lostcities', '**', '*.json'), recursive=True):
            with open(f, encoding='utf-8') as a:
                self.assertNotIn('minecraft:short_grass', a.read(), f)

    def test_braco_e_isolador_presos_ao_poste(self):
        for n in self.multi:
            g = self.blocos(n)
            for (x, y, z), b in g.items():
                if b.startswith('immersiveengineering:treated_wallmount'):
                    self.assertTrue(any('treated_post' in g.get((x + i, y, z + j), '') for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))), (n, x, y, z))

    def test_toda_letra_tem_bloco(self):
        """uma letra sem bloco para o jogo com erro ao gerar o chunk"""
        for r in REGIOES:
            self.assertEqual(set(self.letra['apocalypse:paredes_haven']), set(self.letra['apocalypse:paredes_' + r]), r)
        for n in self.multi:
            self.blocos(n)

    def test_as_cinco_cidades_tem_paredes_diferentes(self):
        base = [n for n in self.multi if n.startswith('apocalypse:pueblo_') and n.replace('pueblo_', 'mills_') in self.multi]
        self.assertGreater(len(base), 12)
        tot = {}
        for r in REGIOES:
            c = tot[r] = collections.Counter()
            for n in base:
                m = n if r == 'haven' else n.replace('pueblo_', r + '_')
                for i, l in enumerate(self.multi[m]['buildings']):
                    for j, b in enumerate(l):
                        self.assertEqual(self.predio[b]['parts'], self.predio[self.multi[n]['buildings'][i][j]]['parts'])
                        self.assertEqual('apocalypse:paredes_' + r, self.predio[b]['refpalette'])
                        p = self.letra['apocalypse:paredes_' + r]
                        for q in self.predio[b]['parts']:
                            t = self.parte[q['part']]
                            de = self.letra.get(t.get('refpalette'), {})
                            c.update(p[x].split('[')[0] for f in t['slices'] for s in f for x in s if x != ' ' and x in p and x not in de)
        for i, a in enumerate(REGIOES):
            for b in REGIOES[i + 1:]:
                s = sum(min(tot[a][k] / sum(tot[a].values()), tot[b][k] / sum(tot[b].values())) for k in tot[a])
                self.assertLess(s, .45, (a, b))


if __name__ == '__main__':
    unittest.main()
