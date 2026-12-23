# Mineração infinita (CobbleGen + Create): fonte única da escada de tiers e da cadeia de processamento.
# Gera:
#   pack/config/cobblegen.json5                      (o que o gerador de pedra solta, por bloco embaixo)
#   pack/kubejs/server_scripts/cobblegen.js          (moagem e lavagem dos sedimentos novos + tabela p/ testes)
#   pack/kubejs/assets/kubejs/textures/item/*.png    (texturas dos sedimentos; precisa do Pillow)
#   docs/COBBLEGEN.md                                (tabela completa)
# Uso: PYTHONPATH=/tmp/pylib python scripts/gen_cobblegen.py
import json, os, random

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# ------------------------------------------------------------------ tiers (modificador = bloco embaixo)
# (id do modificador, nome, capítulo, cobbleGen, stoneGen, basaltGen). Pesos relativos.
TIERS = [
    (None, 'sem modificador', '2 · Engrenagens',
     [('minecraft:cobblestone', 100)],
     [('minecraft:stone', 100)],
     [('minecraft:basalt', 100)]),
    ('minecraft:iron_block', 'Bloco de ferro', '2 · Engrenagens',
     [('minecraft:cobblestone', 40), ('minecraft:andesite', 15), ('minecraft:diorite', 15), ('minecraft:granite', 15), ('minecraft:tuff', 15)],
     [('minecraft:stone', 40), ('minecraft:andesite', 20), ('minecraft:diorite', 20), ('minecraft:granite', 20)],
     [('minecraft:basalt', 100)]),
    ('create:brass_block', 'Bloco de latão', '2 · Engrenagens (latão)',
     [('minecraft:cobblestone', 25), ('minecraft:cobbled_deepslate', 30), ('minecraft:tuff', 15), ('minecraft:granite', 10), ('minecraft:diorite', 10), ('minecraft:andesite', 10)],
     [('minecraft:stone', 40), ('minecraft:deepslate', 30), ('minecraft:tuff', 30)],
     [('minecraft:basalt', 100)]),
    ('tfmg:steel_block', 'Bloco de aço (TFMG)', '3 · Aço e Petróleo',
     [('minecraft:cobbled_deepslate', 35), ('minecraft:calcite', 30), ('minecraft:tuff', 15), ('minecraft:cobblestone', 20)],
     [('minecraft:deepslate', 40), ('minecraft:calcite', 30), ('minecraft:tuff', 30)],
     [('minecraft:basalt', 100)]),
    ('immersiveengineering:storage_steel', 'Bloco de aço (IE)', '5 · Engenharia de Guerra',
     [('minecraft:blackstone', 30), ('minecraft:cobbled_deepslate', 25), ('minecraft:calcite', 25), ('minecraft:tuff', 20)],
     [('minecraft:deepslate', 35), ('minecraft:calcite', 35), ('minecraft:blackstone', 30)],
     [('minecraft:basalt', 50), ('minecraft:blackstone', 50)]),
    ('mekanism:block_osmium', 'Bloco de ósmio', '7 · Laboratório',
     [('minecraft:end_stone', 35), ('minecraft:blackstone', 25), ('minecraft:cobbled_deepslate', 25), ('minecraft:calcite', 15)],
     [('minecraft:end_stone', 35), ('minecraft:deepslate', 25), ('minecraft:calcite', 20), ('minecraft:blackstone', 20)],
     [('minecraft:basalt', 30), ('minecraft:blackstone', 40), ('minecraft:end_stone', 30)]),
]

