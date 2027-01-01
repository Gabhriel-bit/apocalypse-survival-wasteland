"""Testes dos idiomas (sem o jogo): conversor de quests, conferidor e arquivos de verdade.  python -m unittest discover -s testes/py"""
import contextlib, io, json, os, re, subprocess, sys, unittest

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(RAIZ, 'scripts'))
import confere_idiomas as conf      # noqa: E402
import gen_idiomas as gen           # noqa: E402

CAPS = {c[0]: [q[0] for _, t in c[-1] for q in t] for c in gen.capitulos()}
TEXTO = re.compile(r'(?m)^\t{1,4}(?:title|subtitle|description): \[?"((?:\\.|[^"\\])*)"')


QUESTS = os.path.join(RAIZ, 'pack', 'config', 'ftbquests', 'quests')
CHAVE = re.compile(r'\{(apocalypse\.quest\.[\w.]+)\}')


def le(p):
    with open(p, encoding='utf-8') as f:
        return f.read()


EN = json.loads(le(os.path.join(gen.LANG, 'en_us.json')))


def cru(texto):
    """o SNBT como o gen_quests.py o escreve, com o inglês no lugar das chaves"""
    return CHAVE.sub(lambda m: EN[m[1]].replace('%%', '%').replace('\\', '\\\\').replace('"', '\\"'), texto)


def do_pack(cap): return le(os.path.join(QUESTS, 'chapters', cap + '.snbt'))
def snbt(cap): return cru(do_pack(cap))


# textos do Civilian Aviation durante o voo e quantos valores cada um recebe
AVISOS_DE_VOO = {'hud.civilian_aviation.' + k: n for k, n in dict(weapon_selected=3, weapon_all=0, weapon_only=1, weapon_none=0, weapon_switch_hint=2, lights_on=0, lights_off=0).items()}


class Conversor(unittest.TestCase):
    def test_todo_texto_vira_chave_e_volta_igual(self):
        for cap, chaves in CAPS.items():
            with self.subTest(cap):
                antes = snbt(cap)
                novo, en = gen.troca(antes, cap, chaves)
                self.assertEqual([t for t in TEXTO.findall(novo) if not re.fullmatch(r'\{[\w.]+\}', t)], [])
                volta = re.sub(r'\{(apocalypse\.quest\.[\w.]+)\}',
                               lambda m: en[m[1]].replace('%%', '%').replace('\\', '\\\\').replace('"', '\\"'), novo)
                self.assertEqual(volta, antes)

    def test_rodar_duas_vezes_nao_muda_nada(self):
        novo, _ = gen.troca(snbt('dia_zero'), 'dia_zero', CAPS['dia_zero'])
        self.assertEqual(gen.troca(novo, 'dia_zero', CAPS['dia_zero']), (novo, {}))

    def test_porcento_e_dobrado(self):
        """um "%" solto faz a quest mostrar "Format error" no jogo"""
        self.assertEqual(gen.solta('Up to 25% more'), 'Up to 25%% more')

    def test_caixas_e_grupos_viram_chave(self):
        n = 0
        for p in [os.path.join(QUESTS, 'reward_tables', x) for x in os.listdir(os.path.join(QUESTS, 'reward_tables'))] + [os.path.join(QUESTS, 'chapter_groups.snbt')]:
            nome, antes = os.path.basename(p)[:-5], cru(le(p))
            novo, en = gen.soltos(nome, antes)
            self.assertNotRegex(novo, r'title: "[^{]', nome)
            self.assertEqual(gen.soltos(nome, novo), (novo, {}))
            n += len(en)
        self.assertEqual(n, 10)


