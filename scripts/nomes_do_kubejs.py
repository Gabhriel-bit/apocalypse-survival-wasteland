"""Nomes do Minecraft que o KubeJS troca ou esconde dos scripts, tirados dos jars (e não de memória):

  python -I scripts/nomes_do_kubejs.py RHINO.jar KUBEJS.jar CLIENTE-srg.jar

Refaz testes/unit/nomes_do_kubejs.json, que testes/unit/nomes_do_kubejs.test.js usa. Rode ao atualizar o KubeJS ou o Rhino.
- RHINO.jar e KUBEJS.jar: os dois da pasta mods, das versões de pack/mods/rhino.pw.toml e pack/mods/kubejs.pw.toml.
- CLIENTE-srg.jar: libraries/net/minecraft/client/1.20.1-*/client-*-srg.jar da instalação do Forge. Tem as classes do cliente e do servidor.
Só lê os arquivos: não executa nada deles. Repete as regras de JavaMembers.getAccessibleMethods do Rhino: @RemapForJS, @HideFromJS e
@RemapPrefixForJS valem na classe e em todas as filhas, com os mixins do KubeJS já misturados."""
import gzip, io, json, os, struct, sys, zipfile
from collections import deque

RHINO, KUBE, MC = sys.argv[1:4]


# --- a tabela de nomes que o Rhino leva dentro (mm.jsmappings) ---
def tabela():
    b = io.BytesIO(gzip.decompress(zipfile.ZipFile(RHINO).read('mm.jsmappings')))
    def vi():
        r = s = 0
        while True:
            c = b.read(1)[0]; r |= (c & 127) << s; s += 7
            if not c & 128: return r
    def st(): return b.read(vi()).decode('utf8')
    assert b.read(2) == b'\0\x01'; st()
    np, nc, na = vi(), vi(), vi(); tipos = {}; cls = []
    for _ in range(np): i = vi(); tipos[i] = (st(), 0)
    for _ in range(nc):
        i = vi(); a = st(); m = st(); tipos[i] = (a or m, 0); cls.append(a or m)
    for _ in range(na): i = vi(); p = vi(); tipos[i] = (tipos[p][0], vi())
    PR = dict(void='V', boolean='Z', char='C', byte='B', short='S', int='I', long='J', float='F', double='D')
    def d(i): n, a = tipos[i]; return '[' * a + (PR.get(n) or 'L' + n.replace('.', '/') + ';')
    sig = []
    for _ in range(vi()): sig.append('(' + ''.join(d(vi()) for _ in range(vi())))
    T = {}
    for c in cls:
        nf, n0, n1 = vi(), vi(), vi(); f = {}; m = {}
        for _ in range(nf): a, r = st(), st(); f[a] = r
        for _ in range(n0): a, r = st(), st(); m[a + '('] = r
        for _ in range(n1): a, r = st(), st(); m[a + sig[vi()]] = r
        T[c.replace('.', '/')] = (f, m)
    assert not b.read(1), 'sobrou tabela'
    return T


# --- leitor mínimo de .class: nomes, descritores e anotações ---
class Cls:
    def __init__(s, dado):
        b = io.BytesIO(dado); u1 = lambda: b.read(1)[0]; u2 = lambda: struct.unpack('>H', b.read(2))[0]; u4 = lambda: struct.unpack('>I', b.read(4))[0]
        b.read(8); n = u2(); k = [None] * n; i = 1
        while i < n:
            t = u1()
            if t == 1: k[i] = b.read(u2()).decode('utf8', 'replace')
            elif t in (7, 8, 16, 19, 20): k[i] = u2()
            elif t in (5, 6): b.read(8); i += 1
            elif t == 15: b.read(3)
            else: b.read(4)
            i += 1
        def val():
            t = chr(u1())
            if t == 'e': u2(); return k[u2()]
            if t == '@': return ann()
            if t == '[': return [val() for _ in range(u2())]
            v = k[u2()]; return v
        def ann(): t = k[u2()]; return t, {k[u2()]: val() for _ in range(u2())}
        def attrs():
            r = []
            for _ in range(u2()):
                nome = k[u2()]; tam = u4(); fim = b.tell() + tam
                if nome in ('RuntimeVisibleAnnotations', 'RuntimeInvisibleAnnotations'): r += [ann() for _ in range(u2())]
                b.seek(fim)
            return dict(r)
        s.acc = u2(); s.nome = k[k[u2()]]; p = u2(); s.pai = k[k[p]] if p else None; s.ifs = [k[k[u2()]] for _ in range(u2())]
        def membros(): return [(u2(), k[u2()], k[u2()], attrs()) for _ in range(u2())]
        s.campos = membros(); s.mets = membros(); s.ann = attrs()


