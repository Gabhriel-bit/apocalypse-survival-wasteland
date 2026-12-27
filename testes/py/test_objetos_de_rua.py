"""Objetos de rua: o script, os modelos, as texturas, o loot e os nomes falam dos mesmos blocos."""
import glob
import json
import os
import re
import struct
import unittest

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
KJ = os.path.join(RAIZ, 'pack', 'kubejs')
A = os.path.join(KJ, 'assets', 'apocalypse')


def le(*p):
    with open(os.path.join(*p), encoding='utf-8') as f:
        return f.read()


def blocos():
    """{id: (partes, caixas)} do script de registro"""
    r = {}
    for l in le(KJ, 'startup_scripts', 'objetos_de_rua.js').splitlines():
        m = re.match(r"  c\('([a-z0-9_]+)', '(\w+)', ([\d.]+), (\d+), (\[.*?\])(?:, (\d+))?\)$", l)
        if m:
            assert m.group(1) not in r, 'repetido: ' + m.group(1)
            r[m.group(1)] = int(m.group(4)), json.loads(m.group(5))
    return r


class ObjetosDeRua(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.b = blocos()

    def test_tem_blocos_e_as_caixas_cabem(self):
        self.assertGreater(len(self.b), 200)
        for id, (partes, caixas) in self.b.items():
            self.assertGreaterEqual(partes, 1, id)
            for q in caixas:
                self.assertTrue(all(0 <= v <= 16 for v in q) and all(q[i] < q[i + 3] for i in range(3)), (id, q))

    def test_cada_estado_tem_modelo(self):
        for id, (partes, _) in self.b.items():
            v = json.loads(le(A, 'blockstates', id + '.json'))['variants']
            quer = {f'facing={f}' + (f',part={i}' if partes > 1 else '') for f in ('north', 'east', 'south', 'west') for i in range(partes)}
            self.assertEqual(set(v), quer, id)
            for m in v.values():
                self.assertTrue(os.path.isfile(os.path.join(A, 'models', *m['model'].split(':')[1].split('/')) + '.json'), m)

    def test_cada_modelo_tem_textura_e_nenhuma_sobra(self):
        usa = set()
        for f in glob.glob(os.path.join(A, 'models', 'block', 'city', '**', '*.json'), recursive=True):
            m = json.loads(le(f))
            usa |= {t.split('/')[-1] for t in m['textures'].values()}
            for e in m['elements']:
                self.assertTrue(all(-16 <= v <= 32 for v in e['from'] + e['to']), f)
                self.assertIn(abs(e.get('rotation', {}).get('angle', 0)), (0, 22.5, 45), f)
                self.assertTrue(all(q['texture'][1:] in m['textures'] for q in e['faces'].values()), f)
        tem = {os.path.basename(f)[:-4] for f in glob.glob(os.path.join(A, 'textures', 'block', 'city', '*.png'))}
        self.assertEqual(usa, tem)

    def test_texturas_aguentam_o_mipmap(self):
        for f in glob.glob(os.path.join(A, 'textures', 'block', 'city', '*.png')):
            with open(f, 'rb') as s:
                w, h = struct.unpack('>II', s.read(24)[16:24])
            self.assertTrue(w % 16 == 0 and h % 16 == 0 and max(w, h) <= 512, (f, w, h))

    def test_noitem_nao_apaga_o_loot(self):
        # no KubeJS, noItem() registra o bloco com a tabela vazia e o jogo nem lê o arquivo de loot; lootTable = null desfaz isso
        for nome in ('objetos_de_rua.js', 'achados_de_estrada.js'):
            s = le(KJ, 'startup_scripts', nome)
            self.assertGreater(s.find('b.lootTable = null'), s.find('.noItem()'), nome)

    def test_loot_de_cada_bloco(self):
        for id in self.b:
            t = json.loads(le(KJ, 'data', 'apocalypse', 'loot_tables', 'blocks', id + '.json'))
            self.assertEqual(t['type'], 'minecraft:block', id)

    def test_nomes_nos_tres_idiomas(self):
        ls = [json.loads(le(KJ, 'assets', 'apocalypse_objetos_de_rua', 'lang', l + '.json')) for l in ('en_us', 'es_es', 'pt_br')]
        barraca = re.findall(r"^  c\('(\w+)'", le(KJ, 'startup_scripts', 'achados_de_estrada.js'), re.M)  # usa os mesmos arquivos de nomes
        for l in ls:
            self.assertEqual(set(l), {'block.apocalypse.' + i for i in list(self.b) + barraca})
            self.assertTrue(all(v.strip() for v in l.values()))


if __name__ == '__main__':
    unittest.main()