# ------------------------------------------------------------------ sedimentos novos (Crushing Wheels -> Bulk Washing)
# id: (nome, [blocos de origem], tier mínimo, cor base RGB, [(saída, qtd, chance)])
SEDIMENTOS = {
    'cinza_basaltica': ('Cinza basáltica', ['minecraft:basalt', 'minecraft:smooth_basalt'], 'T0 (gerador de basalto)', (70, 70, 76), [
        ('tfmg:sulfur_dust', 1, 0.15), ('tfmg:nitrate_dust', 1, 0.10), ('minecraft:coal', 1, 0.10), ('minecraft:iron_nugget', 1, 0.08)]),
    'cascalho_profundo': ('Cascalho profundo', ['minecraft:cobbled_deepslate', 'minecraft:deepslate'], 'T2 (latão)', (58, 58, 66), [
        ('minecraft:redstone', 1, 0.15), ('minecraft:coal', 1, 0.12), ('minecraft:lapis_lazuli', 1, 0.08),
        ('create:crushed_raw_iron', 1, 0.05), ('create:crushed_raw_copper', 1, 0.05), ('create:crushed_raw_zinc', 1, 0.04)]),
    'po_calcario': ('Pó calcário', ['minecraft:calcite'], 'T3 (aço TFMG)', (218, 214, 204), [
        ('minecraft:bone_meal', 1, 0.20), ('tfmg:bauxite_powder', 1, 0.08), ('create:crushed_raw_lead', 1, 0.06),
        ('create:crushed_raw_nickel', 1, 0.05), ('create:crushed_raw_aluminum', 1, 0.04), ('tfmg:crushed_raw_lithium', 1, 0.03)]),
    'areia_negra': ('Areia negra', ['minecraft:blackstone'], 'T4 (aço IE)', (40, 34, 40), [
        ('minecraft:glowstone_dust', 1, 0.10), ('ae2:certus_quartz_dust', 1, 0.10), ('minecraft:quartz', 1, 0.06),
        ('create:crushed_raw_tin', 1, 0.06), ('create:crushed_raw_silver', 1, 0.05), ('create:crushed_raw_gold', 1, 0.04)]),
    'po_do_fim': ('Pó de pedra do Fim', ['minecraft:end_stone'], 'T5 (ósmio)', (222, 222, 160), [
        ('create:crushed_raw_osmium', 1, 0.06), ('minecraft:lapis_lazuli', 1, 0.05), ('ae2:certus_quartz_dust', 1, 0.05),
        ('create:crushed_raw_uranium', 1, 0.02), ('minecraft:diamond', 1, 0.008), ('minecraft:emerald', 1, 0.006)]),
}
EXTRA_MOAGEM = 0.10  # chance de um 2º sedimento na moagem

# Receitas do próprio Create usadas na cadeia (não mudam; só documentadas e testadas)
CREATE = [
    ('minecraft:cobblestone', 'Moagem (millstone ou crushing wheels)', [('minecraft:gravel', 1, 1.0)], 'T0'),
    ('minecraft:gravel', 'Lavagem', [('minecraft:flint', 1, 0.25), ('minecraft:iron_nugget', 1, 0.125)], 'T0'),
    ('minecraft:gravel', 'Crushing wheels', [('minecraft:sand', 1, 1.0), ('minecraft:flint', 1, 0.10), ('minecraft:clay_ball', 1, 0.05)], 'T0'),
    ('minecraft:sand', 'Lavagem', [('minecraft:clay_ball', 1, 0.25)], 'T0'),
    ('minecraft:granite', 'Moagem', [('minecraft:red_sand', 1, 1.0)], 'T1'),
    ('minecraft:red_sand', 'Lavagem', [('minecraft:gold_nugget', 3, 0.125), ('minecraft:dead_bush', 1, 0.05)], 'T1'),
    ('minecraft:tuff', 'Crushing wheels', [('minecraft:flint', 1, 0.25), ('minecraft:iron_nugget', 1, 0.10), ('create:copper_nugget', 1, 0.10),
                                           ('create:zinc_nugget', 1, 0.10), ('minecraft:gold_nugget', 1, 0.10)], 'T1'),
    ('minecraft:diorite', 'Crushing wheels', [('minecraft:quartz', 1, 0.25)], 'T1'),
    ('minecraft:andesite', 'Moagem', [('minecraft:cobblestone', 1, 1.0)], 'T1'),
    ('create:crushed_raw_*', 'Lavagem', [('pepitas do metal (9x crushed = 1 lingote em pepitas, mais bônus)', 1, 1.0)], '—'),
]


def W(lst):
    return [{'id': i, 'weight': float(w)} for i, w in lst]


