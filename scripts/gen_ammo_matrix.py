"""Gera o Round Assembler: receitas da máquina, itens (jogos de estojos) e documentação.

Uso:  python -I scripts/gen_ammo_matrix.py <pasta-com-os-jars>
      (ex.: tools/jarcache, onde scripts/fetch.py baixa os jars do pack)

Saídas (geradas, não edite à mão):
  pack/kubejs/startup_scripts/ammo_matrix_itens.js     um jogo de estojos por munição (um desenho por nível)
  pack/kubejs/server_scripts/ammo_matrix_receitas.js   receita de bancada de cada jogo de estojos e receita
                                                       da máquina (tipo kubejs:ammo_matrix do Multiblocked2) por munição
  kubejs/assets/{kubejs,apocalypse}/lang/*.json        nomes e textos, por round_assembler_textos.py (o nome do item está só lá)
  docs/AMMO_MATRIX.md                                  tabelas (níveis, ingredientes, materiais, energia)

Cada munição da Gun Smith Table (TaCZ + Daffa's Arsenal; o LesRaisins não tem munição) ganha:
- um jogo de estojos (kubejs:ammo_matrix_recipe_<pack>_<calibre>), feito na bancada com botões de madeira e o metal
  do nível: ferro (1), bronze (2), latão (3) ou Heavy Plate (4). O 3 leva também um processador lógico do AE2; o 4, um
  circuito avançado do Mekanism e um processador de engenharia do AE2. O corante no centro é o código de cor da munição
  dentro do nível e torna cada receita única (sem usar munição). O nível (1-4) é o tier da primeira arma que usa a
  munição (docs/TIERS.md);
- uma receita no Round Assembler: o jogo de estojos vai no slot próprio e um é gasto por lote; os materiais
  vão no grid em qualquer ordem. Os materiais são os mesmos da antiga Matriz de Munição: os da Gun Smith Table em
  escala, com lingotes/lapis/redstone em bloco (9) e pólvora em "large gunpowder pile" do Create: TaCZ Automation
  (6), no máximo 8 pilhas, sem sair mais barato que a Gun Smith Table (100% a 125%). Munições pesadas usam aço, como
  em receitas.js (HEAVY abaixo precisa acompanhar aquele arquivo).

Energia: base = Advanced Crushing Factory do Mekanism sem upgrades (5 processos x 50 J/t = 250 J/t = 100 FE/t);
tempo = 200 ticks do crusher com a velocidade reduzida em 40% (200 / 0,6 = 333 ticks por operação); os upgrades
são aplicados em ammo_matrix_maquina.js com as fórmulas do Mekanism sobre essa base.
"""
import glob
import itertools
import json
import math
import os
import re
import sys
import zipfile
from statistics import median

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_tiers import jsonc  # noqa: E402
from round_assembler_textos import NOME, PLURAL, escrever  # noqa: E402  (o nome do item está só lá)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_ITENS = os.path.join(ROOT, 'pack', 'kubejs', 'startup_scripts', 'ammo_matrix_itens.js')
OUT_REC = os.path.join(ROOT, 'pack', 'kubejs', 'server_scripts', 'ammo_matrix_receitas.js')
OUT_MD = os.path.join(ROOT, 'docs', 'AMMO_MATRIX.md')
TIERS_MD = os.path.join(ROOT, 'docs', 'TIERS.md')
SLOTS = 8          # mesmo limite da antiga Matriz (custo igual ao de 26.12.4.0)
MAX_INFLACAO = 1.25

# Energia (Mekanism 10.4.16, config do pack): crusher 50 J/t, 200 ticks; Advanced Factory = 5 processos;
# 1 FE = 2,5 J (feConversionRate).
MEK_CRUSHER_J_T, MEK_TICKS, MEK_PROCESSOS, J_POR_FE = 50, 200, 5, 2.5
FE_POR_TICK = int(MEK_CRUSHER_J_T * MEK_PROCESSOS / J_POR_FE)   # 100 FE/t
VELOCIDADE = 0.6                                                 # 40% mais lenta que a fábrica (pedido do dono)
DURACAO = int(MEK_TICKS / VELOCIDADE)                            # 333 ticks

