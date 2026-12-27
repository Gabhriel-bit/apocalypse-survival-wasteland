"""O Lost Cities passa todo nome de bloco sem colchetes pela tabela de conversão da 1.12. Sete nomes daquela época existem hoje com outro sentido:
"minecraft:grass" vira o cubo de grama inteiro, e cada tufo de mato da rua nascia como um bloco no meio do caminho. Com colchetes ("minecraft:grass[]") o nome é lido como o de hoje."""
import glob, os, re, unittest

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'pack'))
ANTIGOS = {'grass': 'grass_block', 'snow': 'snow_block', 'pumpkin': 'carved_pumpkin', 'flower_pot': 'potted_cactus',
           'stone_stairs': 'cobblestone_stairs', 'torch': 'wall_torch', 'redstone_torch': 'redstone_wall_torch'}


class NomesAntigos(unittest.TestCase):
    def test_nenhum_nome_que_o_lost_cities_troca(self):
        arquivos = [f for p in ('palettes', 'variants') for f in glob.glob(f'{RAIZ}/kubejs/data/*/lostcities/{p}/**/*.json', recursive=True)]
        self.assertGreater(len(arquivos), 50)
        for f in arquivos:
            with open(f, encoding='utf8') as a:
                for nome in re.findall(r'"minecraft:(\w+)"', a.read()):
                    self.assertNotIn(nome, ANTIGOS, f'{os.path.basename(f)}: "minecraft:{nome}" nasce como {ANTIGOS.get(nome)}; escreva "minecraft:{nome}[]"')

    def test_sem_camada_de_musgo_em_cubos(self):
        with open(f'{RAIZ}/config/lostcities/profiles/apocalipse.json', encoding='utf8') as a:
            self.assertRegex(a.read(), r'"rubbleDirtScale": 0\.0\b')
