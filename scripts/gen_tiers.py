"""Gera as receitas em tiers das armas TaCZ (pack padrão + Daffa's Arsenal).

Uso:  python -I scripts/gen_tiers.py <pasta-com-os-jars>
      (ex.: tools/jarcache, onde scripts/fetch.py baixa os jars do pack)

Saídas:
  pack/kubejs/server_scripts/tiers_armas.js  (receitas da Gun Smith Table, geradas)
  pack/kubejs/client_scripts/armas_retiradas_jei.js  (armas fora do JEI, geradas)
  docs/TIERS.md                              (tabela de tiers para o README/CHANGELOG)

As receitas originais são lidas de dentro dos jars, então o script acompanha
atualizações do TaCZ e do Daffa's Arsenal: rode de novo após atualizar.
"""
import glob
import json
import math
import os
import re
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_JS = os.path.join(ROOT, 'pack', 'kubejs', 'server_scripts', 'tiers_armas.js')
OUT_JEI = os.path.join(ROOT, 'pack', 'kubejs', 'client_scripts', 'armas_retiradas_jei.js')
OUT_MD = os.path.join(ROOT, 'docs', 'TIERS.md')

# Gun packs: (padrão do jar, prefixo dentro do jar, namespace)
PACKS = [
    ('tacz-forge-*.jar', 'assets/tacz/custom/tacz_default_gun/', 'tacz'),
    ('daffas_arsenal-*.jar', 'addon/daffas/', 'daffas_arsenal'),
]


def jsonc(text):
    """JSON com comentários // e /* */ e vírgulas sobrando (formato dos gun packs)."""
    out, i, in_str = [], 0, False
    while i < len(text):
        c = text[i]
        if in_str:
            out.append(c)
            if c == '\\':
                out.append(text[i + 1])
                i += 2
                continue
            if c == '"':
                in_str = False
        elif c == '"':
            in_str = True
            out.append(c)
        elif text.startswith('//', i):
            while i < len(text) and text[i] != '\n':
                i += 1
            continue
        elif text.startswith('/*', i):
            i = text.index('*/', i) + 2
            continue
        else:
            out.append(c)
        i += 1
    return json.loads(re.sub(r',(\s*[}\]])', r'\1', ''.join(out)))


# ---------------------------------------------------------------- materiais
def tag(t, n):
    return {'item': {'tag': t}, 'count': n}


def item(i, n):
    return {'item': {'item': i}, 'count': n}


CORE = 'kubejs:nucleo_mutante'

# (ingrediente, quantidade base, escala com o porte da arma)
TIERS = {
    1: [(('tag', 'forge:ingots/iron'), 8, True),
        (('tag', 'forge:plates/brass'), 2, True),
        (('item', 'create:andesite_alloy'), 2, False)],
    2: [(('tag', 'forge:ingots/steel'), 6, True),
        (('tag', 'forge:plates/brass'), 2, False),
        (('item', 'create:precision_mechanism'), 1, False),
        (('item', 'tfmg:steel_mechanism'), 1, True),
        (('item', 'kubejs:kit_armeiro_t2'), 1, False)],
    3: [(('tag', 'forge:plates/steel'), 4, True),
        (('tag', 'forge:ingots/steel'), 4, True),
        (('item', 'immersiveengineering:component_steel'), 2, True),
        (('item', 'immersiveengineering:component_electronic'), 1, False),
        (('item', 'immersiveengineering:gunpart_barrel'), 1, False),
        (('item', 'tfmg:steel_mechanism'), 1, False),
        (('item', 'kubejs:kit_armeiro_t3'), 1, False)],
    4: [(('tag', 'forge:plates/steel'), 8, True),
        (('item', 'immersiveengineering:component_steel'), 3, True),
        (('item', 'immersiveengineering:gunpart_barrel'), 2, False),
        (('item', 'mekanism:alloy_reinforced'), 2, True),
        (('tag', 'forge:circuits/advanced'), 2, False),
        (('item', CORE), 1, True),
        (('item', 'kubejs:kit_armeiro_t4'), 1, False)],
}
# Kit de Armeiro (26.12.5.0): 1 por arma dos tiers 2-4, inclusive upgrade de arma (max(1, n//2) = 1).
# A receita do kit leva o Projeto do tier como catalisador (server_scripts/projetos.js).

