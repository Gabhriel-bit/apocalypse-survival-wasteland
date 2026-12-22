"""Gera as receitas de munição da Matriz de Munição (bancada comum, autocraft do AE2).

Uso:  python -I scripts/gen_municao_ae2.py <pasta-com-os-jars>
      (ex.: tools/jarcache, onde scripts/fetch.py baixa os jars do pack)

Saídas:
  pack/kubejs/server_scripts/municao_ae2.js  (receitas shapeless, geradas)
  docs/MUNICAO_AE2.md                        (tabela para o README/CHANGELOG)

Cada munição da Gun Smith Table (TaCZ + Daffa's Arsenal) ganha uma receita na bancada comum:
Matriz de Munição (não é consumida) + os mesmos materiais da Gun Smith Table, em escala, num grid
de 3x3. Para caber em 8 espaços, lingotes/lapis/redstone podem ir em bloco (9) e a pólvora em
"large gunpowder pile" do Create: TaCZ Automation (6 pólvoras). O lote nunca sai mais barato que a
Gun Smith Table (cada material custa de 100% a 125% do original) e nunca passa da pilha máxima.
As munições pesadas usam aço, como em receitas.js (HEAVY abaixo precisa acompanhar aquele arquivo).
"""
import glob
import itertools
import json
import math
import os
import sys
import zipfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_tiers import jsonc  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_JS = os.path.join(ROOT, 'pack', 'kubejs', 'server_scripts', 'municao_ae2.js')
OUT_MD = os.path.join(ROOT, 'docs', 'MUNICAO_AE2.md')
MATRIZ = 'kubejs:matriz_municao'
SLOTS = 8          # 9 do grid menos a matriz
MAX_INFLACAO = 1.25

PACKS = [
    ('tacz-forge-*.jar', 'assets/tacz/custom/tacz_default_gun/', 'tacz'),
    ('daffas_arsenal-*.jar', 'addon/daffas/', 'daffas_arsenal'),
]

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


def ler_municoes(jar_dir):
    out = {}
    for pat, pre, ns in PACKS:
        jars = glob.glob(os.path.join(jar_dir, pat))
        if not jars:
            sys.exit('jar não encontrado: ' + pat)
        z = zipfile.ZipFile(jars[0])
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
                        'nome': cal}
    for aid, (count, mats) in HEAVY.items():
        out[aid]['count'], out[aid]['mats'] = count, mats
    return out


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
    linhas_js, linhas_md = [], []
    for aid in sorted(ammo):
        a = ammo[aid]
        r, partes, infl = melhor_receita(a)
        ings = [MATRIZ] + [ing for ing, n in partes for _ in range(n)]
        linhas_js.append('  M(%s, %d, %s)' % (json.dumps(aid), r, json.dumps(ings[1:])))
        orig = ', '.join('%d× %s' % (c, m.split('/')[-1] if '/' in m else m) for m, c in a['mats'])
        nova = ', '.join('%d× %s' % (n, NOMES.get(ing, ing)) for ing, n in partes)
        sem_blaze = [v for (m, _), v in zip(a['mats'], infl) if m != 'forge:rods/blaze']
        custo = '%d%%' % round(100 * max(sem_blaze))
        if len(sem_blaze) < len(infl):
            custo += ' (vara de blaze: 1 por lote)'
        linhas_md.append('| `%s` | %d | %s | %s | %s |' % (aid, r, nova, '%d ← %s' % (a['count'], orig), custo))
    js = """// GERADO por scripts/gen_municao_ae2.py — não edite à mão; ajuste o gerador e rode de novo.
// Matriz de Munição: receitas de munição na bancada comum (e no autocraft do AE2, padrão de crafting).
// A matriz volta para a grade (keepIngredient); o resto são os materiais da Gun Smith Table em escala
// (munições pesadas com aço, como em receitas.js). Tabela em docs/MUNICAO_AE2.md.

ServerEvents.recipes(event => {
  const M = (ammo, count, ings) => {
    const nbt = '{AmmoId:"' + ammo + '"}'
    event.shapeless(Item.of('tacz:ammo', count, nbt), ['%s'].concat(ings))
      .keepIngredient('%s')
      .id('apocalypse:matriz_municao/' + ammo.replace(':', '/'))
  }
%s
  console.info('[Apocalypse] matriz de munição: %d receitas')
})
""" % (MATRIZ, MATRIZ, '\n'.join(linhas_js), len(linhas_js))
    open(OUT_JS, 'w', encoding='utf-8', newline='\n').write(js)
    md = """# Matriz de Munição (AE2) — receitas (gerado por scripts/gen_municao_ae2.py)

Bancada comum: **Matriz de Munição** (não é gasta) + materiais. Funciona em padrão de crafting do AE2
(Molecular Assembler). Os materiais são os da Gun Smith Table em escala (munições pesadas com aço),
compactados em blocos ou no monte grande de pólvora do Create: TaCZ Automation (6 pólvoras) para caber
na grade. "Custo" é o material que mais encareceu em relação à Gun Smith Table (100%% = igual).

| Munição | Lote | Materiais (além da matriz) | Gun Smith Table | Custo |
|---|---|---|---|---|
%s
""" % '\n'.join(linhas_md)
    open(OUT_MD, 'w', encoding='utf-8', newline='\n').write(md)
    print('%d receitas -> %s, %s' % (len(linhas_js), OUT_JS, OUT_MD))


if __name__ == '__main__':
    main()