PACKS = [
    ('tacz-forge-*.jar', 'assets/tacz/custom/tacz_default_gun/', 'tacz', 'tacz'),
    ('daffas_arsenal-*.jar', 'addon/daffas/', 'daffas_arsenal', 'daffas'),
]

# Munições sem arma no pack (não aparecem em docs/TIERS.md): nível pelo calibre
# As três últimas só servem em armas retiradas (RETIRADAS em gen_tiers.py): a receita fica para quem já tem a arma
NIVEL_SEM_ARMA = {'tacz:762x25': 1, 'tacz:68x51fury': 2, 'daffas_arsenal:acp45': 2, 'daffas_arsenal:water': 2,
                  'daffas_arsenal:elektrikal': 3}

# Ingredientes das jogos de estojos por nível (D = corante do código de cor da munição, no centro)
# M = o metal do nível. RENDE = quantos saem de cada fabricação: como um é gasto por lote, nos dois primeiros níveis a mesma
# barra rende mais, e o custo por munição fica perto do que era e sobe do nível 1 ao 4 (tabela em docs/AMMO_MATRIX.md)
PADROES = {
    1: (['BMB', 'MDM', 'BMB'], {'B': '#minecraft:wooden_buttons', 'M': '#forge:ingots/iron'}),
    2: (['BMB', 'MDM', 'BMB'], {'B': '#minecraft:wooden_buttons', 'M': '#forge:ingots/bronze'}),
    3: (['BLB', 'MDM', 'B B'], {'B': '#minecraft:wooden_buttons', 'M': '#forge:ingots/brass', 'L': 'ae2:logic_processor'}),
    4: (['BCB', 'MDM', ' E '], {'B': '#minecraft:wooden_buttons', 'M': 'tfmg:heavy_plate', 'C': '#forge:circuits/advanced',
                                'E': 'ae2:engineering_processor'}),
}
RENDE = {1: 4, 2: 3, 3: 1, 4: 1}
# Quanto vale cada coisa em lingotes de ferro: só serve para comparar o custo por munição com o de antes (papel e lixas)
VALE = {
    'minecraft:wooden_buttons': 0.05, 'corante': 0.25, 'forge:ingots/iron': 1, 'forge:ingots/bronze': 1, 'forge:ingots/brass': 1,
    'tfmg:heavy_plate': 1.5, 'ae2:logic_processor': 1.75, 'ae2:engineering_processor': 4.75, 'forge:circuits/advanced': 4,
    'forge:ingots/copper': 1, 'forge:storage_blocks/copper': 9, 'forge:storage_blocks/iron': 9,
    'forge:ingots/steel': 1.5, 'forge:storage_blocks/steel': 13.5, 'forge:gunpowder': 0.5,
    'createtaczauto:large_gunpowder_pile': 4.5, 'forge:gems/lapis': 0.25, 'forge:dusts/redstone': 0.25, 'forge:rods/blaze': 3,
    'forge:crops/potato': 0.1,
}
CUSTO_ANTES = {1: 0.85, 2: 0.95, 3: 2.6, 4: 9.6}   # a receita de papel e lixas, com papel a 0,1 e lixa a 0,15
NOMES_PADRAO = {
    '#minecraft:wooden_buttons': 'botão de madeira', '#forge:ingots/iron': 'lingote de ferro',
    '#forge:ingots/bronze': 'lingote de bronze', '#forge:ingots/brass': 'lingote de latão', 'tfmg:heavy_plate': 'chapa pesada',
    'ae2:logic_processor': 'processador lógico', '#forge:circuits/advanced': 'circuito avançado (Mekanism)',
    'ae2:engineering_processor': 'processador de engenharia',
}
NIVEIS = {1: 'ferro', 2: 'bronze', 3: 'latão', 4: 'chapa pesada'}   # metal da fabricação, da dica e do desenho
# Código de cor: dentro de cada nível, a n-ésima munição (ordem do id) usa o n-ésimo corante (no máximo 16 por nível)
CORANTES = ['red', 'orange', 'yellow', 'lime', 'green', 'cyan', 'light_blue', 'blue', 'purple', 'magenta', 'pink',
            'brown', 'black', 'gray', 'light_gray', 'white']