# Acessórios fortes: miras de alta ampliação e supressores
ATT_TIERS = {
    'mira3': [(('tag', 'forge:plates/steel'), 2), (('item', 'immersiveengineering:component_electronic'), 1)],
    'supressor': [(('tag', 'forge:plates/steel'), 3), (('tag', 'forge:ingots/steel'), 2),
                  (('item', 'immersiveengineering:component_steel'), 1)],
    'mira4': [(('item', 'mekanism:alloy_infused'), 2), (('tag', 'forge:circuits/advanced'), 1),
              (('item', 'immersiveengineering:component_electronic_adv'), 1), (('item', CORE), 1)],
}
SCOPES_T3 = {'scope_mk4ert', 'scope_1873_6x', 'scope_1866_4x', 'scope_acog_ta31', 'scope_elcan_4x', 'scope_hamr',
             'scope_c79', 'scope_lpvo_1_6', 'scope_vudu', 'scope_qmk152', 'scope_ssg69', 'scope_98k'}
SCOPES_T4 = {'scope_standard_8x', 'scope_xl50', 'scope_xm157', 'scope_mk5hd', 'scope_reap_ir', 'scope_amg_10',
             'scope_wawan2000'}

# Materiais originais que continuam na receita (dão o "sabor" do item).
KEEP_GUN = {'tacz:modern_kinetic_gun', 'tacz:attachment', 'minecraft:nether_star', 'minecraft:paper'}
KEEP_ATT = KEEP_GUN | {'forge:glass', 'forge:gems/amethyst', 'forge:dusts/glowstone', 'forge:dusts/redstone',
                       'minecraft:observer', 'minecraft:ender_eye', 'minecraft:shroomlight', 'forge:leather',
                       'minecraft:wool'}

# ---------------------------------------------------------------- classificação
HEAVY = {'tacz:338', 'tacz:50bmg', 'daffas_arsenal:500', 'tacz:rpg_rocket'}
FULL = {'tacz:308', 'tacz:30_06', 'tacz:762x54', 'tacz:792x57', 'tacz:45_70'}
MAGNUM = {'tacz:50ae', 'tacz:357mag', 'tacz:500mag'}
AUTO_SHOTGUNS = {'aa12', 'm1014', 'spas_12', 'spasi15', 'sgputer2'}
OVERRIDE = {
    'tacz:m1866': 1,                         # lever-action .45, marcada como "dmr" no pack
    'tacz:springfield1873': 3,
    'daffas_arsenal:southeastmomssecretweapon': 2,
    'daffas_arsenal:southeastmomssecretweapon2': 4,
    'daffas_arsenal:southeastmomssecretweapon3': 4,
    'daffas_arsenal:samula3': 3,             # fuzil elétrico
}
# Armas fora do pack: sem receita e escondidas no JEI. O mod continua com elas, então quem já tem uma não a perde.
# Vale o GunId do RESULTADO, não o nome da receita (no Daffa's, a receita wawan2000 fabrica a wawan20002 e vice-versa).
# Para trazer uma de volta, apague a linha dela e rode o gerador.
RETIRADAS = {
    # douradas, de brincadeira ou que não existem
    'tacz:deagle_golden': 'dourada',
    'tacz:timeless50': 'inventada; repete a tacz:deagle',
    'tacz:lonetrail': 'inventada',
    'tacz:qr_24': 'protótipo inventado',
    'tacz:hm50b': 'inventada; repete a tacz:m95',
    'daffas_arsenal:uji': 'duas MAC-10 numa mão',
    'daffas_arsenal:pegomc': 'P90 em 5.56, não existe',
    'daffas_arsenal:pegontmc': 'P90 em 5.56, não existe',
    'daffas_arsenal:pego762': 'P90 em 7.62, não existe',
    'daffas_arsenal:ak472nd': 'preta e dourada',
    'daffas_arsenal:ss1_v5g': 'dourada',
    'daffas_arsenal:samula3': 'de brincadeira',
    'daffas_arsenal:southeastmomssecretweapon': 'de brincadeira',
    'daffas_arsenal:southeastmomssecretweapon2': 'de brincadeira',
    'daffas_arsenal:southeastmomssecretweapon3': 'de brincadeira',
    # o mesmo modelo real de outra arma que fica
    'daffas_arsenal:p99_hak': 'repete a daffas_arsenal:p99_nohak',
    'daffas_arsenal:taurus': 'repete a tacz:taurus500',
    'daffas_arsenal:pego': 'repete a tacz:p90',
    'daffas_arsenal:pegont': 'repete a tacz:p90',
    'daffas_arsenal:ak47': 'repete a tacz:ak47',
    'daffas_arsenal:hk416': 'repete a tacz:hk416d',
    'daffas_arsenal:g36': 'repete a tacz:g36k',
    'daffas_arsenal:g36c_commando': 'repete a daffas_arsenal:g36c',
    'daffas_arsenal:scarlalala': 'repete a tacz:scar_l',
    'daffas_arsenal:scarhahaha': 'repete a tacz:scar_h',
    'daffas_arsenal:wawan20002': 'repete a daffas_arsenal:wawan2000',
}
# Arma-base retirada que a receita de uma arma que fica pedia -> a que passa a pedir
TROCA_BASE = {'daffas_arsenal:ak47': 'tacz:ak47'}
TIER_NAMES = {1: 'T1 Sobrevivência', 2: 'T2 Oficina', 3: 'T3 Indústria', 4: 'T4 Arsenal pesado'}


