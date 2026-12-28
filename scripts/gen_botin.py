"""Gera o saque por lugar: o que cada móvel guarda conforme o cômodo e o prédio.

Uso:  python -I scripts/gen_botin.py [PASTA]      (sem pasta: pack/)

Fontes, editadas à mão:
  scripts/botin/grupos.txt    o que sai junto, com peso, quantidade e portão de dia ou capítulo
  scripts/botin/matriz.txt    que móvel é cada bloco, o que ele guarda em cada lugar e que baús do mapa trocam de tabela
Saídas, sobrescritas a cada execução:
  kubejs/data/apocalypse/loot_tables/registro/{grupo,cofre,barril,premio}_*.json    um achado de cada grupo; baús individuais; barris e baús que o mapa deixa vazios; prêmio por limpar um prédio
  kubejs/data/<mod>/loot_tables/...                                   os baús da seção [baus]
  kubejs/server_scripts/registro_datos.js                             global.REGISTRO, lido pelo registro.js

Os portões de capítulo olham as tags do jogador: quem rola a tabela por script tem de passar o jogador.
"""
import json
import os
import re
import sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTE = os.path.join(RAIZ, 'scripts', 'botin')
A = 'apocalypse:registro/'
CHAVE = {'tacz:ammo': 'AmmoId', 'tacz:modern_kinetic_gun': 'GunId', 'tacz:attachment': 'AttachmentId',
         'lrtactical:consumable': 'ConsumableId', 'lrtactical:throwable': 'ThrowableId', 'lrtactical:melee': 'MeleeWeaponId', 'minecraft:potion': 'Potion'}
ROLAGENS = {'cofre': 4, 'barril': 2, 'premio': 6}

# grupos de pouco valor: o fim da casa não muda a chance deles. Todos os outros são "bons"
COMUM = set('abrigo agua_sucia caliente cambio capilla carbon chatarra chucheria cocina construccion descartable disco electrico envase escolar estopa '
            'ferreteria ficha huesped juguete libro limpieza metal oficina papel podrido seco trabajo trapo vajilla'.split())
# como a casa terminou -> por quanto se multiplica o que é bom ('todo') e cada grupo
FINAL = {'caminaron': {'todo': 1.35}, 'saqueada': {'todo': .35}, 'evacuada': {'todo': .75, 'lata': .6, 'bebida': .6},
         'atrincherada': {'todo': 1.0, 'lata': 1.6, 'bebida': 1.4, 'herramienta': 1.5},
         'enfermo': {'todo': .95, 'cura': 2.0, 'lata': .8, 'podrido': 1.2}}
# blocos que denunciam cada fim, do mais forte ao mais fraco
SENAL = [['enfermo', ['hangingbottlerod', 'gravestone']], ['saqueada', ['damageddoor_101', 'damageddoor_41', 'damageddoor_71']],
         ['atrincherada', ['board']], ['evacuada', ['blackluggage', 'redluggage', 'greenluggage', 'khakiluggage']]]
# blocos que denunciam o cômodo
PISTA = {b: c for c, bs in {
    'cocina': 'electricoven fridge fridge_2 microwaveoven pan kettle', 'bano': 'closestool bathtub washbasin',
    'garaje': 'toolbox shelf shelf_2 shelf_3 shelf_4 mower oildrum generator gastank', 'estudio': 'desk desk_2 desk_3',
    'living': 'sofa sofa_2 oldtv oldtv_3'}.items() for b in bs.split()}


def linhas(nome):
    """{seção: [(cabeçalho, [linhas])]}, sem comentários nem linhas vazias"""
    r, atual = {}, None
    with open(os.path.join(FONTE, nome), encoding='utf-8') as f:
        for l in f:
            l = l.strip()
            if not l or l.startswith('#'):
                continue
            m = re.match(r'\[(\w+)\]\s*(.*)', l)
            if m:
                if m[1] in r:
                    sys.exit('ERRO: %s: seção repetida: %s' % (nome, m[1]))
                atual = r[m[1]] = []
            else:
                atual.append(l)
    return r


def le_grupos():
    """{grupo: [dict(id, modo, peso, min, max, portao, gasta)]}"""
    g = {}
    for nome, ls in linhas('grupos.txt').items():
        g[nome] = []
        for l in ls:
            i, peso, *resto = l.split()
            i, _, modo = i.partition('=')
            c = dict(id=i, modo=modo, peso=int(peso), min=1, max=1, portao='', gasta=False)
            for x in resto:
                if x == '%':
                    c['gasta'] = True
                elif x[0] == '@':
                    c['portao'] = x[1:]
                else:
                    c['min'], c['max'] = map(int, x.split('-'))
            g[nome].append(c)
    return g