def gera_config():
    cfg = {'formatVersion': '1.0', 'cobbleGen': W(TIERS[0][3]), 'stoneGen': W(TIERS[0][4]), 'basaltGen': W(TIERS[0][5]),
           'customGen': {'cobbleGen': {}, 'stoneGen': {}, 'basaltGen': {}}}
    for mod, _n, _c, cg, sg, bg in TIERS[1:]:
        cfg['customGen']['cobbleGen'][mod] = W(cg)
        cfg['customGen']['stoneGen'][mod] = W(sg)
        cfg['customGen']['basaltGen'][mod] = W(bg)
    hdr = ('// Apocalypse Survival: tiers do CobbleGen pelo bloco EMBAIXO do bloco gerado.\n'
           '// Gerado por scripts/gen_cobblegen.py (não edite à mão); tabela e cadeia do Create em docs/COBBLEGEN.md.\n'
           '// Minérios nunca saem direto do gerador: só pedras, que viram sedimento nas crushing wheels e materiais na lavagem.\n')
    open(os.path.join(ROOT, 'pack', 'config', 'cobblegen.json5'), 'w', encoding='utf-8', newline='\n').write(
        hdr + json.dumps(cfg, indent=2, ensure_ascii=False) + '\n')


def gera_js():
    tabela = {k: {'nome': v[0], 'fontes': v[1], 'lavagem': [[o, n, c] for o, n, c in v[4]]} for k, v in SEDIMENTOS.items()}
    tiers = [{'modificador': m, 'cobbleGen': [[i, w] for i, w in cg], 'stoneGen': [[i, w] for i, w in sg], 'basaltGen': [[i, w] for i, w in bg]}
             for m, _n, _c, cg, sg, bg in TIERS]
    js = '''// Apocalypse Survival - Mineração infinita (CobbleGen + Create). GERADO por scripts/gen_cobblegen.py: não edite à mão.
// O gerador de pedra (lava + água) solta pedras diferentes conforme o bloco embaixo (config/cobblegen.json5).
// Aqui: pedra -> sedimento nas crushing wheels (Crushing) e sedimento -> materiais no ventilador com água (Bulk Washing).
// As receitas do próprio Create (cascalho, areia, areia vermelha, tufo, diorito) continuam como estão.
// Tabela completa: docs/COBBLEGEN.md. CG_SEDIMENTOS e CG_TIERS também são usados pelos testes do servidor de teste.

const CG_SEDIMENTOS = %s

const CG_TIERS = %s

const CG_EXTRA_MOAGEM = %s

ServerEvents.recipes(event => {
  Object.keys(CG_SEDIMENTOS).forEach(id => {
    const s = CG_SEDIMENTOS[id]
    s.fontes.forEach(fonte => {
      event.custom({
        type: 'create:crushing',
        ingredients: [{ item: fonte }],
        results: [{ item: 'kubejs:' + id }, { item: 'kubejs:' + id, chance: CG_EXTRA_MOAGEM }],
        processingTime: 250
      }).id('apocalypse:cobblegen/crushing/' + fonte.split(':')[1])
    })
    event.custom({
      type: 'create:splashing',
      ingredients: [{ item: 'kubejs:' + id }],
      results: s.lavagem.map(r => ({ item: r[0], count: r[1], chance: r[2] }))
    }).id('apocalypse:cobblegen/splashing/' + id)
  })
})
''' % (json.dumps(tabela, indent=2, ensure_ascii=False), json.dumps(tiers, ensure_ascii=False), EXTRA_MOAGEM)
    open(os.path.join(ROOT, 'pack', 'kubejs', 'server_scripts', 'cobblegen.js'), 'w', encoding='utf-8', newline='\n').write(js)


