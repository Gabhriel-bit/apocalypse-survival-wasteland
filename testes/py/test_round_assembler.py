"""Gerar de novo o Round Assembler dá os mesmos arquivos que estão no pack: nenhum foi mexido à mão e o visual antigo não volta.

  python -m unittest test_round_assembler     (em testes/py)
"""
import glob
import importlib
import json
import os
import struct
import sys
import tempfile
import unittest
import zlib

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TEX = os.path.join(RAIZ, 'pack', 'kubejs', 'assets', 'kubejs', 'textures')
sys.path.insert(0, os.path.join(RAIZ, 'scripts'))


def pixels(p):
    """tamanho e pixels de um PNG RGBA escrito pelo gerador (sem filtro). O arquivo em si muda com a versão do zlib"""
    with open(p, 'rb') as f:
        b = f.read()
    i, dados, tam = 8, b'', None
    while i < len(b):
        n, t = struct.unpack('>I4s', b[i:i + 8])
        if t == b'IHDR':
            tam = struct.unpack('>IIBBBBB', b[i + 8:i + 8 + n])
        if t == b'IDAT':
            dados += b[i + 8:i + 8 + n]
        i += 12 + n
    return tam, zlib.decompress(dados)


def quadros(nome):
    """os quadros de uma textura animada, cada um como lista de linhas de pixels"""
    (w, h, *_), b = pixels(os.path.join(TEX, 'block', nome + '.png'))
    linhas = [[b[y * (w * 4 + 1) + 1 + 4 * x:y * (w * 4 + 1) + 5 + 4 * x] for x in range(w)] for y in range(h)]
    return [linhas[i:i + w] for i in range(0, h, w)]


def modelo(nome):
    with open(os.path.join(os.path.dirname(TEX), 'models', 'block', nome + '.json'), encoding='utf-8') as f:
        return json.load(f)


def recorte(quadro, uv):
    k = len(quadro) / 16
    x0, y0, x1, y1 = (round(v * k) for v in uv)
    return [linha[x0:x1] for linha in quadro[y0:y1]]