def bloco(b):
    return b if ':' in b else 'doomsday_decoration:' + b


def comodos(k):
    """'alacena|radio.estudio,bano' -> as duas chaves"""
    a, _, b = k.partition('.')
    return [a + '.' + c for c in b.split(',')] if b else [k]


def le_matriz():
    s = linhas('matriz.txt')
    r = {'TIPO': {}, 'ABRE': {}, 'MODO': {}, 'TIRADAS': {}, 'TABLA': {}, 'BAUS': {}}
    for l in s['moveis']:
        cab, _, bs = l.partition(' = ')
        t, tick, raio, som, n = cab.split()
        r['MODO'][t] = {'t': int(tick), 'r': int(raio), 's': som}
        if int(n) > 1:
            r['TIRADAS'][t] = int(n)
        for b in bs.split():
            b, _, aberto = b.partition('>')
            if bloco(b) in r['TIPO']:
                sys.exit('ERRO: bloco repetido: ' + b)
            r['TIPO'][bloco(b)] = t
            if aberto:
                r['ABRE'][bloco(b)] = bloco(aberto)
    for l in s['tabela']:
        k, *v = l.split()
        for k in comodos(k):
            if k in r['TABLA']:
                sys.exit('ERRO: linha repetida: ' + k)
            r['TABLA'][k] = {g: int(p) for g, p in zip(v[::2], v[1::2])}
    proprias = dict(r['TABLA'])
    for l in s['iguais']:
        novo, _, de = l.partition(' = ')
        for m in de.split():
            suas = [(k.split('|')[0], k.split('|')[1][len(m):], v) for k, v in proprias.items() if '|' in k and k.split('|')[1].split('.')[0] == m and k.split('|')[0] not in ROLAGENS]
            if not suas:
                sys.exit('ERRO: %s copia um lugar sem linhas: %s' % (novo, m))
            for t, c, v in suas:
                if c and '.' in novo:
                    sys.exit('ERRO: cômodo de cômodo: %s = %s' % (novo, m))
                for k in comodos(t + '|' + novo + c):
                    r['TABLA'].setdefault(k, v)
    for l in s['baus']:
        k, _, v = l.partition(' = ')
        r['BAUS'][k] = v
    return r


def condicoes(portao):
    """'d14' -> dia 14; 'cap5+d180' -> os dois; 'd30|cap2' -> qualquer um dos dois"""
    def uma(p):
        if p[0] == 'd':
            return {'condition': 'minecraft:time_check', 'value': {'min': int(p[1:]) * 24000}}
        return {'condition': 'minecraft:entity_properties', 'entity': 'this', 'predicate': {'nbt': '{Tags:["%s_ok"]}' % p}}
    if not re.fullmatch(r'(d\d+|cap\d)([+|](d\d+|cap\d))?', portao):
        sys.exit('ERRO: portão desconhecido: ' + portao)
    if '|' in portao:
        return [{'condition': 'minecraft:any_of', 'terms': [uma(p) for p in portao.split('|')]}]
    return [uma(p) for p in portao.split('+')]


def entrada(c):
    i, _, v = c['id'].partition('|')
    e, f = {'type': 'minecraft:item', 'name': i, 'weight': c['peso']}, []
    if v:
        n = '%s:"%s"' % (CHAVE[i], v if ':' in v else 'lrtactical:' + v)
        if i == 'tacz:modern_kinetic_gun':          # descarregada
            if not c['modo']:
                sys.exit('ERRO: arma sem modo de tiro: ' + v)
            n += ',GunFireMode:"%s",GunCurrentAmmoCount:0' % c['modo']
        f.append({'function': 'minecraft:set_nbt', 'tag': '{%s}' % n})
    if c['max'] > 1:                                # depois do set_nbt: sem o tipo, a pilha de munição do TaCZ é de 1 e o jogo corta a quantidade
        f.append({'function': 'minecraft:set_count', 'count': {'type': 'minecraft:uniform', 'min': c['min'], 'max': c['max']}})
    if c['gasta']:
        f.append({'function': 'minecraft:set_damage', 'damage': {'type': 'minecraft:uniform', 'min': .15, 'max': .55}})
    if f:
        e['functions'] = f
    if c['portao']:
        e['conditions'] = condicoes(c['portao'])
    return e


