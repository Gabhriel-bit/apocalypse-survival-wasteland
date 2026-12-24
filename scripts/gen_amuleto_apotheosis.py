"""Gera o datapack do Apotheosis para o Amuleto de Alerta (26.12.6.0): afixos e gemas que aceitam a categoria
"apocalypse:amuleto" (registrada por pack/kubejs/startup_scripts/amuleto_alerta.js).

Uso:  python -I scripts/gen_amuleto_apotheosis.py <Apotheosis-1.20.1-7.4.8.jar>

Lê os JSON originais de dentro do jar e grava cópias em pack/kubejs/data/apotheosis/ (o datapack do KubeJS tem
prioridade sobre o do mod), mudando só o necessário:
  - afixos de armadura (AFIXOS): "apocalypse:amuleto" entra na lista "types". Nomes, valores e raridades são os do
    Apotheosis (o nome em pt_br vem do próprio mod). São 7 de atributo (stat) e 10 de habilidade (ability): dá para
    todas as raridades até mítico sem erro de "Failed to execute LootRule";
  - gemas (GEMAS): ganham um bônus de classe "amuleto" igual ao bônus de atributo (ou de redução de dano) de
    armadura da própria gema (ordem de preferência em CLASSES, exceções em PREFERE); gemas sem esse bônus (Terra, Realeza, Endersurge, Matamagos, Inferno
    e as do Twilight Forest) não entram no amuleto.
Os atributos valem no slot do Curios; as habilidades (redução de dano, efeitos ao levar dano) passam pelo
LivingHurtEvent do amuleto_alerta.js. Atualizar o Apotheosis = rodar de novo (os arquivos ficam presos à versão).
"""
import json
import os
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'pack', 'kubejs', 'data', 'apotheosis')
CAT = 'apocalypse:amuleto'

AFIXOS = [
    # atributo (stat)
    'armor/attribute/blessed',        # vida máxima
    'armor/attribute/fortunate',      # sorte
    'armor/attribute/ironforged',     # armadura
    'armor/attribute/spiritual',      # cura recebida
    'armor/attribute/stalwart',       # resistência a repulsão
    'armor/attribute/steel_touched',  # resistência da armadura
    'armor/attribute/windswept',      # velocidade de movimento
    # habilidade (ability)
    'armor/dmg_reduction/blast_forged',  # explosão
    'armor/dmg_reduction/blockading',    # físico
    'armor/dmg_reduction/dwarven',       # fogo
    'armor/dmg_reduction/feathery',      # queda
    'armor/dmg_reduction/runed',         # magia
    'armor/mob_effect/blinding',         # cega quem bateu em você
    'armor/mob_effect/bolstering',       # resistência ao levar dano
    'armor/mob_effect/bursting',         # vitalidade ao levar dano
    'armor/mob_effect/nimble',           # velocidade ao levar dano
    'armor/mob_effect/revitalizing',     # cura instantânea ao levar dano
]

GEMAS = [
    'core/ballast', 'core/brawlers', 'core/breach', 'core/combatant', 'core/guardian', 'core/lightning',
    'core/lunar', 'core/samurai', 'core/slipstream', 'core/solar', 'core/splendor', 'core/tyrannical',
    'core/warlord', 'the_nether/blood_lord',
]
CLASSES = ['core_armor', 'armor', 'chestplate', 'helmet', 'lower_armor', 'boots', 'shield']
# Exceções: velocidade de movimento em vez de velocidade de flecha; redução de dano em vez de dano de flecha
# (as armas do TaCZ não usam os atributos de flecha).
PREFERE = {'core/samurai': 'lower_armor', 'core/combatant': 'core_armor'}
TIPOS = ('apotheosis:attribute', 'apotheosis:damage_reduction')


def escolhe_bonus(gema, bonuses):
    attrs = [b for b in bonuses if b.get('type') in TIPOS and 'gem_class' in b]
    for k in ([PREFERE[gema]] if gema in PREFERE else []) + CLASSES:
        for b in attrs:
            if b['gem_class']['key'] == k:
                return b
    return attrs[0] if attrs else None


def grava(rel, dados):
    caminho = os.path.join(OUT, rel.replace('/', os.sep))
    os.makedirs(os.path.dirname(caminho), exist_ok=True)
    with open(caminho, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(dados, f, ensure_ascii=False, indent=2)
        f.write('\n')


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    with zipfile.ZipFile(sys.argv[1]) as z:
        def le(rel):
            return json.loads(z.read('data/apotheosis/' + rel).decode('utf-8'))

        for a in AFIXOS:
            d = le('affixes/' + a + '.json')
            if CAT not in d['types']:
                d['types'].append(CAT)
            grava('affixes/' + a + '.json', d)
        sem = []
        for g in GEMAS:
            d = le('gems/' + g + '.json')
            d['bonuses'] = [b for b in d['bonuses'] if b.get('gem_class', {}).get('key') != 'amuleto']
            b = escolhe_bonus(g, d['bonuses'])
            if b is None:
                sem.append(g)
                continue
            novo = dict(b)
            novo['gem_class'] = {'key': 'amuleto', 'types': [CAT]}
            d['bonuses'].append(novo)
            grava('gems/' + g + '.json', d)
            print('gema %-24s %s (de %s)' % (g, b.get('attribute') or b['type'], b['gem_class']['key']))
    if sem:
        sys.exit('gemas sem bônus de atributo: %s' % sem)
    print('ok: %d afixos, %d gemas em %s' % (len(AFIXOS), len(GEMAS), OUT))


if __name__ == '__main__':
    main()