def gera_texturas():
    from PIL import Image
    d = os.path.join(ROOT, 'pack', 'kubejs', 'assets', 'kubejs', 'textures', 'item')
    os.makedirs(d, exist_ok=True)
    # montinho de pó: elipse com sombreado + grãos
    for k, v in SEDIMENTOS.items():
        r, g, b = v[3]
        rnd = random.Random(k)
        im = Image.new('RGBA', (16, 16), (0, 0, 0, 0))
        for y in range(16):
            for x in range(16):
                # forma: monte (parábola) de y=4 a y=14
                cx, topo = 7.5, 4 + abs(x - 7.5) ** 2 / 6.0
                if x < 1 or x > 14 or y < topo or y > 14:
                    continue
                luz = 1.15 - (y - 4) / 22 - (x - cx) / 40
                n = rnd.uniform(-0.12, 0.12)
                f = max(0.35, min(1.4, luz + n))
                im.putpixel((x, y), (min(255, int(r * f)), min(255, int(g * f)), min(255, int(b * f)), 255))
        # contorno escuro embaixo
        for x in range(1, 15):
            if im.getpixel((x, 14))[3]:
                p = im.getpixel((x, 14))
                im.putpixel((x, 14), (int(p[0] * 0.6), int(p[1] * 0.6), int(p[2] * 0.6), 255))
        # pintas dos materiais (cores das 3 primeiras saídas)
        pintas = {'cinza_basaltica': [(230, 210, 60), (240, 240, 240)], 'cascalho_profundo': [(200, 30, 30), (40, 70, 190)],
                  'po_calcario': [(150, 150, 160), (190, 120, 90)], 'areia_negra': [(250, 220, 120), (170, 210, 240)],
                  'po_do_fim': [(80, 220, 230), (60, 200, 90)]}[k]
        for i in range(6):
            x, y = rnd.randint(3, 12), rnd.randint(8, 13)
            if im.getpixel((x, y))[3]:
                im.putpixel((x, y), (*pintas[i % len(pintas)], 255))
        im.save(os.path.join(d, k + '.png'))


def pct(c):
    s = ('%.1f' % (c * 100)).rstrip('0').rstrip('.')
    return s.replace('.', ',') + '%'