def classify(gid, typ, ammo, rpm):
    if gid in OVERRIDE:
        return OVERRIDE[gid]
    short = gid.split(':')[1]
    if typ in ('mg', 'rpg'):
        return 4 if (ammo in HEAVY or ammo in FULL or short == 'minigun') else 3
    if typ == 'sniper':
        return 4 if ammo in HEAVY else 3
    if typ == 'dmr':
        return 3
    if typ == 'rifle':
        return 3 if (ammo in FULL or ammo in HEAVY) else 2
    if typ == 'smg':
        return 2
    if typ == 'shotgun':
        return 3 if short in AUTO_SHOTGUNS else 1
    if typ == 'pistol':
        if ammo in HEAVY:
            return 4
        if ammo in MAGNUM or ammo in FULL:
            return 3
        return 1
    return 2


def ing_key(m):
    it = m['item']
    return it.get('tag') or it.get('item')


def troca_base(m):
    nbt = m['item'].get('nbt') or {}
    novo = TROCA_BASE.get(nbt.get('GunId'))
    return m if novo is None else {**m, 'item': {**m['item'], 'nbt': {**nbt, 'GunId': novo}}}


def porte(cost):
    return 1 if cost < 50 else (2 if cost <= 150 else 3)


def build(base, kept, tier, upgrade):
    k = porte(base)
    mats = []
    for (kind, ident), n, scales in TIERS[tier]:
        q = n * k if scales else n
        if upgrade:
            q = max(1, q // 2)
        mats.append(tag(ident, q) if kind == 'tag' else item(ident, q))
    return kept + mats, k


def main():
    jardir = sys.argv[1]
    guns, atts = [], []
    for pat, prefix, ns in PACKS:
        jars = glob.glob(os.path.join(jardir, pat))
        if not jars:
            sys.exit(f'jar não encontrado: {pat} em {jardir}')
        z = zipfile.ZipFile(jars[0])
        names = set(z.namelist())

        def rd(path):
            return jsonc(z.read(path).decode('utf-8-sig'))

        base = f'{prefix}data/{ns}/'
        for n in sorted(names):
            m = re.fullmatch(re.escape(base) + r'recipes/gun/(\w+)\.json', n)
            if m:
                r = rd(n)
                gid = r['result']['id']
                gun = gid.split(':')[1]
                idx = rd(f'{base}index/guns/{gun}.json')
                dns, dpath = idx['data'].split(':')
                data_file = [x for x in names if x.startswith(f'{prefix}data/{dns}/data/') and x.endswith(f'/{dpath}.json')]
                data = rd(data_file[0]) if data_file else {}
                guns.append(dict(ns=ns, id=gid, recipe=f'{ns}:gun/{m.group(1)}', type=idx.get('type'),
                                 ammo=data.get('ammo'), rpm=data.get('rpm'),
                                 dmg=(data.get('bullet') or {}).get('damage'), mats=r['materials'], result=r['result']))
            m = re.fullmatch(re.escape(base) + r'recipes/attachments/(\w+)\.json', n)
            if m:
                a = m.group(1)
                kind = 'supressor' if a.startswith('muzzle_silencer') else (
                    'mira4' if a in SCOPES_T4 else ('mira3' if a in SCOPES_T3 else None))
                if kind:
                    r = rd(n)
                    atts.append(dict(id=f'{ns}:{a}', recipe=f'{ns}:attachments/{a}', kind=kind,
                                     mats=r['materials'], result=r['result']))

    todas, saem = guns, [g for g in guns if g['id'] in RETIRADAS]
    faltam = set(RETIRADAS) - {g['id'] for g in saem}
    if faltam:
        sys.exit(f'RETIRADAS sem receita nos jars: {sorted(faltam)}')
    guns = [g for g in guns if g['id'] not in RETIRADAS]

    js = ['// GERADO por scripts/gen_tiers.py — não edite à mão; ajuste o gerador e rode de novo.',
          '// Receitas em tiers da Gun Smith Table (TaCZ + Daffa\'s Arsenal). Tabela em docs/TIERS.md.',
          '// T1 ferro + latão (Create) | T2 aço (TFMG) + mecanismos | T3 aço + peças do Immersive Engineering',
          '// T4 ligas/circuitos do Mekanism + Núcleo Mutante (drop de mutantes e das hordas).',
          '',
          '// GunId das armas que o pack oferece. Usado em receitas.js (revestimento de poção) para o JEI mostrar armas reais:',
          '// tacz:modern_kinetic_gun sem GunId não tem modelo (textura roxa e preta).',
          'global.APOC_ARMAS = ' + json.dumps(sorted(g['id'] for g in guns)),
          '// Fora do pack (RETIRADAS no gerador): sem receita, mas quem já tem uma ainda pode revesti-la com poção.',
          'global.APOC_ARMAS_RETIRADAS = ' + json.dumps(sorted(g['id'] for g in saem)),
          '', 'ServerEvents.recipes(event => {', '  const R = (id, mats, result) => {',
          '    event.remove({ id: id })',
          "    event.custom({ type: 'tacz:gun_smith_table_crafting', materials: mats, result: result })"
          ".id('apocalypse:tier/' + id.replace(':', '/'))",
          '  }']
    rows = []
    for g in guns:
        tier = classify(g['id'], g['type'], g['ammo'], g['rpm'])
        kept = [troca_base(m) for m in g['mats'] if ing_key(m) in KEEP_GUN]
        for m in kept:
            base = (m['item'].get('nbt') or {}).get('GunId')
            if base in RETIRADAS:
                sys.exit(f"{g['id']} pede {base}, que está em RETIRADAS: acrescente em TROCA_BASE")
        upgrade = any(ing_key(m) == 'tacz:modern_kinetic_gun' for m in g['mats'])
        cost = sum(m.get('count', 1) for m in g['mats'] if ing_key(m) not in KEEP_GUN)
        mats, k = build(cost, kept, tier, upgrade)
        g.update(tier=tier, porte=k, upgrade=upgrade)
        js.append(f"  R('{g['recipe']}', {json.dumps(mats, separators=(',', ':'))}, "
                  f"{json.dumps(g['result'], separators=(',', ':'))})")
        rows.append(g)
    for a in atts:
        kept = [m for m in a['mats'] if ing_key(m) in KEEP_ATT]
        mats = kept + [tag(i, n) if k == 'tag' else item(i, n) for (k, i), n in ATT_TIERS[a['kind']]]
        js.append(f"  R('{a['recipe']}', {json.dumps(mats, separators=(',', ':'))}, "
                  f"{json.dumps(a['result'], separators=(',', ':'))})")
    for g in saem:
        js.append(f"  event.remove({{ id: '{g['recipe']}' }})  // {g['id']}: {RETIRADAS[g['id']]}")
    js.append(f"  console.info('[Apocalypse] tiers: {len(guns)} armas e {len(atts)} acessórios reclassificados, {len(saem)} armas retiradas')")
    js.append('})')
    js.append('')
    with open(OUT_JS, 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(js))

    jei = ['// GERADO por scripts/gen_tiers.py — não edite à mão; ajuste RETIRADAS no gerador e rode de novo.',
           '// Armas sem receita no pack: somem da lista do JEI. A receita de revestimento delas vale, mas não aparece.',
           'JEIEvents.hideItems(event => {',
           '  ' + json.dumps(sorted(RETIRADAS)),
           "    .forEach(id => event.hide(Item.of('tacz:modern_kinetic_gun', { GunId: id }).weakNBT()))", '})', '',
           'JEIEvents.removeRecipes(event => {',
           "  event.remove('minecraft:crafting', ['potion', 'splash', 'lingering'].map(p => 'apocalypse:revestimento/retiradas_' + p))",
           '})', '']
    with open(OUT_JEI, 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(jei))

    md = ['# Tiers das armas (gerado por scripts/gen_tiers.py)', '',
          'Todas as armas saem da Gun Smith Table. O porte (P1–P3) multiplica a parte "massa" da receita',
          '(lingotes/placas/componentes), conforme o custo original da arma. Variantes feitas a partir de',
          'outra arma (upgrade) custam metade do tier além da arma-base.', '',
          '| Tier | Materiais por porte (P1) |', '|---|---|']
    for t, mats in TIERS.items():
        md.append(f"| {TIER_NAMES[t]} | " + ', '.join(f"{n}× {i}" + (' (×porte)' if s else '')
                                                    for (k, i), n, s in mats) + ' |')
    md += ['', '| Acessório | Materiais extras |', '|---|---|',
           '| Miras 4×–6× | ' + ', '.join(f'{n}× {i}' for (k, i), n in ATT_TIERS['mira3']) + ' + ópticas originais |',
           '| Supressores | ' + ', '.join(f'{n}× {i}' for (k, i), n in ATT_TIERS['supressor']) + ' + couro/lã originais |',
           '| Miras 8×+/térmica | ' + ', '.join(f'{n}× {i}' for (k, i), n in ATT_TIERS['mira4']) + ' + ópticas originais |',
           '']
    for t in (1, 2, 3, 4):
        md += [f'## {TIER_NAMES[t]}', '', '| Arma | Tipo | Munição | Dano | Porte |', '|---|---|---|---|---|']
        for g in sorted((r for r in rows if r['tier'] == t), key=lambda r: (r['type'] or '', r['id'])):
            up = ' (upgrade)' if g['upgrade'] else ''
            md.append(f"| `{g['id']}`{up} | {g['type']} | {g['ammo']} | {g['dmg']} | P{g['porte']} |")
        md.append('')
    md += ['## Armas retiradas', '', 'Sem receita e fora do JEI, dos baús, das quests e dos drops. Quem já tem uma continua com ela.', '',
           '| Arma | Motivo | Munição |', '|---|---|---|']
    md += [f"| `{i}` | {m} | {next(g['ammo'] for g in todas if g['id'] == i)} |" for i, m in RETIRADAS.items()] + ['']
    md += ['## Acessórios reclassificados', '']
    for a in sorted(atts, key=lambda a: (a['kind'], a['id'])):
        md.append(f"- `{a['id']}` — {a['kind']}")
    md.append('')
    with open(OUT_MD, 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(md))
    counts = {t: sum(1 for r in rows if r['tier'] == t) for t in (1, 2, 3, 4)}
    print('armas por tier:', counts, '| acessórios:', len(atts), '| retiradas:', len(saem))


if __name__ == '__main__':
    main()