class RoundAssembler(unittest.TestCase):
    def test_texturas(self):
        m = importlib.import_module('gen_ammo_matrix_art')
        antes = m.TEX
        with tempfile.TemporaryDirectory() as d:
            m.TEX = d
            try:
                m.main()
            finally:
                m.TEX = antes
            feitos = [os.path.relpath(os.path.join(p, f), d) for p, _, fs in os.walk(d) for f in fs]
            self.assertEqual(len(feitos), 19)
            for f in feitos:
                with self.subTest(f):
                    if f.endswith('.png'):
                        self.assertEqual(pixels(os.path.join(d, f)), pixels(os.path.join(TEX, f)))
                    else:
                        with open(os.path.join(d, f), encoding='utf-8') as a, open(os.path.join(TEX, f), encoding='utf-8') as b:
                            self.assertEqual(a.read(), b.read())

    def test_maquina(self):
        m = importlib.import_module('gen_ammo_matrix_sm')
        antes, certo = m.OUT, m.OUT
        with tempfile.TemporaryDirectory() as d:
            m.OUT = os.path.join(d, 'a.sm')
            try:
                m.main()
                with open(m.OUT, 'rb') as a, open(certo, 'rb') as b:
                    self.assertEqual(a.read(), b.read())
            finally:
                m.OUT = antes

    def test_mundos_antigos(self):
        """o que a máquina guarda no mundo: nome, lugares e filtro de cada depósito. Mudar isto perde o que está dentro dela"""
        m = importlib.import_module('gen_ammo_matrix_sm')
        d = m.definition()
        self.assertEqual(d['id'], 'kubejs:ammo_matrix')
        self.assertEqual([(t['name'], t.get('slotSize'), t.get('slotLimit')) for t in d['machineSettings']['traitDefinitions']],
                         [('input', 9, 64), ('pattern', 1, 16), ('output', 1, 64), ('upgrade_speed', 1, 8), ('upgrade_energy', 1, 8), ('energy', None, None)])
        ids = [w['data']['id'] for w in m.ui()['children'] if w['data']['id']]
        # os upgrades antes do grid: o shift-clique segue esta ordem
        self.assertEqual(ids, ['ui:energy', 'ui:upgrade_speed_0', 'ui:upgrade_energy_0', 'ui:pattern_0']
                         + ['ui:input_%d' % i for i in range(9)] + ['ui:output_0', 'ui:progress_bar'])

    def test_jogos_de_estojos(self):
        """a fabricação de cada nível: o metal dele, o custo sobe do 1 ao 4, e o nome e os textos do jogo são os do arquivo único"""
        m, t = importlib.import_module('gen_ammo_matrix'), importlib.import_module('round_assembler_textos')
        with open(m.OUT_REC, encoding='utf-8') as f:
            js = f.read()
        padroes = {int(k): v for k, v in json.loads(js.split('const PADROES = ')[1].split('\n')[0]).items()}
        rende = {int(k): v for k, v in json.loads(js.split('const RENDE = ')[1].split('\n')[0]).items()}
        self.assertEqual({n: p[1]['M'] for n, p in padroes.items()},
                         {1: '#forge:ingots/iron', 2: '#forge:ingots/bronze', 3: '#forge:ingots/brass', 4: 'tfmg:heavy_plate'})
        self.assertEqual((padroes, rende), ({n: [s, k] for n, (s, k) in m.PADROES.items()}, m.RENDE))
        self.assertNotRegex(js, 'sand_paper|minecraft:paper')
        self.assertEqual((padroes[3][1]['L'], padroes[4][1]['C'], padroes[4][1]['E']), ('ae2:logic_processor', '#forge:circuits/advanced', 'ae2:engineering_processor'))
        custos = [m.custo_do_jogo(n) for n in (1, 2, 3, 4)]
        self.assertEqual(custos, sorted(custos))
        for lingua, (nome, *_) in t.NOMES.items():
            with open(os.path.join(os.path.dirname(TEX), 'lang', lingua + '.json'), encoding='utf-8') as f:
                d = json.load(f)
            nomes = [v for k, v in d.items() if k.startswith('item.kubejs.ammo_matrix_recipe_')]
            self.assertEqual((len(nomes), [n for n in nomes if not n.startswith(nome + ': ')]), (32, []))

    def test_barra_de_latao(self):
        """a barra, a pepita e a chapa do Create têm os amarelos do jogo de estojos de nível 3 e ficam no pacote que carrega depois do CMGPP, que as pinta de cinza"""
        m = importlib.import_module('gen_barra_latao')
        with tempfile.TemporaryDirectory() as d:
            m.main(d)
            for p in m.PECAS:
                self.assertEqual(pixels(os.path.join(d, p + '.png')), pixels(os.path.join(m.SAIDA, p + '.png')), p)
        cores = lambda b: {b[y * 65 + 1 + 4 * x:y * 65 + 5 + 4 * x] for y in range(16) for x in range(16)}      # 16 pixels de 4 bytes e o do filtro
        estojo = cores(pixels(os.path.join(TEX, 'item', 'ammo_matrix_recipe_3.png'))[1])
        self.assertEqual(sorted(m.PECAS), ['brass_ingot', 'brass_nugget', 'brass_sheet'])
        for p in m.PECAS:
            peca = cores(pixels(os.path.join(m.SAIDA, p + '.png'))[1])
            for h in ('fbcc68', 'ffeb94', 'fff9c7'):
                self.assertTrue(bytes.fromhex(h + 'ff') in peca & estojo, (p, h))
        with open(os.path.join(RAIZ, 'pack', 'config', 'defaultoptions', 'options.txt'), encoding='utf-8') as f:
            ordem = json.loads(next(l for l in f if l.startswith('resourcePacks:')).split(':', 1)[1])
        onde = lambda t: next(i for i, n in enumerate(ordem) if t in n)
        self.assertGreater(onde('Survival - Ambiente'), onde('CMGPP'))

    # o que se mexe com a máquina ligada: (face do modelo, textura, quadros, em quantas trocas de quadro a face tem de mudar)
    MEXE = [(4, 'north', 'cinta', 8, 8), (5, 'up', 'cinta', 8, 8), (18, 'north', 'batida', 14, 5), (18, 'east', 'batida', 14, 5), (18, 'down', 'batida', 14, 2),
            (19, 'north', 'batida', 14, 2), (20, 'north', 'batida', 14, 3), (22, 'up', 'batida', 14, 3), (33, 'north', 'batida', 14, 2), (34, 'north', 'batida', 14, 2)]

    def test_a_maquina_ligada_se_mexe(self):
        """a esteira anda e a prensa bate: cada textura animada tem os seus quadros, e a parte que cada peça mostra muda entre eles"""
        m = modelo('ammo_matrix_on')
        self.assertEqual(m['render_type'], 'minecraft:cutout_mipped')        # sem recorte o martelo ficaria preto em vez de subir
        for i, face, nome, n, trocas in self.MEXE:
            with self.subTest(peca=i, face=face):
                d = m['elements'][i]['faces'][face]
                self.assertEqual(m['textures'][d['texture'][1:]], 'kubejs:block/ammo_matrix_' + nome)
                with open(os.path.join(TEX, 'block', 'ammo_matrix_%s.png.mcmeta' % nome), encoding='utf-8') as f:
                    self.assertEqual(json.load(f), {'animation': {'frametime': 2}})
                q = [recorte(x, d['uv']) for x in quadros('ammo_matrix_' + nome)]
                self.assertEqual(len(q), n)
                self.assertGreaterEqual(sum(a != b for a, b in zip(q, q[1:] + q[:1])), trocas)

    def test_a_prensa_desce_sobre_as_balas(self):
        m, altos = modelo('ammo_matrix_on'), []
        for q in quadros('ammo_matrix_batida'):
            r = recorte(q, m['elements'][18]['faces']['north']['uv'])
            altos.append(sum(1 for linha in r if linha[0][3]))               # linhas do martelo que aparecem
        self.assertEqual((min(altos), max(altos)), (5, 10))
        self.assertLess(altos.index(10), 7)

    def test_os_uv_da_batida_sao_os_do_gerador(self):
        lugares = {tuple(v / 2 for v in (x, y, x + w, y + h)) for x, y, w, h in importlib.import_module('gen_ammo_matrix_art').BATIDA.values()}
        usados = {tuple(d['uv']) for e in modelo('ammo_matrix_on')['elements'] for d in e['faces'].values() if d['texture'] == '#batida'}
        self.assertEqual(usados, lugares)

    def test_a_maquina_desligada_fica_parada(self):
        for t in modelo('ammo_matrix')['textures'].values():
            self.assertFalse(os.path.exists(os.path.join(TEX, *t.split(':')[1].split('/')) + '.png.mcmeta'), t)

    def test_os_dois_modelos_tem_as_mesmas_pecas(self):
        """ligada, só a prensa desce e aparece o brilho da batida; todo o resto está no mesmo lugar"""
        a, b = ([(e['from'], e['to']) for e in modelo(n)['elements']] for n in ('ammo_matrix', 'ammo_matrix_on'))
        self.assertEqual((len(a), len(b)), (49, 50))
        self.assertEqual(b[22], ([7, 6, 5], [9, 6.3, 7]))
        b.pop(22)
        self.assertEqual([i for i, (x, y) in enumerate(zip(a, b)) if x != y], [18, 19, 20])

    def test_toda_textura_animada_do_pack_tem_quadros(self):
        """um .mcmeta de animação com a imagem de um quadro só deixa o bloco parado sem nenhum erro no jogo"""
        metas = glob.glob(os.path.join(TEX, '**', '*.png.mcmeta'), recursive=True)
        self.assertTrue(metas)
        for p in metas:
            with open(p, encoding='utf-8') as f:
                a = json.load(f).get('animation')
            if a is None:
                continue
            with self.subTest(os.path.relpath(p, TEX)), open(p[:-7], 'rb') as f:
                w, h = struct.unpack('>II', f.read(24)[16:])
                alto = a.get('height', a.get('width', min(w, h)))
                self.assertEqual(h % alto, 0)
                self.assertGreaterEqual(h // alto * (w // a.get('width', min(w, h))), 2)


if __name__ == '__main__':
    unittest.main()