class Arquivos(unittest.TestCase):
    def test_quests_do_pack_so_tem_chaves_que_existem(self):
        """quem roda o gen_quests.py e esquece o gen_idiomas.py volta a deixar inglês fixo no livro"""
        for cap in CAPS:
            with self.subTest(cap):
                t = do_pack(cap)
                self.assertEqual([x for x in TEXTO.findall(t) if not CHAVE.fullmatch(x)], [])
                self.assertEqual([k for k in CHAVE.findall(t) if k not in EN], [])

    def test_scripts_so_usam_chaves_que_existem(self):
        k = os.path.join(RAIZ, 'pack', 'kubejs')
        for d in ('startup_scripts', 'server_scripts', 'client_scripts'):
            for f in os.listdir(os.path.join(k, d)):
                usadas = re.findall(r"""['"](apocalypse\.(?:avisos|clases|estadisticas|hud|jei|objetos|recarga|torre)\.\w+)['"]""", le(os.path.join(k, d, f)))
                self.assertEqual([x for x in usadas if x not in EN], [], f)

    def test_espacos_do_pack_estao_na_lista_do_cliente(self):
        """sem isto quem joga em es_mx ou es_ar lê esse espaço em inglês"""
        js = le(os.path.join(RAIZ, 'pack', 'kubejs', 'client_scripts', 'idiomas.js'))
        lista = re.findall(r"'(\w+)'", re.search(r'PACK: \[(.*?)\]', js, re.S)[1])
        a = os.path.join(RAIZ, 'pack', 'kubejs', 'assets')
        self.assertEqual([n for n in os.listdir(a) if any(os.path.exists(os.path.join(a, n, 'lang', i + '.json')) for i in ('en_us', 'es_es')) and n not in lista], [])

    def test_trocar_de_idioma_recarrega_tudo(self):
        """com a troca rápida do Chloride o KubeJS não roda de novo: quem escolhe es_ar no menu fica com o pack em inglês até reabrir o jogo"""
        self.assertRegex(le(os.path.join(RAIZ, 'pack', 'config', 'chloride-client.toml')), r'(?m)^\s*fastLanguageReload = false$')

    def test_nomes_dos_mods_nos_dois_idiomas(self):
        """móveis e carros das ruas, enlatados e curativos: o que tem nome em português tem em espanhol, com os mesmos %s"""
        for ns in ('doomsday_decoration', 'ftblibrary', 'legendarysurvivaloverhaul', 'mutantszombies', 'rationcraft'):
            es, pt = (json.loads(le(os.path.join(RAIZ, 'pack', 'kubejs', 'assets', ns, 'lang', i + '.json'))) for i in ('es_es', 'pt_br'))
            with self.subTest(ns):
                self.assertEqual(sorted(set(es) ^ set(pt)), [])
                self.assertEqual([k for k in es if not es[k].strip() or re.findall('%+s?', es[k]) != re.findall('%+s?', pt[k])], [])

    def test_blocos_do_pack_tem_nome_nos_tres_idiomas(self):
        """bloco registrado sem nome aparece como "Place Mine" ao olhar para ele, em qualquer idioma"""
        a, reg = os.path.join(RAIZ, 'pack', 'kubejs', 'assets'), os.path.join(RAIZ, 'pack', 'kubejs', 'startup_scripts')
        blocos = set()
        for n in os.listdir(reg):
            # só o que está dentro de um registro de blocos; os itens usam outra chave
            for parte in re.split(r"(?=StartupEvents\.registry\()", le(os.path.join(reg, n)))[1:] if n.endswith('.js') else []:
                if re.match(r"StartupEvents\.registry\(['\"]block['\"]", parte):
                    blocos |= set(re.findall(r"event\.create\(['\"]apocalypse:(\w+)['\"]", parte))
                    for lista, prefixo in re.findall(r"\[([^\]]*)\]\.forEach\(n => .*?event\.create\('apocalypse:(ground_)' \+ n", parte):
                        blocos |= {prefixo + n + k for n in re.findall(r"'(\w+)'", lista) for k in ('', '_thin')}
        blocos = {b for b in blocos if not b.endswith('_')}      # prefixo de nome montado em laço
        self.assertGreater(len(blocos), 56)
        self.assertIn('ground_coal_thin', blocos)
        for i in ('en_us', 'es_es', 'pt_br'):
            tem = {k for ns in os.listdir(a) if os.path.exists(os.path.join(a, ns, 'lang', i + '.json')) for k in json.loads(le(os.path.join(a, ns, 'lang', i + '.json')))}
            with self.subTest(i):
                self.assertEqual(sorted(b for b in blocos if 'block.apocalypse.' + b not in tem), [])

    def test_nomes_de_blocos_dos_mods(self):
        """concreto, canos, fornalhas e blocos reforçados: sem inglês pela metade e com o adjetivo combinando com o objeto"""
        ler = lambda ns, i: json.loads(le(os.path.join(RAIZ, 'pack', 'kubejs', 'assets', ns, 'lang', i + '.json')))
        ingles = re.compile(r'\b(block|slab|stairs|wall|bricks?|concrete|steel|reinforced|furnace|ore|cannon|arrow|line|storage)\b', re.I)
        quantos = {('tfmg', 'es_es'): 800, ('tfmg', 'pt_br'): 1080, ('securitycraft', 'pt_br'): 1480, ('createbigcannons', 'pt_br'): 130, ('car', 'pt_br'): 98, ('immersiveengineering', 'es_es'): 36,
                   ('immersiveengineering', 'pt_br'): 39, ('ironfurnaces', 'es_es'): 9, ('ironfurnaces', 'pt_br'): 9, ('tacz', 'es_es'): 6, ('tacz', 'pt_br'): 6}
        for (ns, i), n in quantos.items():
            t = ler(ns, i)
            with self.subTest(ns + ' ' + i):
                self.assertGreaterEqual(len(t), n)
                # só nomes: descrição, aviso e rótulo têm parâmetros, espaços de alinhamento e começam como a frase pedir
                t = {k: v for k, v in t.items() if re.fullmatch(r'(block|item|fluid|entity)\.\w+\.\w+', k)}
                self.assertEqual([k for k, v in t.items() if not v.strip() or v != v.strip() or '  ' in v or ('%' in v and not k.startswith('item.')) or ingles.search(v) or not v[0].isupper()], [])
        fem = ('Laje', 'Cerca', 'Placa', 'Madeira', 'Terracota', 'Pedra', 'Areia', 'Terra', 'Obsidiana', 'Ardosiabissal')
        fim = {**{p: 'Reforçada' for p in fem}, 'Escadas': 'Reforçadas', 'Tábuas': 'Reforçadas', 'Tijolos': 'Reforçados', 'Bloco': 'Reforçado', 'Muro': 'Reforçado', 'Tronco': 'Reforçado', 'Concreto': 'Reforçado'}
        sc = [v for v in ler('securitycraft', 'pt_br').values() if re.search(r'Reforçad[oa]s?$', v)]
        self.assertGreater(len(sc), 400)
        self.assertEqual([v for v in sc if v.split()[0] in fim and v.split()[-1] != fim[v.split()[0]]], [])

    def test_nomes_de_objetos_dos_mods(self):
        """armas, remédios, latas, barras e peças: nome inteiro nos dois idiomas, com os mesmos parâmetros do inglês"""
        ler = lambda ns, i: json.loads(le(os.path.join(RAIZ, 'pack', 'kubejs', 'assets', ns, 'lang', i + '.json')))
        for ns, n in {'lrtactical': 20, 'voidlessframework': 17, 'chaseisframework': 6, 'spookyjams': 15, 'simple_hearts': 6, 'createtaczauto': 34, 'healingsoup': 3}.items():
            es, pt = ({k: v for k, v in ler(ns, i).items() if k.startswith('item.')} for i in ('es_es', 'pt_br'))
            with self.subTest(ns):
                self.assertGreaterEqual(len(es), n)
                self.assertEqual(sorted(set(es) ^ set(pt)), [])
        ingles = re.compile(r'\b(ingot|nugget|sheet|bucket|pickaxe|shovel|sword|helmet|boots|empty|grenade|upgrade|wood|body|raw|unfinished|casing|keycard|module|soup|jam)\b', re.I)
        for ns in ('tfmg', 'car', 'createbigcannons', 'securitycraft', 'expatternprovider', 'immersiveengineering', 'ironfurnaces', 'ae2', 'lrtactical', 'createtaczauto', 'voidlessframework'):
            for i in ('es_es', 'pt_br'):
                if not os.path.exists(os.path.join(RAIZ, 'pack', 'kubejs', 'assets', ns, 'lang', i + '.json')):
                    continue
                with self.subTest(ns + ' ' + i):
                    self.assertEqual([k for k, v in ler(ns, i).items() if k.startswith('item.') and (not v.strip() or v != v.strip() or ingles.search(v))], [])
        # o nome do líquido e o do material entram no lugar do parâmetro
        self.assertEqual(ler('expatternprovider', 'pt_br')['item.expatternprovider.infinity_cell_name'].count('%s'), 1)

    def test_fichas_rotulos_e_avisos_dos_mods(self):
        """descrições, rótulos, telas e avisos: todos os textos da LRTactical nos dois idiomas, e os parâmetros iguais aos do inglês em todos os mods da lista"""
        ler = lambda ns, i: json.loads(le(os.path.join(RAIZ, 'pack', 'kubejs', 'assets', ns, 'lang', i + '.json')))
        ficha = json.loads(le(os.path.join(RAIZ, 'testes', 'py', 'textos_dos_mods.json')))
        params = lambda v: sorted(re.findall(r'%(?:\d\$)?s|#location', v))
        for i in ('es_es', 'pt_br'):
            for ns, chaves in ficha['todas'].items():
                with self.subTest(ns + ' completo ' + i):
                    self.assertEqual([k for k in chaves if not ler(ns, i).get(k, '').strip()], [])
            for ns, com in ficha['parametros'].items():
                t = ler(ns, i)
                with self.subTest(ns + ' parâmetros ' + i):
                    self.assertEqual([k for k, v in t.items() if params(v) != com.get(k, [])], [])
        # os atributos das armas: em português o próprio mod traz quase tudo
        for ns, chaves in ficha['espanhol'].items():
            t, com = ler(ns, 'es_es'), ficha['parametros_espanhol'][ns]
            self.assertEqual([k for k in chaves if not t.get(k, '').strip() or params(t[k]) != com.get(k, [])], [])
        # o que se viu em inglês no jogo: as três etiquetas e as fichas do CAR e do taco
        r = 'tooltip.lrtactical.consumable.'
        for i, (cura, usos, tira) in {'es_es': ('Cura: %s', 'Usos: %s', 'Quita: %s'), 'pt_br': ('Cura: %s', 'Usos: %s', 'Remove: %s')}.items():
            t = ler('lrtactical', i)
            self.assertEqual([t[r + 'heal'], t[r + 'uses'], t[r + 'remove_effect']], [cura, usos, tira])
            ingles = re.compile(r'\b(the|and|with|for|your|kit for|damage|baseball|grenade)\b', re.I)
            self.assertEqual([k for k, v in t.items() if k.endswith('.desc') and ingles.search(v)], [])
        # o antibiótico não cura a infecção, e a ficha diz isso nas três línguas
        for i in ('en_us', 'es_es', 'pt_br'):
            self.assertRegex(ler('lrtactical', i)['item.lrtactical.amoxycillin.desc'], r'infecti|infecci|infecç')

    def test_entidades_e_aeronaves(self):
        """o que aparece na mira e nos avisos de morte: sem o código da entidade, e a aeronave com o mesmo nome do objeto que a coloca"""
        ler = lambda ns, i: json.loads(le(os.path.join(RAIZ, 'pack', 'kubejs', 'assets', ns, 'lang', i + '.json')))
        # os mods não dão nome a estas em idioma nenhum: sem isto sai "entity.hordes.zombie_player"
        sem_nome = """champions:arctic_bullet champions:enkindling_bullet civilian_aviation:basicbomb gunsmithlib:magic_laser gunsmithlib:rangefinder_marker hordes:drowned_player hordes:husk_player
            hordes:zombie_player immersive_aircraft:bullet immersive_aircraft:tiny_tnt immersiveengineering:explosive immersiveengineering:fluorescent_tube immersiveengineering:skyline_hook lrtactical:effect_grenade
            lrtactical:explode_grenade lrtactical:smoke_grenade lrtactical:sp_effect_cloud lrtactical:sticky_grenade_entity lrtactical:stun_grenade securitycraft:bouncingbetty securitycraft:securitycamera
            sophisticatedbackpacks:everlasting_backpack_item tacz:bullet weather2:lightning_bolt""".split()
        for i in ('en_us', 'es_es', 'pt_br'):
            with self.subTest(i):
                self.assertEqual([e for e in sem_nome if not ler(e.split(':')[0], i).get('entity.' + e.replace(':', '.'), '').strip()], [])
        # o arquivo em espanhol e em português do Civilian Aviation vem todo em inglês
        ingles = re.compile(r'\b(plane|helicopter|floatplane|gun|bomb|bullet|red|black|blue|green|white|yellow|brown|gray|orange|blank|stripe|police|cow|snail|rusty|silver|butter|coffee|tan|sea|sky)\b', re.I)
        es, pt, en = (ler('civilian_aviation', i) for i in ('es_es', 'pt_br', 'en_us'))
        self.assertGreaterEqual(len(es), 184)
        self.assertEqual(sorted(set(es) ^ set(pt)), [])
        for i, t in (('es_es', es), ('pt_br', pt), ('en_us', en)):
            with self.subTest('aeronaves ' + i):
                if i != 'en_us':
                    self.assertEqual([k for k, v in t.items() if ingles.search(v)], [])
                    nomes = [v for k, v in t.items() if k.startswith('item.') and not k.endswith('.description')]
                    self.assertEqual(len(set(nomes)), len(nomes))
                    # descrição, tela de cores, avisos e teclas também vinham em inglês
                    self.assertEqual([k for k, v in t.items() if re.search(r'\b(the|and|your|its|weapon|lights?|press|switch|debug|storage|equipped|landing|color variant)\b', v, re.I)], [])
                    self.assertEqual([k for k, n in AVISOS_DE_VOO.items() if t.get(k, '').count('%s') != n], [])
                    self.assertEqual(sum(k.endswith('.description') for k in t), 92)
                # a tela de cores e o objeto dão o mesmo nome à mesma aeronave
                self.assertEqual([k for k, v in t.items() if k.startswith('variant.') and t.get(k.replace('variant.', 'item.', 1), v) != v], [])
                self.assertEqual([k for k, v in t.items() if k.startswith('entity.') and t.get(k.replace('entity.', 'item.', 1), v) != v], [])

    def test_blocos_renomeados(self):
        """nome novo e nome original nos três idiomas, sem dois objetos iguais nem textos com o nome velho"""
        assets = os.path.join(RAIZ, 'pack', 'kubejs', 'assets')
        ler = lambda ns, i: json.loads(le(os.path.join(assets, ns, 'lang', i + '.json')))
        velhos = {
            'en_us': r'end stone|soul s(and|oil)|nether bricks?|enchanting tables?|brewing stand|lectern|haunted bell|(crimson|warped) (wood|planks|door|sign|slab|stairs)',
            'es_es': r'piedra del end|(arena|tierra) de almas|ladrillos? del nether|mesas? de encantamientos|soportes? para pociones|atril|campana maldita|tablones (carmes|distors)',
            'pt_br': r'pedra do end|(areia|terra) das almas|tijolos?( vermelhos)? do nether|mesas? de encantamentos?|suportes? de poções|atril|sino assombrado|tábuas (carmes|distorc)'}
        chaves = set(ler('apocalypse_nombres', 'en_us'))
        pose = lambda k: re.sub(r'_(?:standing|wall)$|_wall(?=_hanging)', '', k) if 'secret_' in k else k
        self.assertGreaterEqual(len(chaves), 120)
        for i, velho in velhos.items():
            antes = ler('apocalypse_nombres', i)
            self.assertEqual(set(antes), chaves, i)
            self.assertEqual(antes['apocalypse_nombres.original'].count('%s'), 1)
            todos = {}
            for ns in sorted(os.listdir(assets)):
                if ns == 'apocalypse_nombres' or not os.path.exists(os.path.join(assets, ns, 'lang', i + '.json')):
                    continue
                textos = ler(ns, i)
                todos.update(textos)
                with self.subTest(ns + ' ' + i):
                    self.assertEqual({k: v for k, v in textos.items() if re.search(r'\b(' + velho + r')', v, re.I)}, {})
            dono = {}
            for k, v in todos.items():
                if k.count('.') == 2 and k.startswith(('block.', 'item.')):
                    # o cartaz de parede e o de pé são o mesmo objeto
                    dono.setdefault(v.lower(), set()).add(pose(k.split('.', 1)[1]))
            for k in chaves - {'apocalypse_nombres.original'}:
                k = k.split('.', 1)[1]
                with self.subTest(k + ' ' + i):
                    self.assertTrue(todos.get(k, '').strip())
                    self.assertNotEqual(todos[k], antes['apocalypse_nombres.' + k])
                    self.assertEqual(dono[todos[k].lower()], {pose(k.split('.', 1)[1])})

    # o que aparece quando um mod parte o nome no lugar errado ("Hangingclo the S", "C of Fee Machine") ou numera as variantes ("Fridge 2")
    CURTAS = set('a an as at by in of on or to up TV ME IE AC HV LV MV RF FE AP AE pH M2 No'.split())
    PEDACOS = re.compile(r'\b(?:Teps|Oor|Oon|Humme|Foodst|Ftinfra|Hangingclo|Air Case|Road Cast|Parkstreet|[a-z]+ the [A-Z])\b|^[a-z](?!H )')

    def partido(self, nome):
        """palavras de uma ou duas letras que não são do inglês, ou um pedaço já conhecido. "Ward B Sign", "X-Shaped" e "D-T" passam"""
        curtas = re.findall(r"(?<![\w'’./-])[^\W\d_]{1,2}(?![\w'’./-])", re.sub(r'\bWard [A-Z]\b|\bW\.I\.T\.H\.E\.R\.|, [\d.]+ m\b', '', nome))
        return [c for c in curtas if c not in self.CURTAS] or bool(self.PEDACOS.search(nome))

    CODIGO = re.compile(r'(?:^|\s)\d+(?:\s[A-G])?$|\s[A-G]$')
    CODIGO_BOM = re.compile(r'(?:Tier|[Nn]ivel|Nível|Route|Ruta|Rota|control|Controle|Calibre|calibre) \d+$|^(?:Semiconductor|Semicondutor) [NP]$|(?:sala|Ala) B$')

    def test_nomes_sem_codigo_nem_palavra_partida(self):
        """todo nome que o pack escreve, nos três idiomas: nem chave crua, nem número de catálogo, nem palavra cortada"""
        for ruim in ('Hangingclo the S', 'C of Fee Machine', 'S of A', 'F Old Ing Chair', 'Ball Oon', 'Subway Seat S', 'Pool Tiles T Air Case', 'the Server', 'A Crate', 'Damaged Oor'):
            self.assertTrue(self.partido(ruim), ruim)
        for ruim in ('Wallpaper 5', 'Fridge 2', 'Planking 1 E', 'Planking G'):
            self.assertTrue(self.CODIGO.search(ruim) and not self.CODIGO_BOM.search(ruim), ruim)
        assets = os.path.join(RAIZ, 'pack', 'kubejs', 'assets')
        for ns in sorted(os.listdir(assets)):
            for i in ('en_us', 'es_es', 'pt_br'):
                p = os.path.join(assets, ns, 'lang', i + '.json')
                if ns == 'apocalypse_nombres' or not os.path.exists(p):
                    continue
                nomes = {k: v for k, v in json.loads(le(p)).items() if re.match(r'(?:block|item|entity)\.[^.]+\.[^.]+$', k)}
                with self.subTest(ns + ' ' + i):
                    self.assertEqual({k: v for k, v in nomes.items() if not v.strip() or re.search(r'\w_\w|^\w+\.\w+\.', v)}, {})
                    self.assertEqual({k: v for k, v in nomes.items() if self.CODIGO.search(v) and not self.CODIGO_BOM.search(v)}, {})
                    if i == 'en_us':
                        self.assertEqual({k: v for k, v in nomes.items() if self.partido(v)}, {})

    def test_decoracao_inteira_em_ingles(self):
        """o inglês do Doomsday Decoration vem com palavras cortadas: o pack escreve todos os nomes, e os blocos sem nome nenhum também"""
        ler = lambda ns, i: json.loads(le(os.path.join(RAIZ, 'pack', 'kubejs', 'assets', ns, 'lang', i + '.json')))
        en, es, pt = (ler('doomsday_decoration', i) for i in ('en_us', 'es_es', 'pt_br'))
        self.assertGreater(len(en), 1150)
        self.assertEqual((set(en) ^ set(es), set(en) ^ set(pt)), (set(), set()))
        for ns, blocos in {'doomsday_decoration': ('vehicle_collision',), 'immersiveengineering': ('post_transformer', 'potted_hemp', 'biodiesel_fluid_block'), 'minecraft': ('white_wall_banner',),
                           'rottencreatures': ('swampy_wall_head',), 'securitycraft': ('horizontal_reinforced_iron_bars', 'secret_sign_wall'), 'tfmg': ('blue_fire',)}.items():
            for i in ('en_us', 'es_es', 'pt_br'):
                with self.subTest(ns + ' ' + i):
                    self.assertEqual([b for b in blocos if not ler(ns, i).get('block.' + ns + '.' + b)], [])

    def test_apotheosis_em_espanhol(self):
        """prefixos do saque, gemas e avisos de chefe: o mod não tem espanhol; um "%" solto vira "Format error" """
        es = json.loads(le(os.path.join(RAIZ, 'pack', 'kubejs', 'assets', 'apotheosis', 'lang', 'es_es.json')))
        for k in ('info.apotheosis.boss_spawn', 'affix.apotheosis:durable', 'affix.apotheosis:durable.suffix', 'rarity.apotheosis:mythic', 'socket.apotheosis.empty'):
            self.assertTrue(es.get(k, '').strip(), k)
        sufixos = [k for k in es if re.match(r'affix\.apotheosis:.*\.suffix$', k)]
        self.assertTrue(sufixos)
        self.assertEqual([k for k in sufixos if k[:-7] not in es], [])      # todo sufixo tem o prefixo do mesmo afixo
        self.assertEqual([k for k, v in es.items() if not v.strip() or '%' in re.sub(r'%(?:\d+\$)?[sd]|%%', '', v)], [])
        # o nome do objeto vem antes do prefixo: "Espada feroz", não "feroz Espada"
        self.assertEqual(es['misc.apotheosis.affix_name.two'], '%2$s %1$s')

    def test_cada_infectado_tem_um_nome_so(self):
        """missão, história, amostra e aviso de morte dizem o mesmo nome que aparece em cima do infectado"""
        a = os.path.join(RAIZ, 'pack', 'kubejs', 'assets')
        ler = lambda i: {(n, k): v for n in os.listdir(a) if os.path.exists(os.path.join(a, n, 'lang', i + '.json')) for k, v in json.loads(le(os.path.join(a, n, 'lang', i + '.json'))).items()}
        ingles = {'crawler': r'crawlers?', 'spitter': r'spitters?', 'blister_zombie': r'blister( zombies?)?', 'split_head_zombie': r'split heads?( zombies?)?', 'mutant_brute': r'mutant brutes?',
                  'zombie_brute': r'(?<!mutant )(zombie )?brutes?', 'rotten_mutant': r'rotten mutants?', 'mutant_zombie': r'mutant zombies?'}
        en = {c: v for c, v in ler('en_us').items() if c[0].startswith('apocalypse')}
        for idioma in ('es_es', 'pt_br'):
            t = ler(idioma)
            for mob, padrao in ingles.items():
                nome = t[('mutantszombies', 'entity.mutantszombies.' + mob)]
                # plural: cada palavra pode ganhar -s ou -es, e zumbi/zombi, -s
                certo = r'\b' + ' '.join(re.escape(p) + r'(?:e?s)?' for p in nome.split(' ')) + r'\b'
                citam = [c for c, v in en.items() if re.search(r'\b(?:%s)\b' % padrao, v, re.I)]
                with self.subTest(idioma + ' ' + mob):
                    self.assertTrue(citam)
                    self.assertEqual([c[1] for c in citam if not re.search(certo, t[c])], [])
            with self.subTest(idioma + ' sem nome em inglês'):
                self.assertEqual([c for c, v in t.items() if re.search(r'\b(?:%s)\b' % '|'.join(ingles.values()), v, re.I)], [])
            for amostra, mob in {'rastejante': 'crawler', 'cuspidor': 'spitter', 'bolhoso': 'blister_zombie', 'cabeca_partida': 'split_head_zombie', 'brutamontes': 'zombie_brute'}.items():
                self.assertIn(t[('mutantszombies', 'entity.mutantszombies.' + mob)], t[('kubejs', 'item.kubejs.amostra_' + amostra)])
        self.assertEqual(ler('es_es')[('mutantmonsters', 'entity.mutantmonsters.mutant_zombie')], ler('es_es')[('mutantszombies', 'entity.mutantszombies.mutant_zombie')])

    def test_objeto_tem_o_nome_que_os_textos_usam(self):
        """o item do Lázaro aparece no inventário com o nome que as dicas e as missões já traduzem"""
        a = os.path.join(RAIZ, 'pack', 'kubejs', 'assets')
        itens = re.findall(r"(?m)^\s*S\('(\w+)', '([^']+)'", le(os.path.join(RAIZ, 'pack', 'kubejs', 'startup_scripts', 'lazaro_itens.js')))
        chaves = {EN[k]: k for k in EN if k.startswith('apocalypse.objetos.')}
        self.assertTrue({'soro_bruto', 'antigeno_lazaro', 'vacina_prototipo'} <= {i for i, _ in itens})
        for idioma in ('es_es', 'pt_br'):
            nomes, textos = (json.loads(le(os.path.join(a, n, 'lang', idioma + '.json'))) for n in ('kubejs', 'apocalypse'))
            self.assertEqual([i for i, _ in itens if not nomes.get('item.kubejs.' + i, '').strip()], [], idioma)
            for i, ingles in itens:
                if ingles in chaves:
                    self.assertEqual(nomes['item.kubejs.' + i], textos[chaves[ingles]], '%s %s' % (idioma, i))

    def test_amuleto_se_le_no_cinto(self):
        """com o cinto ligado, mob_senses_hud.js não desenha o painel antigo: nenhum texto pode mandar procurar por ele"""
        k = os.path.join(RAIZ, 'pack', 'kubejs')
        self.assertIn('global.CINTURON = true', le(os.path.join(k, 'startup_scripts', 'cinturon.js')))
        self.assertIn('if (global.CINTURON) return', le(os.path.join(k, 'startup_scripts', 'mob_senses_hud.js')))
        self.assertIn('kubejs:amuleto_alerta', le(os.path.join(k, 'data', 'curios', 'tags', 'items', 'tool_belt.json')))
        for idioma, cinto in (('en_us', 'belt'), ('es_es', 'cinturón'), ('pt_br', 'cinto')):
            t = json.loads(le(os.path.join(k, 'assets', 'apocalypse', 'lang', idioma + '.json')))
            self.assertEqual([c for c, v in t.items() if re.search(r'Caution / Noise|Alerta / (?:Ruido|Barulho)', v)], [], idioma)
            for c in ('apocalypse.quest.engrenagens.amuleto.desc', 'apocalypse.quest.referencia.furtividade.desc'):
                self.assertRegex(t[c], r'\bN\b', idioma + ' ' + c)
                self.assertIn(cinto, t[c], idioma + ' ' + c)

    def test_conferidor_dispara_cada_aviso(self):
        with contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(conf.autoteste(), 0)

    def test_traducoes_completas_e_em_dia(self):
        r = subprocess.run([sys.executable, '-I', os.path.join(RAIZ, 'scripts', 'confere_idiomas.py')], capture_output=True, text=True, encoding='utf-8')
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)


if __name__ == '__main__':
    unittest.main()
