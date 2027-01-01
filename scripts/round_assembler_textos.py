"""O nome do item que diz ao Round Assembler qual munição fazer, e todos os textos do jogo que o citam.

Uso:  python -X utf8 -I scripts/round_assembler_textos.py       regrava os textos em en_us, pt_br e es_es (e a base das traduções)

Para trocar o nome, mude só NOMES e rode este script, depois gen_ammo_matrix.py (documentação). O id continua kubejs:ammo_matrix_recipe_*,
para os mundos que já existem. As frases não usam artigo nem concordância com o nome: qualquer palavra, masculina ou feminina, serve.
"""
import hashlib
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, 'pack', 'kubejs', 'assets')
BASE = os.path.join(ROOT, 'scripts', 'idiomas_base.json')

# nome, plural e a palavra curta em cima do slot na tela da máquina (até 42 px; testes/unit/round_assembler.test.js mede)
NOMES = {
    'en_us': ('Casing Set', 'Casing Sets', 'Casings'),
    'pt_br': ('Jogo de estojos', 'Jogos de estojos', 'Estojos'),
    'es_es': ('Juego de casquillos', 'Juegos de casquillos', 'Juego'),
}
# o metal de cada nível: o mesmo do desenho e da fabricação (PADROES em gen_ammo_matrix.py)
MATERIAIS = {
    'en_us': ('Iron', 'Bronze', 'Brass', 'Heavy Plate'),
    'pt_br': ('Ferro', 'Bronze', 'Latão', 'Chapa pesada'),
    'es_es': ('Hierro', 'Bronce', 'Latón', 'Placa pesada'),
}
NOME, PLURAL, _ = NOMES['en_us']

ITEM = 'item.kubejs.ammo_matrix_recipe_'
TIP = 'tooltip.kubejs.ammo_matrix_recipe.'
TAG = 'tag.item.kubejs.ammo_matrix_recipes'
# assets/kubejs/lang: {n} nome, {p} plural, {t} palavra da tela
KUBEJS = {
    'en_us': {
        'gui.kubejs.ammo_matrix.pattern': 'Slot for the {n} (each batch uses 1; holds up to 16)',
        'gui.kubejs.ammo_matrix.recipe': '{t}',
        TAG: '{p} (all)', 'nivel': '{p} - Tier %d (%s)',
        TIP + 'nivel': 'Tier %s · %s', TIP + 'produz': 'Makes %s per batch', TIP + 'cor': 'Color code: %s',
        TIP + 'uso': 'Goes in its own slot of the Round Assembler; each batch uses 1.'},
    'pt_br': {
        'gui.kubejs.ammo_matrix.pattern': 'Espaço para {n} (cada lote gasta 1; até 16)',
        'gui.kubejs.ammo_matrix.recipe': '{t}',
        TAG: '{p} (tudo)', 'nivel': '{p} — Nível %d (%s)',
        TIP + 'nivel': 'Nível %s · %s', TIP + 'produz': 'Produz %s por lote', TIP + 'cor': 'Código de cor: %s',
        TIP + 'uso': 'Vai no próprio espaço do Round Assembler; cada lote gasta 1.'},
    'es_es': {
        'gui.kubejs.ammo_matrix.pattern': 'Espacio para {n} (cada tanda gasta 1; caben hasta 16)',
        'gui.kubejs.ammo_matrix.recipe': '{t}',
        TAG: '{p} (todo)', 'nivel': '{p} - Nivel %d (%s)',
        TIP + 'nivel': 'Nivel %s · %s', TIP + 'produz': 'Hace %s por tanda', TIP + 'cor': 'Código de color: %s',
        TIP + 'uso': 'Va en su propio espacio del Round Assembler; cada tanda gasta 1.'},
}
# assets/apocalypse/lang: JEI e missões. As chaves ficaram com o nome antigo; o jogador não as vê
JEI = 'apocalypse.jei.'
MISSAO = 'apocalypse.quest.a_rede.ammo.desc'
APOCALYPSE = {
    'en_us': {
        JEI + 'put_a_round_assembler_recipe_in': 'Put 1 {n} in its slot and the materials in the 3x3 grid, in any order. Each batch uses 1 {n}.',
        JEI + 'round_assembler_recipe_tells_the_round': '{n}: tells the Round Assembler which ammo to make. It goes in its own slot of the machine and each batch uses 1.',
        JEI + 'hoppers_pipes_and_the_ae2_pattern': 'Hoppers, pipes and the AE2 Pattern Provider can feed it from any side: each {n} goes to its own slot. Ammo comes out at the bottom.',
        JEI + 'made_on_the_crafting_table_with': 'Made on the crafting table with wooden buttons, a dye and the metal of its tier: iron, bronze, brass or Heavy Plate. Tiers 3 and 4 also need AE2 processors, and tier 4 a Mekanism advanced circuit.',
        MISSAO: 'The Round Assembler makes ammo with power. Feed it from the pattern provider (a processing pattern with 1 {n} + materials).'},
    'pt_br': {
        JEI + 'put_a_round_assembler_recipe_in': 'Ponha 1 {n} no espaço próprio e os materiais na grade 3x3, em qualquer ordem. Cada lote gasta 1 {n}.',
        JEI + 'round_assembler_recipe_tells_the_round': '{n}: diz ao Round Assembler qual munição fazer. Vai no próprio espaço da máquina e cada lote gasta 1.',
        JEI + 'hoppers_pipes_and_the_ae2_pattern': 'Funis, canos e o provedor de padrões do AE2 podem alimentar por qualquer lado: cada {n} vai para o próprio espaço. A munição sai por baixo.',
        JEI + 'made_on_the_crafting_table_with': 'Fabricação na bancada de trabalho, com botões de madeira, um corante e o metal do nível: ferro, bronze, latão ou Chapa Pesada. Os níveis 3 e 4 também levam processadores do AE2, e o 4 um circuito avançado do Mekanism.',
        MISSAO: 'O Round Assembler faz munição com energia. Alimente pelo provedor de padrões (um padrão de processamento com 1 {n} + materiais).'},
    'es_es': {
        JEI + 'put_a_round_assembler_recipe_in': 'Pon 1 {n} en su espacio y los materiales en la cuadrícula de 3x3, en cualquier orden. Cada tanda gasta 1 {n}.',
        JEI + 'round_assembler_recipe_tells_the_round': '{n}: le dice al Round Assembler qué munición hacer. Va en su propio espacio de la máquina y cada tanda gasta 1.',
        JEI + 'hoppers_pipes_and_the_ae2_pattern': 'Las tolvas, las tuberías y el proveedor de patrones de AE2 pueden alimentarlo por cualquier lado: cada {n} va a su propio espacio. La munición sale por abajo.',
        JEI + 'made_on_the_crafting_table_with': 'Se hace en la mesa de trabajo con botones de madera, un tinte y el metal de su nivel: hierro, bronce, latón o Placa pesada. Los niveles 3 y 4 también llevan procesadores de AE2, y el 4 un circuito avanzado de Mekanism.',
        MISSAO: 'El Round Assembler hace munición con energía. Aliméntalo desde el proveedor de patrones (un patrón de procesamiento con 1 {n} + materiales).'},
}


