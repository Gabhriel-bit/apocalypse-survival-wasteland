"""Guia de campo (Patchouli): os três idiomas têm as mesmas páginas, nada aponta para o vazio a primeira quest entrega o livro
e o texto diz o mesmo que as receitas e os nomes do pack."""
import glob
import json
import os
import re
import struct
import unittest
import zlib

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PACK = os.path.join(RAIZ, 'pack')
LIVRO = os.path.join(PACK, 'patchouli_books', 'guia_de_campo')
IDIOMAS = ('en_us', 'es_es', 'pt_br')


def le(*p):
    with open(os.path.join(*p), encoding='utf-8') as f:
        return json.load(f)


def arquivos(idioma, tipo):
    d = os.path.join(LIVRO, idioma, tipo)
    return {os.path.relpath(p, d).replace(os.sep, '/')[:-5]: le(p)
            for p in glob.glob(os.path.join(d, '**', '*.json'), recursive=True)}



def larguras_da_letra():
    """Largura de cada letra, como o jogo mede: a última coluna pintada mais 1. A letra comum vem do pack Interface."""
    with open(os.path.join(PACK, 'resourcepacks', 'Apocalypse Survival - Interface', 'assets', 'minecraft', 'textures', 'font', 'ascii.png'), 'rb') as f:
        d = f.read()
    w, h, bits, cor = struct.unpack('>IIBB', d[16:26])
    assert (w, h, bits, cor) == (128, 128, 8, 6), 'ascii.png mudou de formato'
    pos, junto = 8, b''
    while pos < len(d):
        n = struct.unpack('>I', d[pos:pos + 4])[0]
        if d[pos + 4:pos + 8] == b'IDAT':
            junto += d[pos + 8:pos + 8 + n]
        pos += n + 12
    cru, linhas, antes = zlib.decompress(junto), [], bytearray(w * 4)
    for y in range(h):
        i = y * (w * 4 + 1)
        filtro, l = cru[i], bytearray(cru[i + 1:i + 1 + w * 4])
        for x in range(len(l)):
            a, b, c = l[x - 4] if x > 3 else 0, antes[x], antes[x - 4] if x > 3 else 0
            p = a + b - c
            perto = min((abs(p - a), 0, a), (abs(p - b), 1, b), (abs(p - c), 2, c))[2]
            l[x] = (l[x] + (0, a, b, (a + b) // 2, perto)[filtro]) & 255
        linhas.append(l)
        antes = l
    larg = {}
    for n in range(33, 127):
        x0, y0 = n % 16 * 8, n // 16 * 8
        larg[chr(n)] = max(x for x in range(8) for y in range(8) if linhas[y0 + y][(x0 + x) * 4 + 3]) + 2
    larg[' '] = 4
    # acentos: medidos na letra do Minecraft 1.20.1, que o pack não troca
    larg.update({c: 6 for c in 'áéóúñüàâãçêôõÁÉÓÚÑÀÂÃÇÊÔÕ¿'})
    larg.update({'í': 3, 'Í': 4, '¡': 2})
    return larg


class GuiaDeCampo(unittest.TestCase):
    def test_titulos_cabem_na_pagina(self):
        # o Patchouli centra o título numa página de 116 pixels e não corta nem diminui: o que passa cai na página do lado
        larg = larguras_da_letra()
        mede = lambda t: sum(larg[c] for c in t)
        self.assertEqual([mede('How to see a recipe'), mede('Cómo ver una receta')], [100, 106])    # medidos em foto do jogo
        longos = []
        for i in IDIOMAS:
            for nome, e in arquivos(i, 'entries').items():
                for t in [e['name']] + [p['title'] for p in e['pages'] if p.get('title')]:
                    if mede(t) > 115:
                        longos.append('%s %s: "%s" mede %d' % (i, nome, t, mede(t)))
        self.assertEqual(longos, [])

    def test_nome_e_capa_nos_tres_idiomas(self):
        livro = le(LIVRO, 'book.json')
        for i in IDIOMAS:
            lang = le(PACK, 'kubejs', 'assets', 'apocalypse_guia', 'lang', i + '.json')
            self.assertTrue(lang[livro['name']] and lang[livro['landing_text']], i)

    def test_mesmas_entradas_nos_tres_idiomas(self):
        for tipo in ('categories', 'entries'):
            nomes = [set(arquivos(i, tipo)) for i in IDIOMAS]
            self.assertTrue(nomes[0])
            self.assertEqual(nomes[0], nomes[1])
            self.assertEqual(nomes[0], nomes[2])

    def test_categorias_e_links_existem(self):
        for i in IDIOMAS:
            cats, ents = arquivos(i, 'categories'), arquivos(i, 'entries')
            for nome, e in ents.items():
                self.assertIn(e['category'].split(':')[1], cats, nome)
                self.assertTrue(e['name'] and e['pages'], nome)
                for p in e['pages']:
                    for alvo in re.findall(r'\$\(l:patchouli:([^)#]+)', p.get('text', '')):
                        self.assertIn(alvo, ents, '%s %s' % (i, nome))

    def test_texto_sem_marca_por_trocar(self):
        for i in IDIOMAS:
            for nome, e in arquivos(i, 'entries').items():
                for p in e['pages']:
                    self.assertNotRegex(p.get('text', ''), r'[{}]|\*\*|\]\(', '%s %s' % (i, nome))

    def test_porcento_dobrado(self):
        """O livro é i18n: o jogo passa nome, título e texto pelo formatador, e um % sozinho vira "Format error:" no alto da página."""
        self.assertTrue(le(LIVRO, 'book.json')['i18n'])

        def textos(x):
            if isinstance(x, dict):
                x = list(x.values())
            return [x] if isinstance(x, str) else [t for y in x for t in textos(y)] if isinstance(x, list) else []
        vistos = 0
        for i in IDIOMAS:
            lang = le(PACK, 'kubejs', 'assets', 'apocalypse_guia', 'lang', i + '.json')
            for nome, e in [('lang', lang), *arquivos(i, 'categories').items(), *arquivos(i, 'entries').items()]:
                for t in textos(e):
                    vistos += t.count('%%')
                    self.assertNotIn('%', t.replace('%%', ''), '%s %s: %s' % (i, nome, t))
        self.assertTrue(vistos)

    def test_primeira_quest_entrega_o_livro(self):
        with open(os.path.join(PACK, 'config', 'ftbquests', 'quests', 'chapters', 'dia_zero.snbt'), encoding='utf-8') as f:
            t = f.read()
        self.assertEqual(t.count('"patchouli:book": "patchouli:guia_de_campo"'), 1)


# Como cada idioma chama as coisas de que as receitas de água falam
AGUA = {
    'en_us': {'fornalha': r'\bfurnace', 'fogueira': r'\bcampfire', 'garrafas': r'\bbottles', 'cantil': r'\bcanteen', 'misturador': r'Create mixer', 'carvao': r'Charcoal', 'segundos': r'(\d+) seconds'},
    'es_es': {'fornalha': r'\bhorno', 'fogueira': r'\bfogata', 'garrafas': r'\bbotellas', 'cantil': r'\bcantimplora', 'misturador': r'mezcladora de Create', 'carvao': r'Carbón vegetal', 'segundos': r'(\d+) segundos'},
    'pt_br': {'fornalha': r'\bfornalha', 'fogueira': r'\bfogueira', 'garrafas': r'\bgarrafas', 'cantil': r'\bcantil', 'misturador': r'misturador do Create', 'carvao': r'Carvão Vegetal', 'segundos': r'(\d+) segundos'},
}
NEGA = r"(?i)\b(not|no|não|nunca|never)\b|n't\b"
LIMPA = 'legendarysurvivaloverhaul:purified_water_bottle'
CANTIL = r'legendarysurvivaloverhaul:(large_)?canteen'


def script(*p):
    with open(os.path.join(PACK, 'kubejs', *p), encoding='utf-8') as f:
        return re.sub(r'(?m)^\s*//.*$', '', f.read())


def receitas(tipo):
    """Os event.custom({...}) de um tipo, em qualquer script do servidor."""
    achadas = []
    for p in glob.glob(os.path.join(PACK, 'kubejs', 'server_scripts', '**', '*.js'), recursive=True):
        for bloco in re.findall(r'event\.custom\(\{.*?\n\s*\}\)', script('server_scripts', os.path.relpath(p, os.path.join(PACK, 'kubejs', 'server_scripts'))), re.S):
            if re.search(r"type: '%s'" % re.escape(tipo), bloco):
                achadas.append(bloco)
    return achadas


def limpo(texto):
    return re.sub(r'\$\([^)]*\)', ' ', texto).replace('%%', '%')


def paginas(idioma):
    for nome, e in arquivos(idioma, 'entries').items():
        for p in e['pages']:
            yield nome, limpo(p.get('title', '') + '. ' + p.get('text', ''))


def frases(texto):
    return re.split(r'(?<=[.?!:])\s+', texto)


def erros_da_agua(idioma, textos, fogueira, segundos, cantil_na_fogueira, misturador):
    """O que o guia diz da água e as receitas desmentem. textos: [(entrada, texto da página)]."""
    a, erros, ensina = AGUA[idioma], [], 0
    tem = lambda que, t: re.search(a[que], t, re.I)
    for nome, t in textos:
        if tem('fornalha', t) and tem('garrafas', t):     # página que ensina a ferver garrafas
            ensina += 1
            if fogueira != bool(tem('fogueira', t)):
                erros.append('%s: %s' % (nome, 'esquece a fogueira' if fogueira else 'fala de fogueira, e não há receita'))
        for f in frases(t):
            if tem('fogueira', f) and re.search(NEGA, f):
                erros.append('%s: nega a fogueira: %s' % (nome, f))
            s = re.search(a['segundos'], f) if tem('fogueira', f) else None
            if s and int(s.group(1)) != segundos:
                erros.append('%s: a fogueira leva %s s: %s' % (nome, segundos, f))
            if tem('fogueira', f) and tem('cantil', f) and not cantil_na_fogueira:
                erros.append('%s: cantil na fogueira: %s' % (nome, f))
            if tem('misturador', f) and not (misturador and tem('carvao', f)):
                erros.append('%s: a receita do misturador é outra: %s' % (nome, f))
    return erros + ([] if ensina else ['nenhuma página ensina a ferver água'])


def nomes_traduzidos(idioma):
    """Nome em inglês -> nome no idioma, dos itens e blocos que o pack traduz."""
    r, proprios = {}, {}
    for p in glob.glob(os.path.join(PACK, 'kubejs', 'startup_scripts', '*.js')):
        t = script('startup_scripts', os.path.basename(p))
        for i, n in re.findall(r"event\.create\('(\w+)'[^)]*\)\s*\.displayName\('([^']+)'\)", t) + re.findall(r"\b[A-Z]\('(\w+)', '([^']+)'", t):
            proprios[i] = n
    for p in glob.glob(os.path.join(PACK, 'kubejs', 'assets', '*', 'lang', idioma + '.json')):
        ingles = os.path.join(os.path.dirname(p), 'en_us.json')
        ingles = le(ingles) if os.path.exists(ingles) else {}
        for chave, nome in le(p).items():
            m = re.fullmatch(r'(?:item|block)\.(\w+)\.(\w+)', chave)
            if not m:
                continue
            en = ingles.get(chave) or (proprios.get(m.group(2)) if m.group(1) == 'kubejs' else None) or m.group(2).replace('_', ' ').title()
            if en.lower() != nome.lower():
                r[en] = nome
    return r


class GuiaDizOMesmoQueOPack(unittest.TestCase):
    def setUp(self):
        fogueira = receitas('minecraft:campfire_cooking')
        agua = [b for b in fogueira if LIMPA in b]
        tempo = [int(re.search(r'cookingtime: (\d+)', b).group(1)) // 20 for b in agua]
        mist = [b for b in receitas('create:mixing') if LIMPA in b]
        self.fatos = (bool(agua), tempo[0] if tempo else None, any(re.search(CANTIL, b) for b in fogueira),
                      bool(mist) and 'minecraft:charcoal' in mist[0] and 'minecraft:glass_bottle' in mist[0])

    def test_agua_como_nas_receitas(self):
        self.assertTrue(receitas('create:mixing'), 'o leitor de receitas não achou nada: projetos.js mudou de forma')
        for i in IDIOMAS:
            self.assertEqual(erros_da_agua(i, list(paginas(i)), *self.fatos), [], i)

    def test_a_prova_da_agua_reprova_o_que_ja_esteve_errado(self):
        fatos = (True, 30, False, True)
        for i, t in [('en_us', 'Put water bottles in a furnace to purify them.'), ('es_es', 'Pon botellas de agua en un horno para purificarlas.'),
                     ('pt_br', 'Coloque garrafas de água numa fornalha pra purificar.'),
                     ('en_us', "Put water bottles in a furnace. A campfire doesn't work."), ('es_es', 'Pon botellas en un horno. La fogata no sirve.'),
                     ('pt_br', 'Coloque garrafas numa fornalha. A fogueira não funciona.'), ('es_es', 'Pon botellas en un horno. Una fogata las hierve en 10 segundos.')]:
            self.assertEqual(len(erros_da_agua(i, [('x', t)], *fatos)), 1, t)
        certo = 'Pon botellas en un horno. Una fogata las hierve en 30 segundos.'
        self.assertEqual(erros_da_agua('es_es', [('x', certo)], *fatos), [])
        self.assertEqual(len(erros_da_agua('es_es', [('x', certo)], False, None, False, True)), 1 + 1)      # sem a receita: a menção e o tempo

    def test_objetos_com_o_nome_que_o_jogo_mostra(self):
        for i in ('es_es', 'pt_br'):
            nomes = nomes_traduzidos(i)
            for en in ('Water Purifier', 'Canteen', 'Large Canteen', 'Mutant Core', 'Caution Charm'):
                self.assertIn(en, nomes, i)
            for entrada, t in paginas(i):
                sobra = [en for en in nomes if ' ' in en or en == 'Canteen' if re.search(r'\b%s\b' % re.escape(en), t)]
                self.assertEqual(sobra, [], '%s %s: em inglês, e o pack traduz' % (i, entrada))

    def test_frase_da_cura_igual_a_do_jogo(self):
        for i in IDIOMAS:
            frase = le(PACK, 'config', 'hordes', 'assets', 'hordes', 'lang', i + '.json')['tooltip.hordes.cure']
            self.assertTrue(any(frase in t for n, t in paginas(i) if n == 'sobrevivir/infeccion'), '%s: %s' % (i, frase))

    def test_amuleto_se_le_no_cinto(self):
        """Com o cinto ligado, mob_senses_hud.js não desenha o painel: o ruído e a luz se leem no amuleto, com N."""
        self.assertIn('global.CINTURON = true', script('startup_scripts', 'cinturon.js'))
        self.assertIn('if (global.CINTURON) return', script('startup_scripts', 'mob_senses_hud.js'))
        self.assertIn('kubejs:amuleto_alerta', le(PACK, 'kubejs', 'data', 'curios', 'tags', 'items', 'tool_belt.json')['values'])
        for i in IDIOMAS:
            nome = 'Caution Charm' if i == 'en_us' else le(PACK, 'kubejs', 'assets', 'kubejs', 'lang', i + '.json')['item.kubejs.amuleto_alerta']
            t = [t for n, t in paginas(i) if nome in t]
            self.assertTrue(t and all(re.search(r'\bN\b', x) for x in t), i)
            self.assertFalse([x for _, x in paginas(i) if re.search(r'Caution / Noise|Alerta / (Ruido|Barulho)', x)], i)

    def test_coracoes_que_se_perdem_ao_morrer(self):
        """Só caem os do Heart Piece; os do Eternal Heart e do Heart Container ficam (no servidor: suíte eq_coracoes)."""
        perde = {'en_us': r'You lose the hearts from Heart Pieces\. +You keep those from Eternal Hearts and Heart Containers\.',
                 'es_es': r'Pierdes los corazones de %s\. +Los de %s y %s, no\.', 'pt_br': r'Você perde os corações de %s\. +Os de %s e %s, não\.'}
        for i in IDIOMAS:
            n = {} if i == 'en_us' else le(PACK, 'kubejs', 'assets', 'simple_hearts', 'lang', i + '.json')
            molde = perde[i] % tuple(n['item.simple_hearts.' + k] for k in ('heart_piece', 'eternal_heart', 'heart_container')) if n else perde[i]
            self.assertTrue(any(re.search(molde, t) for nome, t in paginas(i) if nome == 'sobrevivir/muerte_y_radios'), i)
            self.assertFalse([t for _, t in paginas(i) if re.search(r'(?i)all your hearts|todos tus corazones|todos os corações', t)], i)

    def test_curas_da_infeccao(self):
        """As quatro curas do pack estão no guia, com o nome do jogo, e nenhum kit médico passa por cura."""
        tag = le(PACK, 'config', 'hordes', 'data', 'hordes', 'tags', 'items', 'infection_cures.json')['values']
        vacinas = dict(re.findall(r"rightClicked\('kubejs:(\w+)', event => lzVacina\(event, (\w+)", script('server_scripts', 'lazaro.js')))
        self.assertEqual((sorted(tag), sorted(vacinas)), (['minecraft:enchanted_golden_apple', 'minecraft:golden_apple'], ['cura_definitiva', 'vacina_prototipo']))
        minutos = int(re.search(r'const %s = (\d+)' % vacinas['vacina_prototipo'], script('server_scripts', 'lazaro.js')).group(1)) // 1200
        for kit in ('blood_pack', 'carfak', 'cms', 'surv12', 'ibuprofen'):
            tira = le(PACK, 'kubejs', 'data', 'lrtactical', 'index', 'consumable', kit + '.json')
            self.assertNotRegex(json.dumps(tira), r'@harmful|@all|hordes:', kit)
        macas = {'en_us': ('Golden Apple', 'Enchanted Golden Apple'), 'es_es': ('Manzana dorada', 'Manzana dorada encantada'), 'pt_br': ('Maçã Dourada', 'Maçã Dourada Encantada')}
        frase = {'en_us': (r'%s\. +[^•]*Cures you and protects you for %d minutes', r"Medical kits don't cure it, and neither does the %s\."),
                 'es_es': (r'%s\. +[^•]*Te cura y te protege %d minutos', r'Los kits médicos no la curan, y la %s tampoco\.'),
                 'pt_br': (r'%s\. +[^•]*Cura e te protege por %d minutos', r'Os kits médicos não curam, e a %s também não\.')}
        for i in IDIOMAS:
            n = lambda mod, k, en: en if i == 'en_us' else le(PACK, 'kubejs', 'assets', mod, 'lang', i + '.json')['item.%s.%s' % (mod, k)]
            vacina, cura = n('kubejs', 'vacina_prototipo', 'Prototype Vaccine'), n('kubejs', 'cura_definitiva', 'Definitive Cure')
            crus = ''.join(p.get('text', '') for p in arquivos(i, 'entries')['sobrevivir/infeccion']['pages'])
            for nome in (*macas[i], vacina, cura):
                self.assertIn('$(li)$(l)%s.$()' % nome, crus, i)
            t = ' '.join(x for nome, x in paginas(i) if nome == 'sobrevivir/infeccion')
            self.assertRegex(t, frase[i][0] % (vacina, minutos))
            self.assertRegex(t, frase[i][1] % n('lrtactical', 'blood_pack', 'Blood Pack'))

    def test_presente_da_primeira_quest(self):
        with open(os.path.join(PACK, 'config', 'ftbquests', 'quests', 'chapters', 'dia_zero.snbt'), encoding='utf-8') as f:
            t = f.read()
        paes, tochas = (int(re.search(r'count: (\d+), item: \{ Count: 1b, id: "minecraft:%s" \}' % x, t).group(1)) for x in ('bread', 'torch'))
        for i, molde in (('en_us', r'\b%d loaves of bread and %d torches'), ('es_es', r'\b%d panes y %d antorchas'), ('pt_br', r'\b%d pães e %d tochas')):
            self.assertTrue(any(re.search(molde % (paes, tochas), x) for _, x in paginas(i)), i)


if __name__ == '__main__':
    unittest.main()