U = 'Ldev/latvian/mods/rhino/util/'
def carrega(jar): z = zipfile.ZipFile(jar); return {c.nome: c for c in (Cls(z.read(n)) for n in z.namelist() if n.endswith('.class') and 'META-INF' not in n and (jar != KUBE or n.startswith('dev/')))}
def prefixos(a):
    r = [v['value'] for t, v in a.items() if t == U + 'RemapPrefixForJS;']
    for t, v in a.items():
        if t.startswith(U + 'RemapPrefixForJS') and isinstance(v.get('value'), list): r += [x[1]['value'] for x in v['value']]
    return r


def aridade(desc):
    n = i = 0; p = desc[1:desc.index(')')]
    while i < len(p):
        while p[i] == '[': i += 1
        i = p.index(';', i) + 1 if p[i] == 'L' else i + 1
        n += 1
    return n


T = tabela(); mc = carrega(MC); kj = carrega(KUBE); todos = {**mc, **kj}
# mistura os mixins do KubeJS nas classes do jogo, como o Mixin faz: interfaces, métodos e anotações dos @Shadow
z = zipfile.ZipFile(KUBE); mist = []
for n in z.namelist():
    if n.endswith('.mixins.json'):
        j = json.loads(z.read(n)); mist += [(j['package'] + '.' + x).replace('.', '/') for q in ('mixins', 'client', 'server') for x in j.get(q, [])]
MX = 'Lorg/spongepowered/asm/mixin/'
for n in mist:
    m = kj[n]; a = m.ann[MX + 'Mixin;']; alvos = [x[1:-1] for x in a.get('value', [])] + [x.replace('.', '/') for x in a.get('targets', [])]
    for al in alvos:
        c = mc.get(al)
        if not c: continue
        c.ifs = c.ifs + [i for i in m.ifs if i not in c.ifs]
        for t, v in m.ann.items():
            if t.startswith(U): c.ann[t] = v
        for lista, novos in ((c.mets, m.mets), (c.campos, m.campos)):
            ja = {(x[1], x[2]): x for x in lista}
            for x in novos:
                if x[1].startswith('<'): continue
                if (x[1], x[2]) in ja:
                    v = ja[x[1], x[2]]; v[3].update({t: w for t, w in x[3].items() if t.startswith(U)})
                    if U + 'RemapForJS;' in x[3] and x[0] & 1 and not v[0] & 1: lista[lista.index(v)] = (v[0] | 1,) + v[1:]     # protegido no jar, aberto por um accesstransformer (closeContainer)
                elif MX + 'Shadow;' not in x[3] and x[0] & 1: lista.append(x)


