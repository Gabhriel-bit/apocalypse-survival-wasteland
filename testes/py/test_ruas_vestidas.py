"""As peças de rua do Lost Cities com os objetos de rua: forma, paleta e passagem de carro."""
import glob, json, os, re, unittest

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'pack', 'kubejs'))
LC = RAIZ + '/data/apocalypse/lostcities'


def le(caminho):
    with open(caminho, encoding='utf8') as f:
        return json.load(f)


class RuasVestidas(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.paleta = le(LC + '/palettes/streets_n.json')['palette']
        cls.blocos = {e['char']: [e['block']] if 'block' in e else [b['block'] for b in e['blocks']] for e in cls.paleta if 'block' in e or 'blocks' in e}
        cls.pecas = {os.path.basename(f)[:-5]: le(f) for f in glob.glob(LC + '/parts/street/*.json')}
        cls.retas = {n: p for n, p in cls.pecas.items() if '_straight_' in n}

    def test_paleta_sem_letra_repetida(self):
        letras = [e['char'] for e in self.paleta]
        self.assertEqual(len(letras), len(set(letras)))

    def test_pecas_de_16_por_16_e_so_letras_da_paleta(self):
        conhecidas = {e['char'] for e in self.paleta} | {' ', '~'}
        for nome, p in self.pecas.items():
            for fatia in p['slices']:
                self.assertEqual([len(linha) for linha in fatia], [16] * 16, nome)
                self.assertLessEqual({c for linha in fatia for c in linha}, conhecidas, nome)

    def test_poste_do_immersive_com_as_propriedades_que_existem(self):
        # um nome errado derruba a paleta inteira, e as ruas nascem sem nada
        achados = 0
        for caminho in glob.glob(LC + '/palettes/*.json'):
            for props in re.findall(r'immersiveengineering:treated_post\[([^\]]*)\]', open(caminho, encoding='utf-8').read()):
                achados += 1
                self.assertLessEqual({p.split('=')[0] for p in props.split(',')}, {'horizontal_offset', 'post_slave', 'waterlogged'}, os.path.basename(caminho))
        self.assertGreater(achados, 0)

    def test_todo_objeto_de_rua_tem_blockstate(self):
        for lista in self.blocos.values():
            for b in lista:
                nome = b.split('[')[0]
                if nome.startswith('apocalypse:'):
                    self.assertTrue(os.path.exists(f'{RAIZ}/assets/apocalypse/blockstates/{nome[11:]}.json'), nome)

    def test_todas_as_retas_tem_algo_na_calcada(self):
        for nome, p in self.retas.items():
            novos = {b.split('[')[0] for fatia in p['slices'][1:] for linha in fatia for c in linha for b in self.blocos.get(c, [])}
            self.assertTrue(any(b.startswith(('apocalypse:', 'doomsday_decoration:', 'immersiveengineering:')) for b in novos), nome)

    def test_nenhum_cabo_pendurado(self):
        # uma explosão do Lost Cities corta o poste, o cabo fica solto no ar e o entulho do vizinho cai em cima dele
        for nome, p in self.pecas.items():
            blocos = {e['char']: json.dumps(e) for e in le(f"{LC}/palettes/{p['refpalette'].split(':')[1]}.json")['palette']}
            for y, fatia in enumerate(p['slices']):
                self.assertFalse([c for linha in fatia for c in linha if 'minecraft:chain' in blocos.get(c, '')], f'{nome} y={y}')

    def test_nenhuma_reta_igual_a_outra(self):
        formas = [json.dumps(p['slices']) for p in self.retas.values()]
        self.assertEqual(len(formas), len(set(formas)))

    def test_braco_do_poste_sempre_com_poste_ao_lado(self):
        lado = {'north': (0, -1), 'south': (0, 1), 'east': (1, 0), 'west': (-1, 0)}
        for nome, p in self.retas.items():
            for y, fatia in enumerate(p['slices']):
                for z in range(16):
                    for x in range(16):
                        b = self.blocos.get(fatia[z][x], [''])[0]
                        if b.startswith('immersiveengineering:treated_wallmount'):
                            dx, dz = lado[b.split('facing=')[1].split(',')[0].rstrip(']')]
                            vizinho = self.blocos.get(fatia[z + dz][x + dx], [''])[0]
                            self.assertTrue(vizinho.startswith('immersiveengineering:treated_post'), (nome, x, y, z))


if __name__ == '__main__':
    unittest.main()