def gera_doc():
    L = ['# Mineração infinita (CobbleGen + Create)', '',
         'Gerado por `scripts/gen_cobblegen.py` (a mesma fonte gera `config/cobblegen.json5`, `kubejs/server_scripts/cobblegen.js`',
         'e as texturas). Mod: **CobbleGen 5.4.12+1.20.1** (CurseForge 581293, arquivo 9826853, cliente e servidor: o servidor manda',
         'a config para o JEI do cliente).', '',
         '## Como funciona', '',
         '1. **Gerador de pedra comum** (lava + água; também o de pedra lisa e o de basalto: lava encostando em gelo azul). O CobbleGen',
         '   troca o bloco gerado conforme o **bloco embaixo** dele (o "modificador"). Sem modificador sai só pedregulho/pedra/basalto;',
         '   no gerador de basalto o bloco embaixo é o solo de almas (T0) ou o modificador do tier no lugar dele.',
         '2. **Quebrar automático:** broca mecânica (Create) no bloco gerado.',
         '3. **Crushing wheels** transformam cada pedra num **sedimento** (1 + 10% de chance de outro).',
         '4. **Bulk Washing** (ventilador encapsulado soprando através de água) lava o sedimento: sai pepita, pó ou **minério moído**',
         '   (`create:crushed_raw_*`). O minério moído segue a cadeia normal: lavar de novo (pepitas), fundir, ou Mekanism.', '',
         'Minérios nunca saem direto do gerador. As chances são baixas: é uma fonte **infinita e automática de meio de jogo**,',
         'mais lenta que minerar ou processar minério no Mekanism. Os raros (diamante, esmeralda, urânio) só saem do tier 5.', '',
         '## Tiers (bloco embaixo do bloco gerado)', '',
         '| Tier | Modificador | Capítulo | Gerador de pedregulho | Gerador de pedra | Gerador de basalto |', '|---|---|---|---|---|---|']
    def fmt(lst):
        tot = sum(w for _, w in lst)
        return ', '.join('%s %d%%' % (i.split(':')[1], round(100 * w / tot)) for i, w in lst)
    for n, (mod, nome, capit, cg, sg, bg) in enumerate(TIERS):
        L.append('| T%d | %s | %s | %s | %s | %s |' % (n, ('`%s` (%s)' % (mod, nome)) if mod else nome, capit, fmt(cg), fmt(sg), fmt(bg)))
    L += ['', '## Sedimentos novos (Crushing wheels → Bulk Washing)', '',
          '| Sedimento | Vem de (crushing wheels) | A partir de | Lavagem: saída (chance por item) |', '|---|---|---|---|']
    for k, (nome, fontes, tier, _cor, lav) in SEDIMENTOS.items():
        L.append('| %s (`kubejs:%s`) | %s | %s | %s |' % (nome, k, ', '.join('`%s`' % f for f in fontes), tier,
                 ', '.join('%s%s %s' % ('%dx ' % q if q > 1 else '', '`%s`' % o, pct(c)) for o, q, c in lav)))
    L += ['', '## Receitas do próprio Create usadas na cadeia (sem mudança)', '',
          '| Entrada | Processo | Saída (chance) | Tier |', '|---|---|---|---|']
    for e, p, s, t in CREATE:
        L.append('| `%s` | %s | %s | %s |' % (e, p, ', '.join('%s%s %s' % ('%dx ' % q if q > 1 else '', ('`%s`' % o) if ':' in o else o, pct(c)) for o, q, c in s), t))
    L += ['', '## Onde sai cada material básico', '',
          '| Material | Fonte mais barata | Tier |', '|---|---|---|']
    fontes = [
        ('Ferro', 'cascalho (lavagem): pepita 12,5%; tufo; cascalho profundo (moído 5%)', 'T0'),
        ('Pederneira, argila', 'cascalho e areia (lavagem)', 'T0'),
        ('Enxofre, nitrato (pólvora), carvão', 'cinza basáltica (lavagem)', 'T0 (basalto)'),
        ('Ouro', 'areia vermelha do granito (lavagem, 3 pepitas 12,5%); tufo', 'T1'),
        ('Cobre, zinco', 'tufo (crushing wheels, pepitas 10%); cascalho profundo (moído)', 'T1'),
        ('Quartzo do Nether', 'diorito (crushing wheels 25%); areia negra', 'T1'),
        ('Redstone, lápis, carvão', 'cascalho profundo (lavagem)', 'T2'),
        ('Chumbo, níquel, alumínio, lítio, bauxita', 'pó calcário (lavagem)', 'T3'),
        ('Estanho, prata, glowstone, certus, ouro moído', 'areia negra (lavagem)', 'T4'),
        ('Ósmio, urânio, diamante, esmeralda', 'pó de pedra do Fim (lavagem)', 'T5'),
    ]
    for a, b, c in fontes:
        L.append('| %s | %s | %s |' % (a, b, c))
    L += ['', '## Dicas', '',
          '- O modificador é o bloco **logo abaixo** do bloco gerado (não da lava nem da água).',
          '- Uma linha: gerador → broca → esteira → crushing wheels → esteira passando na frente de um ventilador com água → funil/baú.',
          '  O minério moído (`crushed_raw_*`) pode voltar para outro ventilador com água (pepitas) ou ir para a fornalha/Mekanism.',
          '- O JEI mostra os geradores do CobbleGen (com o modificador) e as receitas de Crushing e Bulk Washing; os sedimentos têm',
          '  página de informação (tecla U).',
          '- Os sedimentos só saem das crushing wheels. A millstone continua fazendo cascalho e areia vermelha, não aceita',
          '  basalto, deepslate nem pedra-negra, e na calcita faz só a receita do próprio Create (farinha de osso 75%).',
          '- Mudar a escada: edite `scripts/gen_cobblegen.py` e rode `PYTHONPATH=/tmp/pylib python scripts/gen_cobblegen.py`.', '']
    open(os.path.join(ROOT, 'docs', 'COBBLEGEN.md'), 'w', encoding='utf-8', newline='\n').write('\n'.join(L))


if __name__ == '__main__':
    gera_config()
    gera_js()
    gera_doc()
    try:
        gera_texturas()
    except ImportError:
        print('Pillow ausente: texturas não geradas')
    print('ok')