def ve(nome):
    """O que um script enxerga nesta classe, com as regras de JavaMembers.getAccessibleMethods. -> métodos {nome: aridades}, campos, trocados {velho: (aridade, novo ou None)}"""
    inf = {}; fila = deque([nome]); campos = {}; feito = set(); troc = []
    while fila:
        n = fila.popleft(); c = todos.get(n)
        if not c or n in feito: continue
        feito.add(n); pre = prefixos(c.ann); tf, tm = T.get(n, ({}, {}))
        for acc, m, d, a in c.mets:
            if not acc & 1 or m.startswith('<') or acc & 0x1000: continue
            k = m + d[:d.index(')')]; i = inf.setdefault(k, dict(n='', h=False, a=aridade(d), v=set(), m=m, r=None)); mj = tm.get(k)
            if mj: i['v'].add(mj)
            if U + 'HideFromJS;' in a: i['h'] = True; continue
            if U + 'RemapForJS;' in a: i['n'] = i['r'] = a[U + 'RemapForJS;']['value'].strip()
            if not i['n']:
                for p in pre:
                    if m.startswith(p): i['n'] = m[len(p):]; break
            if not i['n']: i['n'] = mj or ''
        for acc, f, d, a in c.campos:
            if not acc & 1 or f in campos: continue
            novo = a[U + 'RemapForJS;']['value'] if U + 'RemapForJS;' in a else None
            campos[f] = None if U + 'HideFromJS;' in a else novo or tf.get(f) or f
            if tf.get(f) and campos[f] != tf[f]: troc.append((tf[f], 'campo', campos[f]))
        fila.extend(c.ifs)
        if c.pai: fila.append(c.pai)
    mets = {}
    for i in inf.values():
        if not i['h']: mets.setdefault(i['n'] or i['m'], set()).add(i['a'])
        for v in i['v']:
            if i['h'] or i['n'] != v: troc.append((v, i['a'], None if i['h'] else i['n']))
    return mets, {x for x in campos.values() if x}, troc


def bean(m):
    """getFoo -> foo, como JavaMembers.reflect faz"""
    for p in ('get', 'set', 'is'):
        if m.startswith(p) and len(m) > len(p):
            r = m[len(p):]
            if r[0].isupper(): r = r.lower() if len(r) == 1 else r if r[1].isupper() else r[0].lower() + r[1:]
            return r


if __name__ == '__main__':
    vis = {}; tro = {}
    for n in todos:
        me, ca, tr = ve(n); s = n.split('/')[-1]; be = {bean(k) for k in me} | ca
        for k, a in me.items():
            for x in a: vis.setdefault((k, x), set()).add(s)
        for f in be: vis.setdefault((f, 'prop'), set()).add(s)
        for v, a, novo in tr:
            if a == 'campo': v, a = v, 'prop'
            elif a == 0 and bean(v) and bean(v) not in be and bean(v) not in me: tro.setdefault((bean(v), 'prop'), {}).setdefault(novo and (bean(novo) or novo), set()).add(s)
            if a == 'prop' and v in be: continue
            tro.setdefault((v, a), {}).setdefault((novo or '') + ('*' if a != 'prop' and a in me.get(v, ()) else ''), set()).add(s)     # * = sobra outra sobrecarga com o mesmo número de argumentos
    out = []
    for (v, a), d in sorted(tro.items(), key=lambda x: str(x[0])):
        for novo, q in sorted(d.items(), key=str):
            livre = sorted(vis.get((v, a), ()), key=len)
            out.append(dict(nome=v, args=a, novo=(novo or '').strip('*') or None, sobrecarga=(novo or '').endswith('*'), dono=sorted(q, key=lambda x: (len(x), x))[:3], n=len(q), livre=[x for x in sorted(livre, key=lambda x: (len(x), x)) if x not in q][:4]))
    saida = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'testes', 'unit', 'nomes_do_kubejs.json')
    with open(saida, 'w', encoding='utf8', newline='\n') as f:
        f.write('{"jars": ' + json.dumps([os.path.basename(RHINO), os.path.basename(KUBE)]) + ',\n"nomes": [\n' + ',\n'.join(json.dumps(o, ensure_ascii=False) for o in out) + '\n]}\n')
    for o in out: print(o['nome'], o['args'], '->', o['novo'], '*' if o['sobrecarga'] else '', o['dono'], '| livre:', o['livre'])