NOMES_COR = {'red': 'vermelho', 'orange': 'laranja', 'yellow': 'amarelo', 'lime': 'verde-limão', 'green': 'verde',
             'cyan': 'ciano', 'light_blue': 'azul-claro', 'blue': 'azul', 'purple': 'roxo', 'magenta': 'magenta',
             'pink': 'rosa', 'brown': 'marrom', 'black': 'preto', 'gray': 'cinza', 'light_gray': 'cinza-claro',
             'white': 'branco'}

# Munições pesadas: o pack troca cobre por aço (receitas.js). (ns:calibre) -> materiais e lote
HEAVY = {
    'tacz:308': (60, [('forge:ingots/steel', 15), ('forge:gunpowder', 10), ('forge:gems/lapis', 1)]),
    'tacz:338': (18, [('forge:ingots/steel', 12), ('forge:gunpowder', 8), ('forge:gems/lapis', 4)]),
    'tacz:50bmg': (24, [('forge:ingots/steel', 55), ('forge:gunpowder', 20), ('forge:gems/lapis', 12),
                        ('forge:rods/blaze', 1)]),
    'tacz:500mag': (32, [('forge:ingots/steel', 30), ('forge:gunpowder', 10), ('forge:gems/lapis', 5)]),
    'daffas_arsenal:500': (20, [('forge:ingots/steel', 30), ('forge:gunpowder', 20)]),
}

# material -> (ingrediente unitário, ingrediente compactado, unidades por compactado)
COMPACTO = {
    'forge:ingots/copper': ('#forge:ingots/copper', '#forge:storage_blocks/copper', 9),
    'forge:ingots/steel': ('#forge:ingots/steel', '#forge:storage_blocks/steel', 9),
    'forge:ingots/iron': ('#forge:ingots/iron', '#forge:storage_blocks/iron', 9),
    'forge:gems/lapis': ('#forge:gems/lapis', '#forge:storage_blocks/lapis', 9),
    'forge:dusts/redstone': ('#forge:dusts/redstone', '#forge:storage_blocks/redstone', 9),
    'forge:gunpowder': ('#forge:gunpowder', 'createtaczauto:large_gunpowder_pile', 6),
}
# pepitas viram lingotes (9:1)
EQUIV = {'forge:nuggets/iron': ('forge:ingots/iron', 1 / 9)}

NOMES = {
    '#forge:ingots/copper': 'lingote de cobre', '#forge:storage_blocks/copper': 'bloco de cobre',
    '#forge:ingots/steel': 'lingote de aço', '#forge:storage_blocks/steel': 'bloco de aço',
    '#forge:ingots/iron': 'lingote de ferro', '#forge:storage_blocks/iron': 'bloco de ferro',
    '#forge:gems/lapis': 'lápis-lazúli', '#forge:storage_blocks/lapis': 'bloco de lápis',
    '#forge:dusts/redstone': 'redstone', '#forge:storage_blocks/redstone': 'bloco de redstone',
    '#forge:gunpowder': 'pólvora', 'createtaczauto:large_gunpowder_pile': 'monte grande de pólvora (6)',
    '#forge:rods/blaze': 'vara de blaze', '#forge:crops/potato': 'batata',
}


def nome_limpo(s):
    s = re.sub('§.', '', s).strip()
    return re.sub(r'\s+(Bullet|Round|Rounds|Ammo)$', '', s)


def ler_municoes(jar_dir):
    out = {}
    for pat, pre, ns, curto in PACKS:
        jars = glob.glob(os.path.join(jar_dir, pat))
        if not jars:
            sys.exit('jar não encontrado: ' + pat)
        z = zipfile.ZipFile(jars[0])
        lang = {}
        lpath = pre + 'assets/' + ns + '/lang/en_us.json'
        if lpath in z.namelist():
            lang = jsonc(z.read(lpath).decode('utf-8'))
        for name in sorted(z.namelist()):
            if not (name.startswith(pre + 'data/' + ns + '/recipes/ammo/') and name.endswith('.json')):
                continue
            cal = os.path.basename(name)[:-5]
            rec = jsonc(z.read(name).decode('utf-8'))
            idx = jsonc(z.read(pre + 'data/' + ns + '/index/ammo/' + cal + '.json').decode('utf-8'))
            aid = rec['result']['id']
            mats = []
            for m in rec['materials']:
                ing = m['item']
                key = ing.get('tag') or ing.get('item')
                mats.append((key, m.get('count', 1)))
            out[aid] = {'count': rec['result'].get('count', 1), 'mats': mats, 'stack': idx.get('stack_size', 64),
                        'nome': cal, 'titulo': nome_limpo(lang.get(idx.get('name', ''), cal)),
                        'item': 'kubejs:ammo_matrix_recipe_%s_%s' % (curto, cal)}
    for aid, (count, mats) in HEAVY.items():
        out[aid]['count'], out[aid]['mats'] = count, mats
    return out


