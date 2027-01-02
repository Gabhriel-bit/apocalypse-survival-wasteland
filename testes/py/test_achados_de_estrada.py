"""Achados de estrada: as plantilhas, a lista que as descreve e a barraca que elas usam."""
import glob
import gzip
import json
import os
import re
import struct
import unittest

KJ = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'pack', 'kubejs')
PASTA = os.path.join(KJ, 'data', 'apocalypse', 'structures', 'route')
A = os.path.join(KJ, 'assets', 'apocalypse')


def le_nbt(caminho):
    with open(caminho, 'rb') as f:
        d = gzip.decompress(f.read())
    p = [0]

    def num(fmt):
        v = struct.unpack_from('>' + fmt, d, p[0])[0]
        p[0] += struct.calcsize(fmt)
        return v

    def texto():
        n = num('H')
        p[0] += n
        return d[p[0] - n:p[0]].decode('utf-8')

    def valor(t):
        if t in (1, 2, 3, 4, 5, 6):
            return num('bhiqfd'[t - 1])
        if t == 8:
            return texto()
        if t in (7, 11, 12):
            return [num({7: 'b', 11: 'i', 12: 'q'}[t]) for _ in range(num('i'))]
        if t == 9:
            t = num('b')
            return [valor(t) for _ in range(num('i'))]
        r = {}
        while True:
            t = num('b')
            if t == 0:
                return r
            nome = texto()
            r[nome] = valor(t)

    num('b')
    texto()
    return valor(10)


def lista():
    with open(os.path.join(KJ, 'server_scripts', 'a_achados_datos.js'), encoding='utf-8') as f:
        return {m[0]: (m[1], int(m[2])) for m in re.findall(r"^  (\w+): \{ size: '(\w+)', variants: (\d+) \}", f.read(), re.M)}


class AchadosDeEstrada(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.lista = lista()
        cls.p = {os.path.basename(f)[:-4]: le_nbt(f) for f in glob.glob(PASTA + '/*.nbt')
                 if not re.search(r'_g[123]\.nbt$', f)}  # as giradas: test_pecas_giradas.py

    def test_a_lista_e_as_plantilhas_sao_as_mesmas(self):
        self.assertEqual({f'{t}_{i}' for t, (_, n) in self.lista.items() for i in range(1, n + 1)}, set(self.p))
        tam = [s for s, _ in self.lista.values()]
        self.assertEqual([tam.count(k) for k in ('small', 'medium', 'big')], [6, 3, 1])

    def test_cabem_em_16_por_16(self):
        for n, p in self.p.items():
            self.assertEqual((p['size'][0], p['size'][2]), (16, 16), n)
            self.assertTrue(p['blocks'], n)
            for b in p['blocks']:
                self.assertTrue(all(0 <= v < s for v, s in zip(b['pos'], p['size'])), n)

    def test_blocos_do_pack_existem(self):
        for n, p in self.p.items():
            for b in p['palette']:
                esp, id = b['Name'].split(':')
                if esp == 'apocalypse':
                    self.assertTrue(os.path.exists(f'{A}/blockstates/{id}.json'), (n, id))

    def test_nao_ha_bau_solto(self):
        for n, p in self.p.items():
            self.assertFalse({b['Name'] for b in p['palette']} & {'minecraft:chest', 'minecraft:barrel'}, n)

    def test_variantes_diferentes(self):
        formas = [json.dumps([p['palette'], p['blocks']], sort_keys=True) for p in self.p.values()]
        self.assertEqual(len(formas), len(set(formas)))

    def test_cinco_tipos_ficam_fora_da_pista(self):
        """em trechos na diagonal o script do vale apoia estes no campo: nada pode estar na pista (z 0 a 4)"""
        for n, p in self.p.items():
            if n.rsplit('_', 1)[0] in ('on_foot', 'graves', 'campfire', 'route_sign', 'waiting_camp'):
                pista = [b['pos'] for b in p['blocks'] if b['pos'][2] < 5 and p['palette'][b['state']]['Name'] != 'minecraft:air']
                self.assertEqual(pista, [], n)

    def test_barraca_tem_modelo_loot_e_nome(self):
        with open(os.path.join(KJ, 'startup_scripts', 'achados_de_estrada.js'), encoding='utf-8') as f:
            ids = re.findall(r"^  c\('(relief_tent_\d+)'", f.read(), re.M)
        self.assertGreater(len(ids), 10)
        nomes = {}
        for l in ('en_us', 'es_es', 'pt_br'):
            with open(os.path.join(KJ, 'assets', 'apocalypse_objetos_de_rua', 'lang', l + '.json'), encoding='utf-8') as f:
                nomes[l] = json.load(f)
        for id in ids:
            with open(f'{A}/blockstates/{id}.json', encoding='utf-8') as f:
                for m in set(re.findall(r'apocalypse:(block/[\w/]+)', f.read())):
                    with open(f'{A}/models/{m}.json', encoding='utf-8') as g:
                        for t in set(re.findall(r'"apocalypse:(block/[\w/]+)"', g.read())):
                            self.assertTrue(os.path.exists(f'{A}/textures/{t}.png'), (id, t))
            self.assertTrue(os.path.exists(f'{KJ}/data/apocalypse/loot_tables/blocks/{id}.json'), id)
            for l in nomes:
                self.assertTrue(nomes[l].get('block.apocalypse.' + id), (l, id))


if __name__ == '__main__':
    unittest.main()
