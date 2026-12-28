"""Trem de carga parado: a lista, as plantilhas, os blocos e o texto do bilhete falam da mesma coisa."""
import glob
import gzip
import json
import os
import re
import struct
import unittest

KJ = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'pack', 'kubejs')
A = os.path.join(KJ, 'assets', 'apocalypse')


def le(*p):
    with open(os.path.join(KJ, *p), encoding='utf-8') as f:
        return f.read()


def nbt(b, p, tipo):
    """leitor mínimo de NBT: devolve (valor, posição seguinte)"""
    fixo = {1: '>b', 2: '>h', 3: '>i', 4: '>q', 5: '>f', 6: '>d'}.get(tipo)
    if fixo:
        return struct.unpack_from(fixo, b, p)[0], p + struct.calcsize(fixo)
    if tipo == 8:
        n = struct.unpack_from('>H', b, p)[0]
        return b[p + 2:p + 2 + n].decode(), p + 2 + n
    if tipo == 9:
        filho, n, r = b[p], struct.unpack_from('>i', b, p + 1)[0], []
        p += 5
        for _ in range(n):
            v, p = nbt(b, p, filho)
            r.append(v)
        return r, p
    if tipo == 10:
        d = {}
        while b[p]:
            chave, q = nbt(b, p + 1, 8)
            d[chave], p = nbt(b, q, b[p])
        return d, p + 1
    raise ValueError(tipo)


class TremDeCarga(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.vagoes = [(int(n), int(c), q) for n, c, q in re.findall(r"\{ n: (\d+), length: (\d+), car: '\w+'(?:, number: (\d+))? \}", le('server_scripts', 'a_carguero_datos.js'))]
        cls.nbt = {}
        for f in glob.glob(os.path.join(KJ, 'data', 'apocalypse', 'structures', 'freight', '*.nbt')):
            if re.search(r'_g[123]\.nbt$', f):
                continue  # cópia girada: test_pecas_giradas.py
            with open(f, 'rb') as g:
                cls.nbt[os.path.basename(f)[:-4]] = gzip.decompress(g.read())
        cls.ids = re.findall(r"^  c\('(\w+)'", le('startup_scripts', 'trem_de_carga.js'), re.M)

    def test_um_arquivo_por_vagao_com_o_comprimento_da_lista(self):
        self.assertEqual({f'car_{n}' for n, _, _ in self.vagoes}, set(self.nbt))
        for n, comprimento, _ in self.vagoes:
            d = self.nbt[f'car_{n}']
            i = d.index(b'\x09\x00\x04size\x03\x00\x00\x00\x03') + 12
            self.assertEqual([int.from_bytes(d[i + 4 * k:i + 4 * k + 4], 'big') for k in range(3)], [9, 9, comprimento], n)

    def test_numeros_do_bilhete(self):
        texto = json.loads(le('assets', 'apocalypse_story', 'lang', 'en_us.json'))['apocalypse.place.train.note']
        for n in ('31', '32'):
            self.assertIn('Car ' + n, texto)
            vagao = next(v for v in self.vagoes if v[2] == n)
            d = self.nbt[f'car_{vagao[0]}']
            self.assertIn(b'apocalypse:car_number_' + n.encode(), d)
            self.assertIn(b'apocalypse:blanket_bale', d)
        self.assertIn(b'apocalypse:engineer_note', self.nbt['car_1'])

    def test_sem_trilho_nem_chao(self):
        for n, d in self.nbt.items():
            for b in (b'create:track', b'minecraft:gravel', b'minecraft:grass_block', b'minecraft:barrel'):
                self.assertNotIn(b, d, n)

    def test_celula_do_trilho_livre(self):
        for n, d in self.nbt.items():
            t, _ = nbt(d, 3, 10)
            nomes = [x['Name'] for x in t['palette']]
            self.assertNotIn('minecraft:air', nomes, n)   # ar gravado apagaria a via
            self.assertEqual([nomes[b['state']] for b in t['blocks'] if b['pos'][0] == 4 and b['pos'][1] == 0], [], n)

    def test_piso_do_vagao_fechado_segura_o_jogador(self):
        # a célula do meio é da via: quem segura ali é a caixa dos blocos ao lado, que passa da borda do bloco
        caixas = {i: json.loads(q) for i, q in re.findall(r"^  c\('(\w+)', '\w+', [\d.]+, \d+, (\[.*?\])(?:, \d+)?\)$", le('startup_scripts', 'trem_de_carga.js'), re.M)}
        for n, comprimento, numero in self.vagoes:
            if not numero:
                continue
            t, _ = nbt(self.nbt[f'car_{n}'], 3, 10)
            em = {tuple(b['pos']): t['palette'][b['state']] for b in t['blocks']}
            for z in range(1, comprimento - 2):
                lados = [(em[x, 0, z], meio) for x, meio in ((3, 24), (5, -8))]   # o meio da via, visto de cada bloco
                self.assertTrue(all(b['Properties']['facing'] == 'north' for b, _ in lados))
                segura = any(a <= meio - 6 and e >= meio + 6 and c == 0 and f == 16 and topo == 16
                             for b, meio in lados for a, _, c, e, topo, f in caixas[b['Name'][11:]])
                self.assertTrue(segura, (n, z))

    def test_vagoes_com_carga(self):
        for n, bloco in ((2, b'woodencrate'), (6, b'knapsack'), (11, b'toolbox')):
            self.assertIn(b'doomsday_decoration:' + bloco, self.nbt[f'car_{n}'])

    def test_quebrar_solta_o_que_a_tabela_diz(self):
        # no KubeJS, noItem() registra o bloco com a tabela vazia; lootTable = null, depois dele, desfaz isso
        s = le('startup_scripts', 'trem_de_carga.js')
        self.assertGreater(s.find('b.lootTable = null'), s.find('.noItem()'))

    def test_blocos_com_modelo_textura_loot_e_nome(self):
        usados = {b.decode() for d in self.nbt.values() for b in re.findall(rb'apocalypse:([a-z0-9_]+)', d)}
        registrados = set(self.ids) | set(re.findall(r"^  c\('(\w+)'", le('startup_scripts', 'objetos_de_rua.js'), re.M))
        self.assertLessEqual(usados, registrados)
        nomes = [json.loads(le('assets', 'apocalypse_trem_de_carga', 'lang', l + '.json')) for l in ('en_us', 'es_es', 'pt_br')]
        modelos = set()
        for id in self.ids:
            self.assertTrue(all(n.get('block.apocalypse.' + id) for n in nomes), id)
            self.assertTrue(os.path.exists(f'{KJ}/data/apocalypse/loot_tables/blocks/{id}.json'), id)
            modelos |= set(re.findall(r'apocalypse:(block/[\w/]+)', le('assets', 'apocalypse', 'blockstates', id + '.json')))
        texturas = set()
        for m in modelos:
            texturas |= set(re.findall(r'"apocalypse:(block/[\w/]+)"', le('assets', 'apocalypse', 'models', m + '.json')))
        self.assertEqual([t for t in texturas if not os.path.exists(f'{A}/textures/{t}.png')], [])


if __name__ == '__main__':
    unittest.main()