def troca(s, lang):
    n, p, t = NOMES[lang]
    return s.replace('{n}', n).replace('{p}', p).replace('{t}', t)


def textos(lang):
    """({chave: texto} de assets/kubejs, {chave: texto} de assets/apocalypse) num idioma, sem os nomes dos itens"""
    k = {c: troca(v, lang) for c, v in KUBEJS[lang].items() if c != 'nivel'}
    for n in (1, 2, 3, 4):
        for sep in '/.':                    # o JEI procura o nome da etiqueta das duas formas
            k['%s%snivel_%d' % (TAG, sep, n)] = troca(KUBEJS[lang]['nivel'], lang) % (n, MATERIAIS[lang][n - 1])
        k['%smaterial.%d' % (TIP, n)] = MATERIAIS[lang][n - 1]
    return k, {c: troca(v, lang) for c, v in APOCALYPSE[lang].items()}


def le(p):
    with open(p, encoding='utf-8') as f:
        return json.load(f)


def grava(p, d):
    with open(p, 'w', encoding='utf-8', newline='\n') as f:
        f.write(json.dumps(d, ensure_ascii=False, indent=1 if p == BASE else 2) + '\n')


def junta(d, novo, some=()):
    """troca os textos no lugar, sem mudar a ordem das chaves; as novas vão para o fim"""
    return {**{k: novo.get(k, v) for k, v in d.items() if not k.startswith(tuple(some))}, **{k: v for k, v in novo.items() if k not in d}}


def escrever(titulos=None):
    """titulos: {id do item sem kubejs:, nome da munição}. Sem ele, só troca o nome nos itens que já estão no idioma"""
    for lang in NOMES:
        k, a = textos(lang)
        p = os.path.join(ASSETS, 'kubejs', 'lang', lang + '.json')
        d = le(p)
        itens = {'item.kubejs.' + i: t for i, t in titulos.items()} if titulos else {c: v.split(': ', 1)[1] for c, v in d.items() if c.startswith(ITEM)}
        k.update({c: NOMES[lang][0] + ': ' + t for c, t in itens.items()})
        grava(p, junta(d, k, [c for c in d if c.startswith(ITEM) and c not in itens]))
        p = os.path.join(ASSETS, 'apocalypse', 'lang', lang + '.json')
        grava(p, junta(le(p), a))
    # as três línguas saem daqui juntas: a tradução vale para o inglês de agora
    base, en = le(BASE), textos('en_us')[1]
    for lang in base:
        base[lang].update({c: hashlib.sha1(t.encode()).hexdigest()[:8] for c, t in en.items()})
    grava(BASE, base)


if __name__ == '__main__':
    escrever()
    print('textos de "%s" em %s' % (NOME, ', '.join(NOMES)))
    sys.exit(0)
