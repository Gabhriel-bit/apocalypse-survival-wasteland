"""Saque: tabelas geradas em dia, portões de capítulo e o que nunca pode sair de cada móvel (sem o jogo).

  python -m unittest discover -s testes/py
"""
import copy
import glob
import importlib.util
import json
import os
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DADOS = os.path.join(RAIZ, 'pack', 'kubejs', 'data')
_e = importlib.util.spec_from_file_location('gen_botin', os.path.join(RAIZ, 'scripts', 'gen_botin.py'))
gb = importlib.util.module_from_spec(_e)
_e.loader.exec_module(gb)
G, R = gb.le_grupos(), gb.le_matriz()

BELICO = {g for g in G if g.startswith(('arma_', 'bala'))} | {'explosivo', 'accesorio'}
COMER = {'lata', 'seco', 'golosina', 'racion', 'huerta', 'bebida', 'agua', 'agua_sucia', 'caliente'}
MEDICO = {'cura', 'venda', 'quirurgico', 'estimulante'}
NUNCA = {'heladera': BELICO | {'metal', 'chatarra', 'herramienta', 'combustible', 'papel'}, 'horno': BELICO | MEDICO | {'herramienta', 'combustible', 'papel'},
         'botiquin': BELICO | COMER | {'metal', 'herramienta'}, 'lavarropas': BELICO | COMER | MEDICO, 'cafetera': BELICO | MEDICO,
         'biblioteca': BELICO | COMER, 'papeles': BELICO | COMER | MEDICO, 'tanque': BELICO | COMER | MEDICO, 'cajero': BELICO | COMER | MEDICO,
         'basura': BELICO | MEDICO | {'lata', 'valor', 'herramienta'}, 'computadora': BELICO | COMER | MEDICO, 'cochecito': BELICO, 'buzon': BELICO | COMER}
VEDADO = re.compile(r'minecraft:(diamond$|totem_of_undying|enchanted_golden_apple|netherite|elytra|ender|blaze|nether_star)|apotheosis|irons_|botania')
# item -> portões aceitos nas tabelas de baú, airdrop e móvel
# comida estragada só onde houve comida
COM_COMIDA = re.compile(r'(heladera|horno|basura|exhibidor|puesto_comida)\b|.*\|(tienda|supermercado)\b|.*\b(comedor|cocina)$')
# o que tem de aparecer mais do que papel e linha em cada lugar
PROPRIO = {'hospital': 'descartable venda ficha', 'clinica': 'descartable venda ficha', 'escuela': 'escolar golosina', 'aceria': 'ferreteria estopa chatarra metal',
           'estacion': 'ferreteria estopa metal repuesto_auto', 'deposito': 'ferreteria estopa metal', 'comisaria': 'ficha bala_policia', 'supermercado': 'envase lata seco bebida',
           'mina': 'estopa carbon trabajo ficha descartable', 'biblioteca': 'libro ficha escolar'}
# nomes que são prédio e também cômodo de outro prédio: `tipo|gimnasio` pegaria a quadra da escola
DOIS_SENTIDOS = ('taller', 'lavanderia', 'gimnasio', 'armeria', 'radio')
PROJETO = {'alto_forno': 'cap2', 'torre': 'cap2', 'armas_t3': 'cap3', 'mekanism': 'cap3', 'escavadeira': 'cap3', 'oficina': 'cap3', 'reforcador': 'cap3',
           'armas_t4': 'cap5', 'rede_me': 'cap5'}


def erros(G, R):
    r = []
    for g, cs in G.items():
        for c in cs:
            if VEDADO.match(c['id']):
                r.append('proibido: %s em %s' % (c['id'], g))
            if g in ('arma_militar', 'bala_fusil') and 'cap' not in c['portao'] or g in ('arma_pesada', 'bala_pesada') and c['portao'] != 'cap5+d180':
                r.append('sem portão: %s em %s' % (c['id'], g))
            m = re.match(r'kubejs:projeto_(\w+)', c['id'])
            if m and c['portao'] != PROJETO.get(m[1], ''):
                r.append('Blueprint sem o portão dele: %s em %s' % (c['id'], g))
    for k, v in R['TABLA'].items():
        for g in v:
            if g in NUNCA.get(k.split('|')[0], ()):
                r.append('fora de lugar: %s em %s' % (g, k))
        if not k.startswith(('cofre|', 'premio|', 'armero')) and sum(v.values()) > 950:
            r.append('quase nunca vazio: ' + k)
    return r