def tabelas(G, R):
    """{id da tabela: json}"""
    t = {A + 'grupo_' + g: {'type': 'minecraft:chest', 'pools': [{'rolls': 1, 'entries': [entrada(c) for c in cs]}]} for g, cs in G.items()}
    for k, v in R['TABLA'].items():
        tipo, _, nome = k.partition('|')
        if tipo in ROLAGENS:
            es = [{'type': 'minecraft:loot_table', 'name': A + 'grupo_' + g, 'weight': p} for g, p in v.items()]
            if sum(v.values()) < 1000:
                es.append({'type': 'minecraft:empty', 'weight': 1000 - sum(v.values())})
            t[A + tipo + '_' + nome] = {'type': 'minecraft:chest', 'pools': [{'rolls': ROLAGENS[tipo], 'entries': es}]}
    for k, v in R['BAUS'].items():
        v, _, fica = v.partition(' + ')
        alvo = A + ('grupo_' + v[1:] if v[0] == '@' else 'cofre_' + v)
        if alvo not in t:
            sys.exit('ERRO: %s pede uma tabela que não existe: %s' % (k, v))
        t[k] = {'type': 'minecraft:archaeology' if ':archaeology/' in k else 'minecraft:chest', 'pools': [{'rolls': 1, 'entries': [{'type': 'minecraft:loot_table', 'name': alvo}]}]}
        if fica:
            i, chance, *vezes = fica.split()
            peso, total = map(int, chance.split('/'))
            quantos, sorteios = ({'type': 'minecraft:uniform', 'min': int(a), 'max': int(b)} for a, b in (x.split('-') for x in vezes))
            t[k]['pools'].append({'rolls': sorteios, 'entries': [{'type': 'minecraft:item', 'name': i, 'weight': peso, 'functions': [{'function': 'minecraft:set_count', 'count': quantos}]},
                                                                 {'type': 'minecraft:empty', 'weight': total - peso}]})
    return t


def dados(G, R):
    """global.REGISTRO"""
    return dict(TIPO=R['TIPO'], ABRE=R['ABRE'], MODO=R['MODO'], TIRADAS=R['TIRADAS'],
                TABLA={k: v for k, v in R['TABLA'].items() if k.split('|')[0] not in ROLAGENS},
                BUENO=sorted(set(G) - COMUM), FINAL=FINAL, SENAL=SENAL, PISTA=PISTA)


def confere(G, R):
    for k, v in R['TABLA'].items():
        if sum(v.values()) > 1000:
            sys.exit('ERRO: mais de 1000: ' + k)
        for g in v:
            if g not in G:
                sys.exit('ERRO: grupo que não existe: %s em %s' % (g, k))
    for t in R['MODO']:
        if t != 'pista' and t not in R['TABLA']:
            sys.exit('ERRO: móvel sem tabela geral: ' + t)
    usa = {g for v in R['TABLA'].values() for g in v}
    if set(G) - usa:
        sys.exit('ERRO: grupo sem uso: ' + ', '.join(sorted(set(G) - usa)))


def js(d):
    """uma linha por móvel, para a diferença entre versões caber numa tela"""
    o = []
    for k, v in d.items():
        if isinstance(v, dict):
            o.append(' %s: {\n%s\n }' % (json.dumps(k), ',\n'.join('  %s: %s' % (json.dumps(a), json.dumps(b, ensure_ascii=False)) for a, b in v.items())))
        else:
            o.append(' %s: %s' % (json.dumps(k), json.dumps(v, ensure_ascii=False)))
    return '{\n' + ',\n'.join(o) + '\n}\n'


def grava(p, texto):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8', newline='\n') as f:
        f.write(texto)


def main():
    dest = os.path.join(os.path.abspath(sys.argv[1]) if sys.argv[1:] else os.path.join(RAIZ, 'pack'), 'kubejs')
    G, R = le_grupos(), le_matriz()
    confere(G, R)
    T = tabelas(G, R)
    proprio = os.path.join(dest, 'data', 'apocalypse', 'loot_tables', 'registro')
    for f in os.listdir(proprio) if os.path.isdir(proprio) else ():      # a pasta é só deste script
        os.remove(os.path.join(proprio, f))
    for k, t in T.items():
        ns, p = k.split(':')
        grava(os.path.join(dest, 'data', ns, 'loot_tables', *p.split('/')) + '.json', json.dumps(t, indent=1, ensure_ascii=False) + '\n')
    d = dados(G, R)
    grava(os.path.join(dest, 'server_scripts', 'registro_datos.js'),
          '// priority: 20\n// GERADO por scripts/gen_botin.py: não editar à mão.\nglobal.REGISTRO = ' + js(d))
    print('%d grupos, %d tabelas, %d blocos (%d não mudam de aspecto), %d linhas na matriz'
          % (len(G), len(T), len(d['TIPO']), len(set(d['TIPO']) - set(d['ABRE'])), len(R['TABLA'])))


if __name__ == '__main__':
    main()