def niveis():
    """Nível da munição = menor tier de arma que a usa (tabelas de docs/TIERS.md)."""
    nv, cur = dict(NIVEL_SEM_ARMA), None
    for linha in open(TIERS_MD, encoding='utf-8'):
        m = re.match(r'## T(\d)', linha)
        if m:
            cur = int(m.group(1))
            continue
        m = re.match(r'\| `[^`]+`[^|]*\| [^|]+ \| ([a-z_]+:[a-z0-9_]+) \|', linha)
        if m and cur:
            nv[m.group(1)] = min(nv.get(m.group(1), 9), cur)
    return nv


def representacoes(mat, need):
    """Formas de pagar `need` unidades de `mat`: (espaços, custo, [(ingrediente, n)])."""
    if mat in EQUIV:
        mat, k = EQUIV[mat][0], EQUIV[mat][1]
        need = need * k
    if mat in COMPACTO:
        uni, comp, u = COMPACTO[mat]
        res = []
        for b in range(0, int(need // u) + 2):
            rem = max(0, math.ceil(need - b * u - 1e-9))
            partes = ([(comp, b)] if b else []) + ([(uni, rem)] if rem else [])
            res.append((b + rem, b * u + rem, partes))
        return res, need
    ing = mat if ':' in mat and not mat.startswith('forge:') else '#' + mat
    n = math.ceil(need - 1e-9)
    return [(n, n, [(ing, n)])], need


def melhor_receita(a):
    count, mats = a['count'], a['mats']
    melhor = None
    for r in range(min(count, a['stack']), 0, -1):
        s = r / count
        opcoes, needs = [], []
        for mat, c in mats:
            o, need = representacoes(mat, c * s)
            opcoes.append(o)
            needs.append(need)
        for combo in itertools.product(*opcoes):
            slots = sum(x[0] for x in combo)
            if slots == 0 or slots > SLOTS:
                continue
            infl = [x[1] / n for x, n in zip(combo, needs)]
            # a vara de blaze (1 por lote) não divide: fica fora do limite de inflação
            avaliadas = [v for (m, _), v in zip(mats, infl) if m != 'forge:rods/blaze'] or infl
            chave = (max(avaliadas) <= MAX_INFLACAO, r, -sum(avaliadas) / len(avaliadas))
            if melhor is None or chave > melhor[0]:
                melhor = (chave, r, combo, infl)
    _, r, combo, infl = melhor
    partes = [p for x in combo for p in x[2]]
    return r, partes, infl



def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    ammo = ler_municoes(sys.argv[1])
    nv = niveis()
    faltando = [a for a in ammo if a not in nv]
    if faltando:
        sys.exit('munição sem nível (docs/TIERS.md ou NIVEL_SEM_ARMA): %s' % faltando)
    itens, receitas, maquina, md_rec, md_maq = [], [], [], [], []
    nomes_itens = {}
    no_nivel = {}
    lotes = {}
    for aid in sorted(ammo, key=lambda a: (nv[a], a)):
        a, n = ammo[aid], nv[aid]
        cor = CORANTES[no_nivel.setdefault(n, 0)]
        no_nivel[n] += 1
        nome_item = a['item'].split(':')[1]
        r, partes, infl = melhor_receita(a)
        itens.append('  R(%s, %d, %s, %d, %s)' % (json.dumps(nome_item), n, json.dumps(a['titulo']), r, json.dumps(cor)))
        nomes_itens[nome_item] = a['titulo']
        receitas.append('  P(%s, %d, %s, %s)' % (json.dumps(a['item']), n, json.dumps(aid),
                                                 json.dumps('minecraft:%s_dye' % cor)))
        ings = ['%dx %s' % (k, ing) for ing, k in partes]
        maquina.append('  M(%s, %s, %d, %s)' % (json.dumps(aid), json.dumps(a['item']), r, json.dumps(ings)))
        lotes.setdefault(n, []).append((r, sum(k * VALE[ing.lstrip('#')] for ing, k in partes)))
        shape, keys = PADROES[n]
        conta = {}
        for row in shape:
            for ch in row:
                if ch not in 'D ':
                    conta[keys[ch]] = conta.get(keys[ch], 0) + 1
        ing_txt = ', '.join('%d× %s' % (k, NOMES_PADRAO[i]) for i, k in conta.items()) + \
            ', 1× corante %s' % NOMES_COR[cor]
        md_rec.append('| `%s` | %s | %d (%s) | `%s` | %s | %d |' % (aid, a['titulo'], n, NIVEIS[n], a['item'], ing_txt, RENDE[n]))
        orig = ', '.join('%d× %s' % (c, m.split('/')[-1] if '/' in m else m) for m, c in a['mats'])
        nova = ', '.join('%d× %s' % (k, NOMES.get(ing, ing)) for ing, k in partes)
        sem_blaze = [v for (m, _), v in zip(a['mats'], infl) if m != 'forge:rods/blaze']
        custo = '%d%%' % round(100 * max(sem_blaze))
        if len(sem_blaze) < len(infl):
            custo += ' (vara de blaze: 1 por lote)'
        md_maq.append('| `%s` | %d | %s | %s | %s |' % (aid, r, nova, '%d ← %s' % (a['count'], orig), custo))

    js_itens = """// GERADO por scripts/gen_ammo_matrix.py — não edite à mão; ajuste o gerador e rode de novo.
// @N@: um item por munição (pattern da máquina Round Assembler). O desenho muda com o nível (gen_ammo_matrix_art.py).
// Todos levam a tag kubejs:ammo_matrix_recipes (filtro do slot de receita da máquina) e a do nível
// (kubejs:ammo_matrix_recipes/nivel_N); os nomes das tags no JEI estão em assets/kubejs/lang.

StartupEvents.registry('item', event => {
  // Nome e tooltip traduzíveis (assets/kubejs/lang, textos de scripts/round_assembler_textos.py):
  // nível e material na cor do nível, munição e quantidade por lote, código de cor (corante, na cor dele) e uso.
  const DyeColor = Java.loadClass('net.minecraft.world.item.DyeColor')
  const T = 'tooltip.kubejs.ammo_matrix_recipe.'
  const COR_NIVEL = ['', 'white', 'yellow', 'gold', 'aqua']
  const R = (id, nivel, titulo, qtd, corante) => {
    const cor = DyeColor.byName(corante, DyeColor.WHITE).getTextColor()
    event.create(id)
      .texture('kubejs:item/ammo_matrix_recipe_' + nivel)
      .maxStackSize(16)
      .rarity(nivel >= 4 ? 'epic' : nivel == 3 ? 'rare' : nivel == 2 ? 'uncommon' : 'common')
      .tag('kubejs:ammo_matrix_recipes')
      .tag('kubejs:ammo_matrix_recipes/nivel_' + nivel)
      .tooltip(Text.translate(T + 'nivel', String(nivel), Text.translate(T + 'material.' + nivel))[COR_NIVEL[nivel]]())
      .tooltip(Text.translate(T + 'produz', Text.of(qtd + '× ' + titulo).white()).gray())
      .tooltip(Text.translate(T + 'cor', Text.translate('color.minecraft.' + corante).color(cor)).gray())
      .tooltip(Text.translate(T + 'uso').darkGray())
  }
%s
})
""" % '\n'.join(itens)
    js_rec = """// GERADO por scripts/gen_ammo_matrix.py — não edite à mão; ajuste o gerador e rode de novo.
// Round Assembler (máquina do Multiblocked2, tipo de receita kubejs:ammo_matrix; ver ammo_matrix_maquina.js):
// - P: receita de bancada de cada @N@ (rende RENDE[nível]): botões de madeira e o metal do nível; os níveis altos levam
//   processadores do AE2 e circuito avançado do Mekanism, com 1 corante no centro: o código de cor da munição no
//   nível, que torna cada receita única (teste: comando /ammomatrix_teste receitas). Nenhuma usa munição.
// - M: receita da máquina. O @N@ é a 1ª entrada (slot próprio) e um é gasto a cada lote; os
//   materiais (os mesmos da antiga Matriz de Munição, 100-125%% da Gun Smith Table) entram no grid em qualquer ordem.
//   Base: %d FE/t (Advanced Crushing Factory sem upgrades) por %d ticks (upgrades: ammo_matrix_maquina.js).
// Tabelas em docs/AMMO_MATRIX.md.

ServerEvents.recipes(event => {
  const PADROES = %s
  const RENDE = %s
  const P = (item, nivel, ammo, corante) => {
    const [shape, keys] = PADROES[nivel]
    const k = Object.assign({}, keys)
    k.D = corante
    event.shaped(Item.of(item, RENDE[nivel]), shape, k).id('apocalypse:ammo_matrix/receita/' + ammo.replace(':', '/'))
  }
  const M = (ammo, item, count, ings) => {
    event.recipes.kubejs.ammo_matrix()
      .duration(%d)
      // 1ª entrada = @N@ (slot de receita no JEI: @item_import_0), depois os materiais (@item_import_1..)
      .inputItems(item)
      .inputItems(ings)
      .perTick(true).inputFE(%d).perTick(false)
      // strongNBT: o outputItems do MBD2 converte ItemStack em Ingredient e perderia o NBT (sairia tacz:ammo sem AmmoId)
      .outputItems(Item.of('tacz:ammo', '{AmmoId:"' + ammo + '"}').strongNBT().withCount(count))
      // id no namespace da categoria (kubejs:ammo_matrix): o JEI não acrescenta "Recipe By" ao tooltip da saída
      .id('kubejs:ammo_matrix/' + ammo.replace(':', '/'))
  }
%s

%s
  console.info('[Apocalypse] Round Assembler: %d @P@ e %d receitas da máquina')
})
""" % (FE_POR_TICK, DURACAO, json.dumps({n: [s, k] for n, (s, k) in PADROES.items()}), json.dumps(RENDE), DURACAO, FE_POR_TICK,
       '\n'.join(receitas), '\n'.join(maquina), len(receitas), len(maquina))
    open(OUT_ITENS, 'w', encoding='utf-8', newline='\n').write(js_itens.replace('@N@', NOME).replace('@P@', PLURAL))
    escrever(nomes_itens)
    open(OUT_REC, 'w', encoding='utf-8', newline='\n').write(js_rec.replace('@N@', NOME).replace('@P@', PLURAL))

    porn = {n: sum(1 for a in ammo if nv[a] == n) for n in (1, 2, 3, 4)}
    padroes_md = '\n'.join('| %d (%s) | `%s` | %s | %d |' % (
        n, NIVEIS[n], ' / '.join(s), ', '.join('%s = %s' % (c, NOMES_PADRAO[i]) for c, i in k.items()) +
        ', D = corante do código de cor', RENDE[n]) for n, (s, k) in PADROES.items())
    md = MD % {
        'nome': NOME, 'nomes': PLURAL,
        'n': len(ammo), 'n1': porn[1], 'n2': porn[2], 'n3': porn[3], 'n4': porn[4], 'padroes': padroes_md,
        'receitas': '\n'.join(md_rec), 'maquina': '\n'.join(md_maq), 'fe': FE_POR_TICK, 't': DURACAO,
        'fe_lote': format(FE_POR_TICK * DURACAO, ',d').replace(',', '.'), 'mek_t': MEK_TICKS,
        's': ('%.2f' % (DURACAO / 20)).replace('.', ','), 'upg': tabela_upgrades(), 'custo': tabela_custo(lotes),
    }
    open(OUT_MD, 'w', encoding='utf-8', newline='\n').write(md)
    print('%d munições -> %s, %s, %s' % (len(ammo), OUT_ITENS, OUT_REC, OUT_MD))


def custo_do_jogo(n):
    shape, keys = PADROES[n]
    return sum(VALE['corante'] if c == 'D' else VALE[keys[c].lstrip('#')] for linha in shape for c in linha if c != ' ') / RENDE[n]


def tabela_custo(lotes):
    """lotes: nível -> [(balas, valor dos materiais)]. Por munição, a mediana do nível"""
    v = lambda x: ('%.2f' % x).replace('.', ',')
    linhas = []
    for n in sorted(lotes):
        antes, agora = ([(m + j) / b for b, m in lotes[n]] for j in (CUSTO_ANTES[n], custo_do_jogo(n)))
        sobe = [100 * (y / x - 1) for x, y in zip(antes, agora)]
        linhas.append('| %d (%s) | %s | %s | %s | %s | +%.0f%% (de +%.0f%% a +%.0f%%) |' % (
            n, NIVEIS[n], v(CUSTO_ANTES[n]), v(custo_do_jogo(n)), v(median(antes)), v(median(agora)), median(sobe), min(sobe), max(sobe)))
    return '\n'.join(linhas)


def mek_upgrade(s, e):
    """Fórmulas do Mekanism (MekanismUtils.getTicks / getEnergyPerTick, maxUpgradeMultiplier 10, máx. 8)."""
    ticks = max(1, int(DURACAO * 10 ** (-s / 8)))
    fe_t = round(FE_POR_TICK * 10 ** ((2 * s - e) / 8))
    return ticks, fe_t


def tabela_upgrades():
    linhas = []
    for s, e in ((0, 0), (1, 0), (2, 0), (4, 0), (8, 0), (0, 4), (0, 8), (4, 4), (8, 4), (8, 8)):
        t, f = mek_upgrade(s, e)
        seg = ('%.2f' % (t / 20)).replace('.', ',')
        linhas.append('| %d | %d | %d (%s s) | %s | %s |' % (
            s, e, t, seg, format(f, ',d').replace(',', '.'), format(t * f, ',d').replace(',', '.')))
    return '\n'.join(linhas)


MD = """# Round Assembler (gerado por scripts/gen_ammo_matrix.py)

Máquina do pack (Multiblocked2) que fabrica munição com energia. Substitui a antiga Matriz de Munição (26.12.4.0).

- **Receita da máquina**: placa de aço ×4, processador de engenharia (AE2), Gun Smith Table, revestimento de aço
  (Mekanism), mecanismo de precisão (Create) e circuito básico (Mekanism).
- **GUI** (painel escuro de alta tecnologia, com filetes azuis): barra de FE na ponta esquerda, slot do %(nome)s em cima do grid 3x3 de materiais, visor e progresso grande no centro e, à direita, a saída em cima dos slots de
  Speed Upgrade (símbolo ">>" no fundo) e Energy Upgrade (símbolo de raio), que somem quando há upgrade no slot. O visor
  diz o estado (parada, trabalhando, sem energia, saída cheia), o progresso, o tempo que falta, a energia guardada e o
  consumo por tick, no idioma do jogador; a luz do título tem a cor do estado.
- **Bloco**: luzes azuis parado, verdes trabalhando. Trabalhando, as balas andam na esteira, também na canaleta da frente, e a
  prensa bate nelas a cada 1,4 s, no ritmo do som. Tudo é textura animada (`ammo_matrix_cinta` com 8 quadros e
  `ammo_matrix_batida` com 14, feitas por `scripts/gen_ammo_matrix_art.py`): a prensa do modelo ligado já está embaixo, e os
  quadros apagam o que ainda não desceu, por isso o modelo usa `cutout_mipped`. Parado ou sem energia, nada se mexe.
- **Como usar**: %(nome)s da munição no slot próprio + materiais no grid, em qualquer ordem e em
  qualquer slot = lote de munição. **Um %(nome)s é gasto a cada lote**, no começo dele (a máquina é
  reutilizável). O slot aceita até 16.
- **JEI**: categoria própria "Round Assembler" (ícone e catalisador = a máquina), com o mesmo visual da GUI: slot do
  %(nome)s, grid com os materiais, seta, saída com a quantidade, barra de energia e tempo/FE por lote.
- **Automação**: funis, pipes e o Pattern Provider do AE2 (padrão de processamento com 1 %(nome)s + os
  materiais) inserem por qualquer lado: o %(nome)s vai sozinho para o slot próprio (o grid recusa) e
  os materiais para o grid. A saída ejeta sozinha **para baixo** a cada segundo (baú, pipe ou o Pattern Provider,
  que devolve a munição à rede) e também aceita extração por qualquer lado. Montagem típica com AE2: Pattern
  Provider embaixo da máquina (ele insere %(nome)s + materiais e recebe a munição de volta). Com funil: funil em
  cima, baú embaixo. Os slots de upgrade não são expostos à automação.

## Energia

Base = **Advanced Crushing Factory do Mekanism sem upgrades** (Mekanism 10.4.16, config do pack):
Crusher usa 50 J/t por processo e 200 ticks por operação; a fábrica avançada roda 5 processos ao mesmo tempo, então
gasta 5 × 50 = 250 J/t. Com 1 FE = 2,5 J (`feConversionRate`), 250 J/t = **%(fe)d FE/t**.

Tempo: a velocidade base é a da fábrica reduzida em 40%% (× 0,6): %(mek_t)d ticks / 0,6 = **%(t)d ticks** (%(s)s s) por
lote, gastando **%(fe_lote)s FE por lote**. Buffer: 400.000 FE (cabe o lote mais caro, com 8 Speed Upgrades),
entrada de até 20.000 FE/t por qualquer lado.

## Upgrades

Speed Upgrade e Energy Upgrade **do próprio Mekanism**, até 8 de cada (um slot por tipo), com as fórmulas do
Mekanism (`maxUpgradeMultiplier` = 10):

- ticks = %(t)d × 10^(−speed/8) (arredondado para baixo)
- FE/t = 100 × 10^((2 × speed − energy)/8)

| Speed | Energy | Ticks por lote | FE/t | FE por lote |
|---|---|---|---|---|
%(upg)s

## %(nomes)s (%(n)d itens)

Um por munição (TaCZ e Daffa's Arsenal; o LesRaisins não adiciona munição). Nível = tier da primeira arma que usa a
munição (`docs/TIERS.md`): %(n1)d no nível 1, %(n2)d no 2, %(n3)d no 3 e %(n4)d no 4. O desenho é uma bandeja de estojos na cor do
nível (ferro, bronze, latão e chapa pesada). O nome do item está só em `scripts/round_assembler_textos.py`; o id continua
`kubejs:ammo_matrix_recipe_*`, para os mundos que já existem. Na bancada nenhuma usa munição: o corante no centro (código de cor da
munição dentro do nível) torna cada receita única; os outros ingredientes dependem do nível.

| Nível | Formato | Ingredientes | Rende |
|---|---|---|---|
%(padroes)s

| Munição | Nome | Nível | Item | Ingredientes | Rende |
|---|---|---|---|---|---|
%(receitas)s

### Custo

Em lingotes de ferro (`VALE` em `scripts/gen_ammo_matrix.py`), antes (papel e lixas, até a 26.12.7.0) e agora. "Por munição" soma
os materiais do lote e é a mediana do nível.

| Nível | Por jogo, antes | Por jogo, agora | Por munição, antes | Por munição, agora | Sobe |
|---|---|---|---|---|---|
%(custo)s

Nenhum nível chega antes do que chegava. A própria máquina pede processador do AE2, revestimento de aço do Mekanism (com o infusor,
que também faz o bronze) e mecanismo de precisão do Create (de latão), então o metal dos níveis 1 a 3 já está ao alcance de quem a
monta. Os níveis 3 e 4 continuam presos aos processadores do AE2 e ao circuito avançado, como antes.

## Receitas da máquina

Materiais no grid (qualquer ordem) além do %(nome)s (1 por lote). "Custo" é o material que
mais encareceu em relação à Gun Smith Table (100%% = igual), o mesmo da antiga Matriz de Munição (sem contar o
%(nome)s).

| Munição | Lote | Materiais | Gun Smith Table | Custo |
|---|---|---|---|---|
%(maquina)s
"""


if __name__ == '__main__':
    main()