def itens(tabela):
    """[(item, texto das funções, texto das condições)] de uma tabela, com as condições da pool"""
    with open(tabela, encoding='utf-8') as f:
        return [(e.get('name', ''), json.dumps(e.get('functions', '')), json.dumps([e.get('conditions', []), p.get('conditions', [])]))
                for p in json.load(f)['pools'] for e in p['entries'] if e['type'] == 'minecraft:item']


class Botin(unittest.TestCase):
    def test_o_gerado_esta_em_dia(self):
        with tempfile.TemporaryDirectory() as d:
            subprocess.run([sys.executable, '-I', gb.__file__, d], check=True, stdout=subprocess.DEVNULL)
            novos = [os.path.relpath(p, d) for p in glob.glob(os.path.join(d, '**', '*.js*'), recursive=True)]
            self.assertGreater(len(novos), 60)
            for p in novos:
                with open(os.path.join(d, p), encoding='utf-8') as a, open(os.path.join(RAIZ, 'pack', p), encoding='utf-8') as b:
                    self.assertEqual(a.read(), b.read(), p)
            pasta = os.path.join('kubejs', 'data', 'apocalypse', 'loot_tables', 'registro')
            self.assertEqual(sorted(os.listdir(os.path.join(d, pasta))), sorted(os.listdir(os.path.join(RAIZ, 'pack', pasta))))

    def test_nada_fora_de_lugar_nem_sem_portao(self):
        self.assertEqual(erros(G, R), [])

    def test_cada_lugar_guarda_o_que_e_dele(self):
        for lugar, seus in PROPRIO.items():
            linhas = [v for k, v in R['TABLA'].items() if k.split('|')[-1].split('.')[0] == lugar and not k.startswith('inodoro|')]      # o vaso é igual em todo prédio
            self.assertGreater(len(linhas), 5, lugar)
            seu, geral = (sum(v.get(g, 0) for v in linhas for g in gs) for gs in (seus.split(), ('papel', 'trapo', 'chucheria')))
            self.assertGreater(seu, geral, lugar)

    def test_carne_podrida_so_onde_houve_comida(self):
        self.assertEqual([k for k, v in R['TABLA'].items() if 'podrido' in v and not COM_COMIDA.match(k)], [])
        self.assertEqual([g for g, cs in G.items() if g != 'podrido' and any(c['id'] in ('minecraft:rotten_flesh', 'minecraft:poisonous_potato') for c in cs)], [])

    def test_estruturas_do_minecraft_dao_coisa_de_sobrevivente(self):
        t = gb.tabelas(G, R)
        self.assertGreater(len(R['BAUS']), 40)
        for k, v in R['BAUS'].items():
            alvo = t[k]['pools'][0]['entries'][0]['name']
            self.assertIn(alvo, t, k)
            if ':archaeology/' in k:      # o pincel tira uma coisa só, sem portão que a deixe vazia
                self.assertEqual((v[0], t[k]['type'], len(t[alvo]['pools']), t[alvo]['pools'][0]['rolls']), ('@', 'minecraft:archaeology', 1, 1), k)
                self.assertTrue(all(not c['portao'] for c in G[v[1:]]), k)
        for k, v in R['TABLA'].items():      # os cofres novos não têm arma, bala nem remédio forte
            if k in ('cofre|' + n for n in ('aldeia', 'oficio', 'oficina_de_papel', 'capela', 'navio', 'ruina')):
                self.assertEqual(set(v) & (BELICO | MEDICO | {'bebida', 'agua', 'caliente'}), set(), k)

    def test_fragmento_de_eco_sai_como_no_jogo(self):
        # o jogo: 5 a 10 sorteios, peso 4 de 86, 1 a 3 fragmentos. Sem ele não há bússola de recuperação
        p = gb.tabelas(G, R)['minecraft:chests/ancient_city']['pools'][1]
        eco, nada = p['entries']
        self.assertEqual((eco['name'], eco['weight'], nada['type'], nada['weight']), ('minecraft:echo_shard', 4, 'minecraft:empty', 82))
        self.assertEqual([(x['min'], x['max']) for x in (p['rolls'], eco['functions'][0]['count'])], [(5, 10), (1, 3)])

    def test_moveis_novos_nao_mexem_nos_totais(self):
        # o que conta nos totais só sai da cama do dormitório (descontado da cômoda) e do vaso das casas (descontado da cozinha).
        # os dois só nas linhas de 'casa': um prédio, com linhas próprias ou não, nunca as usa
        contam = BELICO | COMER | MEDICO | {'metal', 'chatarra', 'construccion', 'ferreteria', 'chucheria', 'cambio', 'herramienta', 'golpe', 'electro', 'electrico', 'luz', 'campo', 'escolar'}
        novos = set('inodoro lavabo banera cartelera diario colchon camilla balde peluche maniqui parrilla cortadora'.split())
        self.assertLessEqual(novos, set(R['TIPO'].values()))
        for k, v in R['TABLA'].items():
            if k.split('|')[0] in novos:
                self.assertEqual(set(v) & contam, {'colchon|casa.dormitorio': {'cura', 'golpe'}, 'inodoro|casa': {'agua_sucia'}}.get(k, set()), k)
        self.assertEqual(R['TABLA']['inodoro|casa']['agua_sucia'], 50)
        self.assertEqual({k: v['bebida'] for k, v in R['TABLA'].items() if k in ('heladera', 'alacena|cocina', 'escritorio', 'valija')},
                         {'heladera': 92, 'alacena|cocina': 55, 'escritorio': 21, 'valija': 50})
        self.assertLessEqual(R['TABLA']['cajonera|dormitorio']['cura'], 11)
        self.assertLessEqual(R['TABLA']['colchon|casa.dormitorio']['cura'], 14)
        self.assertEqual(sum(b.startswith('minecraft:') and b.endswith('_bed') for b in R['TIPO']), 16)

    def test_bau_vazio_so_ganha_coisa_de_pouco_valor(self):
        linhas = {k: v for k, v in R['TABLA'].items() if k.startswith('barril|')}
        self.assertEqual(sorted(linhas), ['barril|aldeia', 'barril|casa', 'barril|deposito', 'barril|loja'])
        for k, v in linhas.items():
            self.assertEqual(set(v) - gb.COMUM, set(), k)
            self.assertEqual(set(v) & (BELICO | COMER | MEDICO | {'metal', 'chatarra', 'construccion', 'ferreteria', 'chucheria'}), set(), k)      # nem peça
            self.assertLess(sum(v.values()), 500, k)      # duas rolagens: uma coisa por barril, em média menos

    def test_premio_por_limpar_nao_da_arma_de_fogo_municao_nem_peca_adiantada(self):
        linhas = {k: v for k, v in R['TABLA'].items() if k.startswith('premio|')}
        self.assertEqual(sorted(k[7:] for k in linhas), ['aceria', 'bomberos', 'deposito', 'escuela', 'estacion_tren', 'gasolinera', 'iglesia', 'mina'])
        for k, v in linhas.items():
            self.assertEqual(sum(v.values()), 1000, k)      # nunca vazio
            self.assertEqual(set(v) & (BELICO | {'plano', 'mecanismo', 'motor', 'injecao', 'estimulante', 'quirurgico', 'proteccion'}), set(), k)

    def test_a_revisao_pega_o_que_deve(self):
        for estraga, texto in ((lambda g, r: r['TABLA']['heladera'].update(arma_corta=5), 'fora de lugar'), (lambda g, r: g['arma_militar'][0].update(portao=''), 'sem portão'),
                               (lambda g, r: g['valor'].append(dict(g['valor'][0], id='minecraft:diamond')), 'proibido'), (lambda g, r: r['TABLA']['caja'].update(papel=900), 'quase nunca vazio')):
            g, r = copy.deepcopy(G), copy.deepcopy(R)
            estraga(g, r)
            self.assertTrue(any(texto in e for e in erros(g, r)), texto)

    def test_pecas_dos_capitulos_2_a_5_tem_portao_em_todo_bau(self):
        vistos = set()
        for p in glob.glob(os.path.join(DADOS, '**', 'loot_tables', '**', '*.json'), recursive=True):
            if os.sep + 'entities' + os.sep in p:      # o que um chefe solta é prêmio da luta, não saque
                continue
            for nome, func, cond in itens(p):
                pede = None
                m = re.match(r'kubejs:projeto_(\w+)', nome)
                if m:
                    pede = PROJETO.get(m[1])
                elif nome in ('create:precision_mechanism', 'tfmg:steel_mechanism', 'tfmg:steel_ingot'):
                    pede = 'cap2'
                elif nome in ('tfmg:heavy_plate', 'immersiveengineering:component_steel') or re.search(r'AmmoId:\\"tacz:(556x45|762x39)', func):
                    pede = 'cap3'
                elif re.search(r'AmmoId:\\"tacz:(357mag|308)', func):
                    pede = 'cap5'
                elif nome in ('legendarysurvivaloverhaul:medkit', 'legendarysurvivaloverhaul:morphine'):
                    pede = '"min": %d' % (14 * 24000)
                if pede:
                    vistos.add(nome)
                    serve = [pede] + ['cap%d' % n for n in range(int(pede[3]), 6)] if pede.startswith('cap') else [pede]      # um capítulo mais adiante também serve
                    self.assertTrue(any(x in cond for x in serve), '%s em %s: %s' % (nome, os.path.relpath(p, DADOS), cond))
        self.assertGreater(len(vistos), 14)

    def test_quests_dao_o_blueprint_pela_tabela_com_portao(self):
        quests = os.path.join(RAIZ, 'pack', 'config', 'ftbquests', 'quests')
        le = lambda pasta: '\n'.join(Path(p).read_text(encoding='utf-8') for p in glob.glob(os.path.join(quests, pasta, '*.snbt')))      # noqa: E731
        t, premios = le('chapters'), le('reward_tables')
        self.assertGreaterEqual(t.count('/loot give {p} loot apocalypse:pools/projetos'), 6)
        self.assertTrue(os.path.isfile(os.path.join(DADOS, 'apocalypse', 'loot_tables', 'pools', 'projetos.json')))
        with open(os.path.join(quests, 'reward_tables', 'oficina.snbt'), encoding='utf-8') as f:
            self.assertNotIn('precision_mechanism', f.read())
        for m in re.findall(r'table_id: (\d+)L', t):
            self.assertIn('%016X' % int(m), premios)

    def test_apotheosis_pouca_magia_e_nenhuma_nos_moveis(self):
        with open(os.path.join(RAIZ, 'pack', 'config', 'apotheosis', 'adventure.cfg'), encoding='utf-8') as f:
            t = f.read()

        def chance(regra, tabela):
            dominio, caminho = tabela.split(':')
            for l in re.search(r'S:"%s" <(.*?)>' % regra, t, re.S)[1].split():
                p, _, n = l.rpartition('|')
                d, _, q = p.rpartition(':')
                if d in ('', dominio) and re.fullmatch(q, caminho):
                    return float(n)
            return 0
        for tab, quer in (('minecraft:chests/simple_dungeon', (.05, .05, .03)), ('nolandoapocalypse:chests/prison_common', (.05, .05, .03)), ('apocalypse:registro/grupo_herramienta', (0, 0, 0))):
            self.assertEqual(tuple(chance(r, tab) for r in ('Affix Item Loot Rules', 'Affix Convert Loot Rules', 'Gem Loot Rules')), quer, tab)

    def test_radio_do_cinto_sai_de_bau_e_da_quest_da_torre(self):
        with open(os.path.join(RAIZ, 'pack', 'config', 'ftbquests', 'quests', 'chapters', 'catadores.snbt'), encoding='utf-8') as f:
            self.assertIn('nolandoapocalypse:radio', f.read())
        for tipo in ('delegacia', 'militar', 'posto'):
            with open(os.path.join(DADOS, 'apocalypse', 'loot_tables', 'chests', tipo + '.json'), encoding='utf-8') as f:
                self.assertIn('apocalypse:pools/radio', f.read())

    def test_predio_com_nome_de_comodo_so_tem_linha_por_comodo(self):
        """a linha geral de um prédio valeria também para o cômodo de mesmo nome nos outros prédios"""
        self.assertEqual([k for k in R['TABLA'] if k.split('|')[-1] in DOIS_SENTIDOS], [])

    def test_suporte_que_mostra_armas_da_sempre_uma(self):
        for k in [k for k in R['TABLA'] if k.split('|')[0] == 'armero']:
            self.assertEqual((sum(R['TABLA'][k].values()), {g[:5] for g in R['TABLA'][k]}), (1000, {'arma_'}), k)
        self.assertEqual([c['id'] for c in G['arma_policia'] if c['portao']], [])        # a que o registro.js dá quando a sorteada ainda espera um capítulo

    def test_so_nasce_cheio_o_suporte_que_vai_dar_arma(self):
        """armeria: um dos três. Posto militar e acampamento: às vezes. Todos os outros nascem saqueados"""
        cheios, todos = {}, 0
        for p in glob.glob(os.path.join(DADOS, 'apocalypse', 'lostcities', 'palettes', '*.json')):
            with open(p, encoding='utf-8') as f:
                for e in json.load(f)['palette']:
                    bs = e.get('blocks') or [{'random': 128, 'block': e.get('block', '')}]
                    if any('weapon_rack' in b['block'] for b in bs):
                        todos += 1
                        self.assertEqual(sum(b['random'] for b in bs), 128, p)
                        n = sum(b['random'] for b in bs if not b['block'].startswith('doomsday_decoration:weapon_rack_4'))
                        if n:
                            cheios.setdefault(os.path.basename(p)[:-5], []).append(n)
        self.assertEqual((todos, cheios), (12, {'cinder_armeria': [128], 'cinder_campamento': [4], 'pueblo_puesto': [13], 'puesto': [13]}))

    def test_predio_que_copia_outro_fica_com_as_linhas_dele(self):
        T = R['TABLA']
        self.assertEqual(T['cajon|cantera'], T['cajon|mina'])
        self.assertEqual(T['alacena|campamento_militar'], T['alacena|cuartel'])
        self.assertEqual(T['papeles|campamento_militar'], T['papeles|puesto'])
        self.assertEqual(T['herramientas|radio.torre'], T['herramientas|subestacion'])
        self.assertNotEqual(T['gondola|ferreteria'], T['gondola'])

    def test_cada_linha_da_matriz_tem_uma_chave_so(self):
        """`a|x,a|y  grupos` viraria uma chave que nenhum móvel procura, sem erro nenhum"""
        self.assertEqual([k for k in R['TABLA'] if not re.fullmatch(r'\w+(\|\w+(\.\w+)?)?', k)], [])

    def test_municao_ganha_o_tipo_antes_da_quantidade(self):
        """o set_count corta na pilha máxima do item, e munição do TaCZ sem tipo empilha 1: saía sempre uma bala só"""
        def olha(o, onde):
            if isinstance(o, dict):
                f = [x['function'].split(':')[-1] for x in o.get('functions', []) if 'function' in x]
                if str(o.get('name', '')).startswith('tacz:') and 'set_count' in f and 'set_nbt' in f[f.index('set_count'):]:
                    ruins.append(onde)
                o = list(o.values())
            if isinstance(o, list):
                for v in o:
                    olha(v, onde)
        ruins = []
        for p in glob.glob(os.path.join(DADOS, '*', 'loot_tables', '**', '*.json'), recursive=True):
            with open(p, encoding='utf-8') as arq:
                olha(json.load(arq), os.path.relpath(p, DADOS))
        self.assertEqual(sorted(set(ruins)), [])

    def test_parede_de_espelhos_da_academia_nao_cura_como_um_hospital(self):
        """são nove espelhos juntos e cada um conta como armário de remédio: os nove valem um"""
        T = R['TABLA']
        self.assertLessEqual(T['botiquin|gimnasio.gimnasio']['cura'] * 9, T['botiquin']['cura'] * 1.1)


if __name__ == '__main__':
    unittest.main()
