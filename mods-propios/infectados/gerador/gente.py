"""Infectados de cajas por receta: 16 oficios x 6 personas y las ocho unidades del ejercito. Cambiar OFICIOS cambia la gente.
python gente.py CARPETA [pixeles]   escribe infectados.bin e infectados.png para el mod
python gente.py lamina SALIDA.png oficio [oficio...]   lamina para mirar, sin abrir el juego"""
import numpy as np
import cuerpo as C, zombi as Z
from pincel import *
K = C.caja; LADOS = (('l', 1), ('r', -1)); BLANCO = np.zeros(3)
SANGRES = (SECA, FRESCA)


# ---------------------------------------------------------------- cara
BASE = ['HHHHHHHHHHHHHHHH', 'HHHHHHHHHHHHHHHH', 'HHhHHHpHHHHHhHHH', 'HhPHpPPHHhPHHPpH', 'pPPPPPPPPPPPPPPp', 'pPpPPPPPpPPPPPpp', 'pmOOOOmPPmOOOOmp', 'mOOOOOOppOOOOOOm', 'pOOEEeOmmOeEEOOp', 'pmOOOOmPPmOOOOmP', 'PpmmmpPPPPpmmpPp', 'PPPPmPpkkpPPPPPp', 'pPPpkDDDDDDkpPPp', 'pPPpkkkkkkkkpPPp', 'PpPpkDkDDkDkpPpp', 'pPpppkkkkkkppppp']
BASE8 = ['HHHHHHHH', 'HpHHHHpH', 'qpqppqpq', 'OOOqqOOO', 'OEOmmOEO', 'qppqqppq', 'qqkkkkqq', 'pkDkkDkp']
# (fila, columna, texto) sobre la cara de 16; el punto deja lo que hay
ENCIMA = dict(mejilla=[(10, 12, 'cCc'), (11, 11, 'cCCc'), (12, 10, 'ScDDcc'), (13, 10, 'kcCDCc'), (14, 11, 'SDcDc'), (15, 10, 'SSccs')], mandibula=[(11, 3, 'ck'), (11, 11, 'kc'), (12, 3, 'cDDkDDkDDc'), (13, 3, 'ckkkkkkkkc'), (14, 3, 'SkkkkkkkkS'), (15, 3, 'SckDkkDkcS')],
              ojo=[(6, 9, 'ckkkkc'), (7, 9, 'kkkkkkc'), (8, 9, 'kkkCkkc'), (9, 9, 'ckkkkS'), (10, 10, 'SScS'), (11, 11, 'S.S'), (12, 12, 'S'), (13, 12, 'S')], craneo=[(0, 9, 'cUUUUUc'), (1, 9, 'cUCCUUc'), (2, 9, 'cUUUUc'), (3, 10, 'cccS'), (4, 11, 'S.S'), (5, 11, 'S')], nariz=[(8, 7, 'mm'), (9, 6, 'ckkc'), (10, 6, 'ckkc'), (11, 6, 'SccS')])
ENCIMA8 = dict(mejilla=[(5, 6, 'cC'), (6, 6, 'kC'), (7, 6, 'Dc')], mandibula=[(6, 1, 'ckkkkc'), (7, 1, 'kDkkDk')], ojo=[(3, 5, 'ckk'), (4, 5, 'kkk'), (5, 5, 'SpS')], craneo=[(0, 4, 'cUUc'), (1, 4, 'UCUc'), (2, 5, 'S')], nariz=[(4, 3, 'kk'), (5, 3, 'cc')])


def mapa(r, g, n):
    m = [list(f) for f in (BASE if n == 16 else BASE8)]; k = n // 8; q = r['peinado']
    for y in range(n):
        for x in range(n):
            if m[y][x] in 'Hh' and (q in ('calvo', 'rapado') or q == 'corona' and y >= k // 2): m[y][x] = 'P'
            if q in ('largo', 'cola') and k < y < 7 * k and (x < k or x >= n - k) and q == 'largo': m[y][x] = 'H'
    if r['barba']:
        for y in range(11 * k // 2, n):
            for x in range(n):
                if m[y][x] in 'Ppqm' and (y > 5.7 * k or x < k or x >= n - k): m[y][x] = 'b'
    for h in r['heridas']:
        inv = g.random() < .5
        for y, x, t in (ENCIMA if n == 16 else ENCIMA8).get(h, []):
            for i, c in enumerate(t):
                if c != '.' and x + i < n: m[y][n - 1 - x - i if inv else x + i] = c
    if r['boca']:                                                              # sangre fresca que baja de la boca
        for _ in range(int(r['boca'] * 9 * k / 2)): y, x = int(g.integers(6 * k, n)), int(g.integers(k, n - k)); m[y][x] = 'S' if m[y][x] in 'Ppqmbk' and g.random() < .8 else m[y][x]
    if r['etapa'] == 2:
        for _ in range(7 * k): y, x = int(g.integers(2 * k, n)), int(g.integers(0, n)); m[y][x] = 'm' if m[y][x] in 'Pp' else m[y][x]
    return m


# ---------------------------------------------------------------- heridas: grupo, centro y radios en pixeles del jugador
HERIDAS = dict(costillas=('torso', (2.6, 18.6, 2), (1.9, 2.3, 1.6)), costado=('torso', (-3.4, 17.2, 1), (1.6, 2.2, 1.9)), vientre=('torso', (-.3, 13.9, 2), (2.5, 1.7, 1.5)), pecho=('torso', (-2, 21, 2), (1.5, 1.5, 1.)), espalda=('torso', (.6, 19, -2), (2.3, 3.2, 1.2)),
               hombro=('brazo_l', (6.9, 22.4, .3), (2., 1.9, 2.3)), antebrazo=('brazo_r', (-7, 15.6, 1.3), (1.8, 1.9, 1.7)), muslo=('pierna_l', (2.2, 9, 2), (1.6, 1.8, 1.4)), rodilla=('pierna_r', (-2.2, 6.3, 2), (1.7, 1.9, 1.4)), canilla=('pierna_l', (2, 3.9, 2), (1.2, 1.7, 1.4)))
GRUPO = dict(cabeza='cabeza', pecho='torso', vientre='torso', torso='torso'); GRUPO.update({f'{a}_{l}': f'{b}_{l}' for l in 'lr' for a, b in (('brazo', 'brazo'), ('antebrazo', 'brazo'), ('muslo', 'pierna'), ('pantorrilla', 'pierna'), ('pierna', 'pierna'), ('pie', 'pierna'))})


class Persona:
    def __init__(s, r, pixeles=32):
        s.r, s.px = r, pixeles; s.g = np.random.default_rng(r['semilla']); s.S = r['semilla'] * 131; s.R, s.silueta, s.encima = [], [], {}; t = lambda k, c=.85: rampa(r[k], c)
        s.piel_, s.pelo_, s.sup, s.sup2, s.inf, s.inf2, s.zap = t('piel', .9), t('cpelo', 1.), t('csup'), t('csup2'), t('cinf'), t('cinf2'), t('czap', 1.); s.cam = t('ccam'); s.an = 3 if r['mujer'] or r['cuerpo'] == 'flaco' else 4; s.tx, s.tz = dict(robusto=(4.45, 2.95), flaco=(3.85, 1.8)).get(r['cuerpo'], (4, 2)); s.mapa = {n: mapa(r, np.random.default_rng(r['semilla']), n) for n in (8, 16)}
        s.viste(); s.cabeza()

    def ad(s, f, parte, hueso, a, b, sil=None, **k):
        if hueso in ('chest', 'pelvis') and abs(a[2]) != s.tz:                # las piezas de adelante y de atras siguen al torso robusto o flaco
            d = s.tz - 2 if a[2] >= 1.5 else 2 - s.tz * .92 if b[2] <= -1.8 else 0; a, b = (a[0], a[1], a[2] + d), (b[0], b[1], b[2] + d)
        c = K(parte, hueso, a, b, **k); s.R.append((c, f))
        if sil is not None: s.silueta.append((c._replace(nivel=sil), f))

    def liso(s, ram, i=0, k=.9): return lambda P, c: tono(ram, P, c, s.S + i, k)

    # ---- pintura
    def tela(s, P, c, ram, ram2, tipo, i=0):
        r = tono(ram, P, c, s.S + i, 1.); u = P[..., 2] if c in ('izq', 'der') else P[..., 0]; b = tono(ram2, P, c, s.S + i + 1, .8); y = P[..., 1]; fl = lambda v: np.floor(v + 1000.01)
        m = dict(cuadros=(fl(u) % 3 == 0) ^ (fl(y) % 3 == 0), rayas=fl(u / 1.) % 2 == 0, finas=fl(u) % 3 == 0, puntos=bloque(P, 1., s.S + i + 2) > .84).get(tipo)
        if tipo == 'camo': q = ruido(P * [1, .8, 1], 2.3, s.S + i + 3); r[q > .56] = b[q > .56]; z = ruido(P + 50, 1.9, s.S + i + 4) > .68; r[z] = tono(rampa('2c2b22', .6), P, c, s.S)[z]
        elif m is not None: r[m] = b[m] * (.96 if tipo == 'cuadros' else 1)
        return r

    def mugre(s, r, P, c, i=0):
        q = s.r['sucio']; m = ruido(P, 2.1, s.S + 20 + i) > .86 - .30 * q; m |= P[..., 1] < (1 + 4.2 * q) * bloque(P * [1, 0, 1], 1., s.S + 21 + i); r[m] = tono(BARRO, P, c, s.S + 22)[m]; return r

    def hd(s, h, P):
        g, o, ra = HERIDAS[h]; P = P * [1, 1, 2 / s.tz] if g == 'torso' else P * [1 if s.an == 4 or g[0] != 'b' else 1.06, 1, 1]; return np.linalg.norm((P - o) / ra, axis=-1) + .30 * (bloque(P, 1., s.S + 30) - .5)

    def herido(s, r, P, c, grupo):
        """Sangre, carne y hueco de cada herida del grupo, y la que cae de la boca y de las manos."""
        for k, h in enumerate(x for x in s.r['heridas'] if x in HERIDAS and HERIDAS[x][0] == grupo):
            d = s.hd(h, P); r = Z.pinta_sangre(r, P, np.clip(1.25 - .5 * d, 0, .8) + .25 * (P[..., 1] < HERIDAS[h][1][1]) * (d < 2.6), s.S + k, .5); m = d < 1; r[m] = tono(CARNE, P, c, s.S + 31, .9)[m]; r[d < .62] = CARNE[0] * .7
        if grupo == 'torso' and s.r['boca']: r = Z.pinta_sangre(r, P, .62 * s.r['boca'] * Z.bola(P, [.4, 22, 2], [2.4, 4.2, 2.6]), s.S + 33, .5)
        if grupo.startswith('brazo') and s.r['manos'] > (grupo[-1] == 'l'): r = Z.pinta_sangre(r, P, .85 * (P[..., 1] < 14.5) * np.clip((15 - P[..., 1]) / 2, 0, 1), s.S + 34, .4)
        return r

    def hueco(s, r, P, m=None):
        """Capa de tela en relieve: le faltan los agujeros de las heridas."""
        m = np.ones(P.shape[:2], bool) if m is None else m
        for h in s.r['heridas']:
            if h in HERIDAS: m = m & (s.hd(h, P) > 1.18)
        return np.dstack([r[..., :3], m.astype(float)])

    def piel(s, P, c, i=0):
        r = tono(s.piel_, P, c, s.S + 40 + i); m = ruido(P, 2.6, s.S + 41) > .72 - .08 * s.r['etapa']; r[m] = tono(MORADO, P, c, s.S + i, .8)[m]; return r

    def cuerpo(s, P, c, parte):
        """Lo que va pintado sobre las cajas del cuerpo."""
        r, g, y, x = s.r, GRUPO[parte], P[..., 1], P[..., 0]; l = g[-1]
        if g == 'cabeza': return s.craneo(P, c)
        if g == 'torso':
            abierta = r['sup'] in ('campera', 'saco', 'bata'); q = s.tela(P, c, s.cam if abierta or r['sup'] == 'overol' else s.sup, s.sup2, 'liso' if abierta or r['sup'] == 'overol' else r['tsup'], 1)
            if c == 'frente' and not r['sup'] in ('buzo', 'bata_paciente'): m = (y > 23) & (np.abs(x) < 1.6); q[m] = s.piel_[2]
            m = y < 12.9; q[m] = CUERO[1] if r['sup'] != 'bata_paciente' else q[m]; q[m & (np.abs(x) < .8) & (c == 'frente')] = METAL[3] if r['sup'] != 'bata_paciente' else s.sup[1]
            return s.herido(s.mugre(q, P, c, 1), P, c, g)
        if g.startswith('brazo'):
            q = s.piel(P, c, 1); m = y > s.manga[l]; q[m] = s.telamanga(P, c, l)[m]; q[y < 12.8] *= .85
            if r.get('guantes'): m = y < 14.2; q[m] = tono(rampa(r['guantes']), P, c, s.S + 44)[m]
            if r.get('pulsera') and l == 'l': q[(y > 13) & (y < 14)] = hexa(r['pulsera'])
            return s.herido(q, P, c, g)
        q = s.tela(P, c, s.inf, s.inf2, r['tinf'], 50) if r['inf'] != 'piernas' else s.piel(P, c, 6)
        if l == r['rota']: m = y < 4.2 + 2 * bloque(P * [1, 0, 1], 1., s.S + 45); q[m] = s.piel(P, c, 7)[m]
        q = s.mugre(q, P, c, 3 + (l == 'r')); q = s.herido(q, P, c, g)
        if l != r['descalzo']: m = y < (4.4 if r['zapato'] == 'bota' else 2.2); q[m] = s.calzado(P, c)[m]
        else: m = y < 1; q[m] = tono(BARRO, P, c, s.S + 46)[m]
        return q

    def calzado(s, P, c):
        r = tono(s.zap, P, c, s.S + 47); r[P[..., 1] < .55] = SUELA[1] if s.r['zapato'] != 'zapatilla' else rampa('8a877c')[2]
        if c == 'frente' and s.r['zapato'] != 'zapato': r[(P[..., 1] > 1.6) & (np.abs(np.abs(P[..., 0]) - 2) < 1) & (np.mod(np.floor(P[..., 1] * 2), 2) == 0)] = rampa('8d8468')[2]
        return r

    def telamanga(s, P, c, l): return s.mugre(s.tela(P, c, s.sup if s.r['sup'] != 'overol' else s.cam, s.sup2, s.r['tsup'] if s.r['sup'] != 'overol' else 'liso', 60), P, c, 5)

    def craneo(s, P, c):
        n = 8 if P.shape[1] <= 8 and c == 'frente' else 16; q = s.r['peinado']
        if c == 'frente': return s.cara(P, s.mapa[n])
        x, y, z = P[..., 0], P[..., 1], P[..., 2]; r = s.piel(P, c, 2); f = 1.1 * (bloque(P * [1, 0, 1], 1., s.S + 26) - .5); lar = dict(largo=(24.2, 24.), corona=(27.4, 25.)).get(q, (28.2, 25.6))
        if q != 'calvo':
            m = (c == 'arriba') & (q != 'corona') | (c != 'arriba') & (c != 'abajo') & (y > (lar[0] if c != 'atras' else lar[1]) + f + np.where(z > 1.5, 2.2 if q != 'corona' else 9, 0) * (c != 'atras')) & ((q != 'corona') | (y < 30)); t = tono(s.pelo_, P, c, s.S + 8, 1.2); r[m] = t[m] if q != 'rapado' else (t[m] * .45 + r[m] * .55)
        if c in ('izq', 'der'): r[(np.abs(z + .3) < .8) & (np.abs(y - 28) < 1)] = s.piel_[1]
        if 'nuca' in s.r['heridas']: d = np.linalg.norm((P - [1, 26, -4]) / [2.2, 1.8, 2], axis=-1); r = Z.pinta_sangre(r, P, np.clip(1.3 - .5 * d, 0, .8), s.S + 48); r[d < .8] = CARNE[0]
        if 'cuello' in s.r['heridas'] and c in ('izq', 'abajo'): d = np.linalg.norm((P - [4, 24.4, 0]) / [2, 1.8, 2.6], axis=-1); r = Z.pinta_sangre(r, P, np.clip(1.3 - .5 * d, 0, .8), s.S + 49); r[d < .8] = CARNE[1]
        return r

    def cara(s, P, mapa):
        h, w = P.shape[:2]; n = len(mapa); r = np.zeros((h, w, 3)); j = bloque(P, .5, s.S + 5) - .5; T = dict(P=(s.piel_, 3), p=(s.piel_, 2), q=(s.piel_, 1), m=(MORADO, 2), O=(MORADO, 0), H=(s.pelo_, 2), h=(s.pelo_, 3), b=(s.pelo_, 2), c=(CARNE, 2), C=(CARNE, 0), D=(DIENTE, 2), s=(SECA, 2), S=(FRESCA, 2), k=(CARNE, 0), U=(HUESO, 2), e=(SECA, 0))
        for y in range(h):
            for x in range(w): q = mapa[min(n - 1, int((32 - P[y, x, 1]) / 8 * n))][min(n - 1, int((P[y, x, 0] + 4) / 8 * n))]; r[y, x] = hexa('bfb27e') if q == 'E' else T[q][0][int(np.clip(round(T[q][1] + j[y, x] * 1.3 * (q in 'PpqmHhb')), 0, 4))] * (.55 if q in 'kC' else 1)
        return r

    # ---- capas de tela con relieve
    def capa(s, grupo, f, nombre, infla=.5, baja=10.6, capa='sup', nivel=2):
        """Envuelve el torso, un brazo o una pierna. f(P, cara) -> RGBA. baja: hasta que altura llega."""
        s.encima.setdefault(grupo, []).append(f); k = dict(capa=capa, infla=infla, nivel=nivel); l = grupo[-1]; o = lambda a, b: (min(a, b), max(a, b)); q = 1 if l == 'l' else -1
        if grupo == 'torso':
            s.ad(f, nombre + '_a', 'chest', (-s.tx, max(16, baja), -s.tz), (s.tx, 24, s.tz), sin=('abajo',), **k)
            if baja < 16: s.ad(f, nombre + '_b', 'pelvis', (-s.tx, baja, -s.tz), (s.tx, 16, s.tz), sin=('arriba', 'abajo'), **k)
        else:
            x0, x1 = o(4 * q, (4 + s.an) * q) if grupo[0] == 'b' else o(0, 4 * q); h1, h2, co, al = ('uarm_', 'farm_', 18, 24) if grupo[0] == 'b' else ('thigh_', 'calf_', 6, 12)
            s.ad(f, nombre + '_a' + l, h1 + l, (x0, max(co, baja), -2), (x1, al, 2), sin=('abajo',) if grupo[0] == 'b' else ('arriba', 'abajo'), **k)
            if baja < co: s.ad(f, nombre + '_b' + l, h2 + l, (x0, baja, -2), (x1, co, 2), sin=('arriba', 'abajo'), **k)

    def talla(s, c):
        if c.hueso in ('chest', 'pelvis'): return c._replace(a=(-s.tx, c.a[1], -s.tz), b=(s.tx, c.b[1], s.tz))
        if 'brazo' in c.parte: q = 1 if c.parte[-1] == 'l' else -1; x = sorted((4 * q, (4 + s.an) * q)); return c._replace(a=(x[0], *c.a[1:]), b=(x[1], *c.b[1:]))
        return c

    def borde(s, P, y0, alto=1.5, i=0): return P[..., 1] > y0 + alto * bloque(P * [1, 0, 1], 1., s.S + 70 + i)

    def viste(s):
        r = s.r; t = r['sup']; corta = t in ('remera', 'bata_paciente') or r.get('corta'); s.manga = {l: (19.4 if corta else 12.9 + .6) for l in 'lr'}
        if r['arrancada']: s.manga[r['arrancada']] = max(s.manga[r['arrancada']], 19.)
        for c in C.cajas(True, True, True, True):
            if c.parte == 'cabeza': c = c._replace(a=(-4, 25, -4))
            c = s.talla(c)
            s.R.append((c, lambda P, q, n=c.parte: s.cuerpo(P, q, n)))
        paz = lambda f: lambda P, c: s.hueco(s.herido(f(P, c), P, c, 'torso'), P, s.borde(P, 10.6, i=1)) if c != 'arriba' else s.hueco(f(P, c), P)
        sup = lambda P, c: s.mugre(s.tela(P, c, s.sup, s.sup2, r['tsup'], 1), P, c, 1)
        def abierta(P, c, a=1.25, solapa=True):
            q = sup(P, c); x, y = P[..., 0], P[..., 1]; m = s.borde(P, 10.6 if t != 'saco' else 10.2, i=2)
            if c == 'frente': e = np.abs(x + .1) - a - .10 * np.abs(y - 18); m &= e > 0; q[e < 1] = s.sup[1]; q[(np.abs(y - 20.6) < .5) & (np.abs(x) > 2.3)] = s.sup[1]
            q = Z.pinta_sangre(q, P, .55 * r['boca'] * Z.bola(P, [.4, 21, 2.6], [2.6, 4.5, 2]) + 1e-9, s.S + 35, .3) if c == 'frente' else q; return s.hueco(q, P, m | (c == 'arriba'))
        if t in ('campera', 'saco', 'bata'):
            s.capa('torso', abierta, 'abrigo', .55, 10.4)
            for l, q in LADOS: s.ad(s.liso(s.sup, 37), 'solapa_' + l, 'chest', (min(q * 1.3, q * 3.4), 21.6 if t != 'campera' else 22.6, 2.45), (max(q * 1.3, q * 3.4), 24.8, 3.1), capa='sup', giro=((6, 0, q * 14), (q * 2.4, 23.4, 2.6)), nivel=1)
            s.ad(s.liso(s.sup, 36), 'cuello', 'chest', (-3.5, 23.5, -2.9), (3.5, 25.2, -2), capa='sup', giro=((-12, 0, 0), (0, 24, -2)), nivel=1)
            if t == 'bata':
                for l, q in LADOS: s.capa('pierna_' + l, lambda P, c, q=q: s.hueco(sup(P, c), P, (s.borde(P, 3.6, 1.8, 3)) & ~((c == 'frente') & (P[..., 0] * q < 1.2))), 'faldon', .7, 3.4, nivel=2)
        elif t == 'buzo':
            s.capa('torso', paz(sup), 'buzo', .5, 10.8); s.ad(s.liso(s.sup, 38), 'bolsillo', 'pelvis', (-2.6, 12.4, 2.4), (2.6, 15.6, 3.1), capa='sup', nivel=1); s.ad(s.liso(s.sup, 39), 'capucha', 'chest', (-3.2, 21.6, -4.1), (3.2, 25, -2.2), capa='sup', giro=((-14, 0, 0), (0, 23, -2)), nivel=2)
        elif t == 'bata_paciente':
            s.capa('torso', paz(sup), 'camison', .45, 12)
            for l, q in LADOS: s.capa('pierna_' + l, lambda P, c: s.hueco(s.herido(sup(P, c), P, c, 'pierna_l'), P, s.borde(P, 4.6, 1.6, 4)), 'camison_f', .75, 4.4)
        elif t in ('camisa', 'remera'): s.capa('torso', paz(sup), 'camisa', .32, 10.8)
        elif t == 'overol':
            def peto(P, c): x, y = np.abs(P[..., 0]), P[..., 1]; q = s.mugre(s.tela(P, c, s.sup, s.sup2, 'liso', 1), P, c, 1); m = (y < 16.5) | (c in ('frente', 'atras')) & ((x < 3) & (y < 21.4) | (np.abs(x - 2.5) < .6)) | (c == 'arriba') & (np.abs(x - 2.5) < .6); return s.hueco(s.herido(q, P, c, 'torso'), P, m)
            s.capa('torso', peto, 'peto', .4, 12); s.ad(s.liso(s.sup, 38), 'bolsillo', 'chest', (-1.7, 17.6, 2.3), (1.7, 20, 2.95), capa='sup', nivel=1)
            for l, q in LADOS: s.ad(s.liso(METAL, 39), 'hebilla_' + l, 'chest', (q * 2.5 - .55, 20.7, 2.4), (q * 2.5 + .55, 21.7, 2.95), nivel=0)
        elif t == 'metida':
            for l, q in LADOS: s.ad(s.liso(s.sup, 38), 'bolsillo_' + l, 'chest', (min(q * 1.1, q * 3.2), 19, 2), (max(q * 1.1, q * 3.2), 21, 2.4), capa='sup', nivel=1); s.ad(s.liso(s.sup2, 39), 'charretera_' + l, 'chest', (min(q * 2.2, q * 4.4), 24, -.9), (max(q * 2.2, q * 4.4), 24.5, .9), capa='sup', nivel=0)
        if r.get('corbata'): s.ad(lambda P, c: Z.pinta_sangre(tono(rampa(r['corbata']), P, c, s.S + 41), P, .5 * Z.bola(P, [0, 20, 2], [2, 3, 2]), 4), 'corbata', 'chest', (-.65, 14.6 if t != 'saco' else 16, 2.02), (.65, 22.9, 2.5), giro=((-2, 0, 5), (0, 23, 2)), nivel=2)
        for l, q in LADOS:                                                      # mangas
            if s.manga[l] < 23: s.capa('brazo_' + l, lambda P, c, l=l, h=s.manga[l], z=(l == r['arrancada']): s.hueco(s.herido(s.telamanga(P, c, l), P, c, 'brazo_' + l), P, P[..., 1] > h + (1.8 if z else .0) * bloque(P * [1, 0, 1], 1., s.S + 39)), 'manga', .42 if not corta else .3, max(12.9, s.manga[l] - .4) if s.manga[l] > 18 else 13.4)
            if s.manga[l] < 18 and t in ('campera', 'buzo', 'saco', 'bata'): s.ad(s.liso(s.sup, 42), 'punio_' + l, 'farm_' + l, (min(4 * q, (4 + s.an) * q), 13, -2), (max(4 * q, (4 + s.an) * q), 14, 2), capa='sup', infla=.65, sin=('arriba',), nivel=0)
        for l, q in LADOS:                                                      # pies, y pantalon con botamanga
            x0, x1 = min(0, 4 * q), max(0, 4 * q)
            if l != r['descalzo']:
                s.ad(lambda P, c: s.calzado(P, c), 'puntera_' + l, 'foot_' + l, (x0 + .1, 0, 1.6), (x1 - .1, 1.8, 3.5), capa='zapato', sin=('atras',), nivel=1)
                if r['zapato'] == 'bota': s.ad(lambda P, c: s.calzado(P, c), 'cania_' + l, 'calf_' + l, (x0, 2, -2), (x1, 4.6, 2), capa='zapato', infla=.35, sin=('abajo',), nivel=1)
            else: s.ad(lambda P, c: s.piel(P, c, 7) * .92, 'dedos_' + l, 'foot_' + l, (x0 + .3, 0, 1.7), (x1 - .3, 1.1, 3.1), sin=('atras',), nivel=1)
            if r['inf'] == 'pollera': s.capa('pierna_' + l, lambda P, c: s.hueco(s.mugre(s.tela(P, c, s.inf, s.inf2, r['tinf'], 50), P, c, 3), P, s.borde(P, 5.2, 1.4, 5)), 'pollera', .8, 5, capa='inf')
            elif r['inf'] == 'pantalon' and l != r['rota'] and r['zapato'] != 'bota': s.ad(lambda P, c: s.hueco(s.mugre(s.tela(P, c, s.inf, s.inf2, r['tinf'], 50), P, c, 3), P, s.borde(P, 1.7, 1.2, 6)), 'botamanga_' + l, 'calf_' + l, (x0, 1.7, -2), (x1, 5, 2), capa='inf', infla=.3, sin=('arriba', 'abajo'), nivel=1)
        if t not in ('bata_paciente', 'overol'): s.ad(lambda P, c: np.where(((c == 'frente') & (np.abs(P[..., 0]) < .9))[..., None], METAL[3], tono(CUERO if not r.get('cinto') else rampa(r['cinto']), P, c, s.S + 41)), 'cinturon', 'pelvis', (-s.tx, 11.7, -s.tz), (s.tx, 12.9, s.tz), capa='zapato', infla=.28 if t in ('metida', 'saco', 'campera') else .2, sin=('arriba', 'abajo'), nivel=1)
        s.equipo(); s.siluetas(); _O.pone(s); s.relieve()

    def equipo(s):
        r = s.r; ch = r.get('chaleco')
        if ch == 'tactico':
            V = rampa(r['cchal']); f = lambda P, c: s.hueco(Z.pinta_sangre(tono(V, P, c, s.S + 80), P, .5 * r['boca'] * Z.bola(P, [.4, 21, 3], [2.6, 3, 2]), s.S + 36, .3), P, (np.abs(P[..., 0]) < 3.6) | (P[..., 1] < 20.5) & (c != 'arriba')); s.capa('torso', f, 'chaleco', 1.0, 14.2, capa='chaleco')
            for k, x in enumerate((-3.3, -1.05, 1.2)): s.ad(s.liso(V, 81 + k), f'cargador{k}', 'chest', (x, 15.8, 2.9), (x + 1.8, 19.1, 4), capa='chaleco', nivel=1)
            s.ad(s.liso(rampa('23231f'), 85), 'radio', 'chest', (2.1, 20.2, 2.9), (3.5, 22.8, 3.9), capa='chaleco', nivel=1); s.ad(s.liso(rampa('1b1b19'), 86), 'antena', 'chest', (2.9, 22.8, 3.1), (3.3, 25.6, 3.5), nivel=0)
        if ch == 'reflectante':
            V = rampa(r['cchal'], 1.); B = rampa('a9a78e', .7)
            def f(P, c): q = s.mugre(tono(V, P, c, s.S + 80), P, c, 7); x, y = np.abs(P[..., 0]), P[..., 1]; b = (np.abs(y - 15) < .8) | (c in ('frente', 'atras')) & (np.abs(x - 2.5) < .6) & (y > 15); q[b] = tono(B, P, c, s.S + 81)[b]; return s.hueco(s.herido(q, P, c, 'torso'), P, ~((c == 'frente') & (np.abs(P[..., 0]) < .6)))
            s.capa('torso', f, 'chaleco', .8, 12.6, capa='chaleco')
        if ch == 'delantal':
            V = rampa(r['cchal'], .8); f = lambda P, c: s.hueco(Z.pinta_sangre(s.mugre(tono(V, P, c, s.S + 80), P, c, 7), P, .8 * Z.bola(P, [0, 15, 2], [3.4, 4, 3]), s.S + 37, .4), P, (c == 'frente') & ((P[..., 1] < 21.5) & (np.abs(P[..., 0]) < 3.4) | (np.abs(np.abs(P[..., 0]) - 2.4) < .5)) | (np.abs(P[..., 1] - 13.6) < .5)); s.capa('torso', f, 'delantal', .62, 12, capa='chaleco')
            for l, q in LADOS: s.capa('pierna_' + l, lambda P, c: s.hueco(Z.pinta_sangre(s.mugre(tono(V, P, c, s.S + 80), P, c, 7), P, .5 * Z.bola(P, [0, 11, 2], [4, 4, 3]), s.S + 38), P, (c == 'frente') & s.borde(P, 5, 1.4, 8)), 'delantal_f', .62, 5, capa='chaleco')
        if r.get('mochila'):
            V = rampa(r['mochila']); s.ad(s.liso(V, 82), 'mochila', 'chest', (-3, 14.8, -5.8), (3, 23.2, -2.4), sin=('frente',), sil=4, capa='chaleco', nivel=2); s.ad(s.liso(V, 83), 'mochila_b', 'chest', (-2.3, 15.2, -6.9), (2.3, 18.8, -5.8), capa='chaleco', nivel=1); s.ad(s.liso(rampa('6b6350'), 84), 'manta', 'chest', (-4, 23.2, -5.8), (4, 25.4, -3.4), sil=3, capa='chaleco', nivel=1)
            for l, q in LADOS: s.ad(s.liso(V, 85), 'correa_' + l, 'chest', (q * 2.6 - .55, 16, 2.1), (q * 2.6 + .55, 24.4, 2.75 if not ch else 3.3), capa='chaleco', nivel=1)
        if r.get('camilla'): s.ad(s.liso(rampa(r['camilla']), 87), 'camilla', 'chest', (-1.9, 11, -6.2), (1.9, 27.4, -2.4), sil=4, capa='chaleco', giro=((0, 0, 24), (0, 19, -3)), nivel=2); s.ad(s.liso(CUERO, 88), 'correa', 'chest', (-.6, 13.4, 2.3), (.6, 25.4, 2.9), giro=((0, 0, 32), (0, 19, 2)), nivel=1)
        if r.get('herramientas'):
            s.ad(s.liso(CUERO, 89), 'cartuchera', 'pelvis', (4.1, 9.6, -1.2), (5.5, 12.6, 1.4), capa='zapato', nivel=1); s.ad(s.liso(METAL, 90), 'llave', 'pelvis', (4.6, 12.4, -.5), (5.1, 14.6, .2), giro=((8, 0, -6), (4.8, 12, 0)), nivel=0); s.ad(s.liso(CUERO, 91), 'bolsita', 'pelvis', (-3.4, 10, 2.1), (-1.2, 12.2, 3.2), capa='zapato', nivel=1)
        if r.get('pistolera'): s.ad(s.liso(rampa('1c1c1c'), 92), 'pistolera', 'thigh_r', (-5.3, 7.4, -1.1), (-4.1, 11.6, 1.3), nivel=1)
        if r.get('estetoscopio'):
            G = rampa('26282a')
            for l, q in LADOS: s.ad(s.liso(G, 93), 'esteto_' + l, 'chest', (q * 1.7 - .3, 18.4, 2.6), (q * 1.7 + .3, 24.6, 3.1), giro=((0, 0, q * 5), (q * 1.7, 24, 2.8)), nivel=1)
            s.ad(s.liso(METAL, 94), 'campana', 'chest', (.9, 17.4, 2.6), (2.1, 18.6, 3.3), nivel=0)
        if r.get('insignia'): s.ad(s.liso(rampa(r['insignia'], .6), 95, .4), 'insignia', 'chest', (1.5, 20.2, 2.4 if ch != 'reflectante' else 2.8), (3, 21.4, 2.85 if ch != 'reflectante' else 3.1), nivel=1)
        if r.get('banda'): s.capa('brazo_l', lambda P, c: np.dstack([tono(rampa(r['banda'], .6), P, c, s.S + 96, .5), (np.abs(P[..., 1] - 21) < 1).astype(float)]), 'banda', .62, 19, capa='chaleco')
        if r.get('cruz'):
            R1, B1 = rampa('b0aa98', .6), rampa('3f5f45', .7)   # primeros auxilios: blanco sobre verde; la cruz roja es un emblema protegido
            def cruz(P, c):
                i, m = (0, -6) if c in ('frente', 'atras') else (2, 0); x, y = np.abs(P[..., i] - m), np.abs(P[..., 1] - 21.3); q = (x < .55) | (np.abs(P[..., 1] - 21) < .55)
                if s.px == 16: q = (np.arange(x.shape[1]) == x[0].argmin())[None] | (np.arange(y.shape[0]) == y[:, 0].argmin())[:, None]      # con pixeles grandes: siempre una columna y una fila enteras
                return np.where(q[..., None], R1[2], tono(B1, P, c, s.S + 97))
            s.ad(cruz, 'cruz', 'uarm_r', (-4 - s.an, 19.4, -2), (-4, 22.6, 2), capa='chaleco', infla=.62, sin=('arriba', 'abajo'), nivel=2)
        if r.get('numero'):
            N = ['101', '110', '010', '010', '111']; n = int(r['semilla'])
            def f(P, c): x, y = P[..., 0], P[..., 1]; m = (np.abs(x) < 2.6) & (np.abs(y - 20) < 1.6) & (bloque(P * [1, 1, 0], 1., n) > .45) & (np.mod(np.floor(x + 100), 3) != 2); return np.dstack([np.zeros(P.shape) + rampa('2b2b2a')[1], (m & (c == 'frente')).astype(float)])
            s.capa('torso', f, 'numero', .54, 17, nivel=2)

    def siluetas(s):
        """Lo que distingue a los tres cuerpos de soldados aun a contraluz: escudo, mascara de gas con capucha, visera y hombreras."""
        r = s.r
        if r.get('escudo'):
            V = rampa('2c3032', 1.); B = rampa('a7a58e', .7)
            def f(P, c):
                q = s.mugre(tono(V, P, c, s.S + 400), P, c, 11); x, y = P[..., 0] - 7.4, P[..., 1]
                if c in ('frente', 'atras'): v = (y > 21) & (y < 25.6) & (np.abs(x) < 3.4); q[v] = tono(rampa('6f7a7a', .8), P, c, s.S + 401)[v]; b = np.abs(y - 18.6) < .9; q[b] = tono(B, P, c, s.S + 402)[b]; e = np.hypot(x + 1, y - 13); q[(e < 1.6 + 1.4 * bloque(P, .5, s.S + 403)) & (np.abs(np.abs(x + 1) - np.abs(y - 13)) < .5)] = V[0]; q = Z.pinta_sangre(q, P, .8 * Z.bola(P, [9, 15, 4], [2.4, 4.5, 3]), s.S + 404)
                return q
            s.ad(f, 'escudo', 'farm_l', (2.6, 5.6, 2.9), (13.4, 27.4, 3.7), capa='chaleco', nivel=4, sil=4); s.ad(s.liso(CUERO, 405), 'asa', 'farm_l', (5, 13.6, 2), (7, 14.8, 3), nivel=0)
        if r.get('antigas'):
            V = rampa('23251f', 1.); f = s.liso(V, 406); s.ad(f, 'mascara', 'head', (-3.6, 23.6, 3.4), (3.6, 30, 5), capa='casco', nivel=3, sil=4); s.ad(f, 'hocico', 'head', (-1.7, 22.8, 4.8), (1.7, 26, 7.2), capa='casco', nivel=3, sil=4)
            for l, e in LADOS: s.ad(lambda P, c: tono(rampa('9a9a7a', .8), P, c, s.S + 407, .6) if c == 'frente' else V[1] + np.zeros(P.shape), 'vidrio_' + l, 'head', (min(e * .5, e * 3.1), 26.6, 4.9), (max(e * .5, e * 3.1), 29.2, 5.6), capa='casco', nivel=3, sil=4); s.ad(s.liso(rampa('4f5340', 1.), 408), 'filtro_' + l, 'head', (min(e * 1.5, e * 4.4), 22.6, 5), (max(e * 1.5, e * 4.4), 25.2, 7.8), giro=((0, e * 24, 0), (e * 2, 24, 5)), capa='casco', nivel=3, sil=4)
            s.ad(s.liso(rampa('4f5340', 1.), 409), 'bolso_m', 'pelvis', (4, 7.4, -2.6), (6.6, 13, 2.4), capa='chaleco', nivel=2, sil=3)
        if r.get('visera'):
            V = rampa('1c1e20', 1.); s.ad(lambda P, c: tono(rampa('3b4448', 1.), P, c, s.S + 410) if c == 'frente' else tono(V, P, c, s.S + 411), 'visera', 'head', (-4.6, 28.8, 4.8), (4.6, 33.2, 5.7), giro=((-42, 0, 0), (0, 29.4, 5)), capa='casco', nivel=3, sil=4)
            for l, e in LADOS: s.ad(s.liso(V, 412), 'hombrera_' + l, 'uarm_' + l, (min(e * 3.8, e * 9.4), 21.2, -2.9), (max(e * 3.8, e * 9.4), 25.2, 2.9), giro=((0, 0, e * -8), (e * 6, 23, 0)), capa='chaleco', nivel=3, sil=4); s.ad(s.liso(V, 413), 'rodillera_' + l, 'calf_' + l, (min(e * .2, e * 3.8), 4.4, 1.8), (max(e * .2, e * 3.8), 7, 3.1), capa='chaleco', nivel=2, sil=3)
            s.ad(s.liso(V, 414), 'gola', 'chest', (-4.2, 23, -3.6), (4.2, 25.6, 3.4), capa='chaleco', nivel=3, sil=4)

    def relieve(s):
        """Hueso y visceras que sobresalen de la herida."""
        h = s.r['heridas']; hu = lambda i: s.liso(HUESO, i, .7)
        if 'costillas' in h:
            for k, (y, x1) in enumerate(((17.1, 3.6), (18.5, 4.1), (19.9, 3.9))): s.ad(hu(100 + k), f'costilla{k}', 'chest', (1., y, 1.8), (x1, y + .65, 2.4), giro=((0, 6, -9), (4, y, 2)), nivel=1)
        if 'costado' in h:
            for k, y in enumerate((16.3, 17.7, 19.1)): s.ad(hu(103 + k), f'costado{k}', 'chest', (-4.4, y, -.6), (-3.8, y + .6, 2), giro=((7, 0, 0), (-4, y, 0)), nivel=1)
        if 'vientre' in h:
            for k, (a, b, g) in enumerate((((-2.1, 12.9, 1.9), (1.3, 14, 3.1), (0, 5, 8)), ((-1.4, 11.2, 2), (-.3, 13.3, 3.2), (0, 0, -9)), ((.2, 10, 2.1), (1.2, 13.4, 3), (4, 0, 12)))): s.ad(lambda P, c, k=k: tono(rampa('6d3a35', .8), P, c, s.S + 106 + k), f'tripa{k}', 'pelvis', a, b, giro=(g, (0, 13.5, 2)), nivel=1)
        if 'antebrazo' in h: s.ad(hu(110), 'hueso_ante', 'farm_r', (-7.1, 14.4, 1.2), (-6.3, 17.1, 2.35), giro=((6, 0, 5), (-6.7, 15.7, 1.7)), nivel=1)
        if 'hombro' in h: s.ad(hu(111), 'hueso_hombro', 'uarm_l', (6.6, 22.6, -.3), (8.3, 23.8, .8), giro=((0, 12, 22), (7, 23, 0)), nivel=1)
        if 'canilla' in h: s.ad(hu(112), 'tibia', 'calf_l', (1.6, 2.3, 1.6), (2.4, 5.2, 2.4), giro=((-7, 0, 5), (2, 3.6, 2)), nivel=1)
        if 'espalda' in h:
            for k in range(3): s.ad(hu(113 + k), f'vertebra{k}', 'chest', (.1, 17 + 1.6 * k, -2.6), (1.2, 18 + 1.6 * k, -1.8), nivel=1)

    def cabeza(s):
        r = s.r; q = r['peinado']; g = s.g; cas = r.get('casco'); B = s.barba_ = s.pelo_ if r['barba'] else None
        def quijada(P, c):
            t = s.piel(P, c, 6) if B is None else tono(B, P, c, s.S + 50, 1.2); t = Z.pinta_sangre(t, P, (.12 + .72 * min(1, r['boca']) * g2) * (c in ('frente', 'izq', 'der')) * (P[..., 2] > -.5), s.S + 11, .7); return tono(CARNE, P, 'frente', s.S) * .6 if c == 'arriba' else t
        g2 = float(g.uniform(.6, 1)); ab = r['abre']; s.ad(quijada, 'mandibula', 'head', (-3.5, 22.9, -1), (3.5, 24.6, 3.7), giro=((3 + 9 * ab, 0, float(g.uniform(-6, 6))), (0, 25, -1)), nivel=2)
        if 'nariz' not in r['heridas']: n = r['nariz']; s.ad(lambda P, c: s.piel(P, c, 8), 'nariz', 'head', (-.45 - .4 * n, 26.7, 3.9), (.45 + .4 * n, 28.3 + .3 * n, 4.5 + .5 * n), giro=((-8, 0, float(g.uniform(-9, 9))), (0, 28, 4)), nivel=0)
        s.ad(lambda P, c: tono(MORADO if r['peinado'] != 'x' else MORADO, P, c, s.S + 44, .7) if not r['cejas'] else tono(s.pelo_, P, c, s.S + 44, .8), 'cejas', 'head', (-3.4, 28.75, 3.9), (3.4 if 'ojo' not in r['heridas'] else .8, 29.4, 4.35), giro=((0, 0, float(g.uniform(-4, 4))), (0, 29, 4)), nivel=0)
        for k, (x, h) in enumerate(((-1.95, .55), (-1.05, .8), (.15, .5), (1.1, .7))):
            if g.random() < .7: s.ad(s.liso(DIENTE, 45 + k, .5), f'diente{k}', 'head', (x, 26 - h, 3.4), (x + .8, 26.1, 4.2), nivel=0)
        if not (cas in ('militar', 'capucha', 'auricular') or q == 'largo'):
            for l, e in LADOS: s.ad(lambda P, c: s.piel(P, c, 9), 'oreja_' + l, 'head', (4 if e > 0 else -4.6, 27, -1), (4.6 if e > 0 else -4, 29.1, .4), nivel=0)
        tapa = cas in ('militar', 'obra', 'minero', 'gorra', 'capucha', 'cofia')
        if q not in ('calvo', 'rapado') and cas != 'capucha':
            lar = dict(largo=(24.4, 24.2), corona=(27.4, 25.2), cola=(27.6, 25.4)).get(q, (28.2, 25.4)); fr = dict(corto=30.2, largo=29.8, cola=30.4, revuelto=29.6, corona=40).get(q, 30.2)
            def casco(P, c):
                y = P[..., 1]; n = 1.6 * (bloque(P * [1, 0, 1], 1. if s.px == 16 else .5, s.S + 28) - .5); m = (c == 'arriba') & (q != 'corona') | (c != 'arriba') & (y > dict(frente=fr, atras=lar[1]).get(c, lar[0]) + n); m &= (ruido(P, 1.7, s.S + 29) < .78) & ((q != 'corona') | (y < 30.2)); m = Z.cierra(P, c, m, n, lar[0]) if q != 'corona' else m; return np.dstack([tono(s.pelo_, P, c, s.S + 30, 1.25), m & ((P[..., 1] < 29.8) | (not tapa))])
            s.encima.setdefault('cabeza', []).append(casco); s.ad(casco, 'pelo', 'head', (-4, 24 if q == 'largo' else 25, -4), (4, 32, 4), capa='pelo', infla=.45, sin=('abajo',), nivel=2)
            if q == 'largo': s.ad(s.liso(s.pelo_, 33, 1.2), 'melena', 'head', (-3.6, 19.6, -5.2), (3.6, 26, -3.9), sil=3, capa='pelo', giro=((-5, 0, 0), (0, 26, -4)), nivel=2)
            if q == 'cola': s.ad(s.liso(s.pelo_, 34, 1.2), 'cola', 'head', (-1.3, 21.6, -6.4), (1.3, 29, -4.3), sil=3, capa='pelo', giro=((8, 0, 6), (0, 29, -4)), nivel=2)
            if not tapa and q in ('corto', 'revuelto', 'cola'):
                for k in range(3 if q == 'revuelto' else 1): x, zz = g.uniform(-3, 1), g.uniform(-3.6, 1); s.ad(s.liso(s.pelo_, 35 + k, 1.2), f'mechon{k}', 'head', (x, 31.4, zz), (x + g.uniform(2, 3), 32.9, zz + g.uniform(2, 3)), capa='pelo', giro=((float(g.uniform(-16, 16)), float(g.uniform(-20, 20)), float(g.uniform(-9, 9))), (0, 32, 0)), nivel=1)
        if 'craneo' in r['heridas'] and not tapa: s.ad(s.liso(HUESO, 116), 'hueso_craneo', 'head', (.6, 31.3, 1.4), (3.2, 32.7, 3.8), giro=((9, 12, -12), (2, 32, 2)), nivel=1)
        if cas: s.sombrero(cas)
        if r.get('barbijo'): V = rampa(r['barbijo'], .7); s.ad(lambda P, c: Z.pinta_sangre(tono(V, P, c, s.S + 51), P, .85 * Z.bola(P, [.6, 25, 5], [2.6, 1.8, 2]), s.S + 52, .5), 'barbijo', 'head', (-3.4, 23.4, 3.2), (3.4, 25.6, 4.7), giro=((14, 0, 7), (0, 25, 4)), nivel=2)
        if r.get('vendaje'): V = rampa('a49b84', .8); f = lambda P, c: np.dstack([Z.pinta_sangre(tono(V, P, c, s.S + 53), P, .95 * Z.bola(P, [2.4, 30, 3.4], [2.4, 1.8, 2.4]), s.S + 54, .6), (np.abs(P[..., 1] - 30 - .16 * P[..., 0]) < 1.1).astype(float)]); s.encima.setdefault('cabeza', []).append(f); s.ad(f, 'vendaje', 'head', (-4, 27, -4), (4, 32, 4), capa='casco', infla=.55, sin=('arriba', 'abajo'), nivel=2)

    def sombrero(s, t):
        r = s.r; V = rampa(r.get('ccasco', '3a3a3a'), .95); W = rampa(r.get('ccasco2', '3f4232'), .9); f = s.liso(V, 60); k = dict(capa='casco', nivel=2); g = s.g; ang = (float(g.uniform(-5, 3)), float(g.uniform(-9, 9)), float(g.uniform(-7, 7))); G = lambda: (ang, (0, 30, 0))
        if t == 'gorra': s.ad(f, 'gorra', 'head', (-4, 29.6, -4), (4, 32, 4), sil=4, infla=.62, sin=('abajo',), giro=G(), **k); s.ad(s.liso(V, 61, .6), 'visera', 'head', (-4.2, 29.1, 4.3), (4.2, 29.8, 7.6), sil=3, giro=((ang[0] + 5, ang[1], ang[2]), (0, 30, 0)), **k)
        if t == 'cofia': s.ad(f, 'cofia', 'head', (-4.3, 30.4, -4.3), (4.3, 35, 4.3), sil=4, giro=((ang[0] - 7, ang[1], ang[2]), (0, 30, 0)), **k)
        if t == 'militar':
            def camo(P, c): q = tono(V, P, c, s.S + 60); m = ruido(P, 2.4, s.S + 61) > .55; q[m] = tono(W, P, c, s.S + 62)[m]; b = np.abs(P[..., 1] - 29.4) < .5; q[b & (c != 'arriba')] = hexa(r['banda']) * .9 if r.get('banda') else W[1]; return q
            s.ad(camo, 'casco', 'head', (-4, 28.6, -4), (4, 32, 4), sil=4, infla=.95, sin=('abajo',), giro=G(), **k); s.ad(camo, 'casco_b', 'head', (-4.7, 28.1, 4.4), (4.7, 29.1, 5.8), sil=3, giro=G(), **k)
            for l, e in LADOS: s.ad(camo, 'casco_' + l, 'head', (min(4.2 * e, 5.1 * e), 25.8, -3.6), (max(4.2 * e, 5.1 * e), 28.8, 1.4), sil=3, giro=G(), **k)
            s.ad(camo, 'casco_n', 'head', (-4.4, 26, -5.2), (4.4, 28.8, -4.2), giro=G(), **k)
        if t in ('obra', 'minero'):
            s.ad(f, 'casco', 'head', (-4, 29.8, -4), (4, 32, 4), sil=4, infla=.8, sin=('abajo',), giro=G(), **k); s.ad(s.liso(V, 61, .6), 'ala', 'head', (-5.2, 29, -5.2), (5.2, 29.8, 6.4), sil=4, giro=G(), **k); s.ad(s.liso(V, 62, .6), 'cresta', 'head', (-.9, 32.5, -3.9), (.9, 33.6, 4), giro=G(), **k)
            if t == 'minero': s.ad(lambda P, c: tono(rampa('c0b174', .6), P, c, s.S, .4) if c == 'frente' else tono(rampa('2a2a28'), P, c, s.S + 63), 'linterna', 'head', (-1.4, 30.2, 4.6), (1.4, 32.6, 6), giro=G(), sil=3, **k)
        if t == 'auricular':
            s.ad(f, 'vincha', 'head', (-4.9, 31.9, -.9), (4.9, 33.1, .9), sil=4, **k); s.ad(f, 'micro', 'head', (-5, 24.8, 1.2), (-4.4, 25.4, 5.4), giro=((-6, 0, 0), (-4.7, 27, 0)), capa='casco', nivel=1)
            for l, e in LADOS: s.ad(f, 'copa_' + l, 'head', (min(4 * e, 5.7 * e), 26.4, -1.7), (max(4 * e, 5.7 * e), 30, 1.7), sil=4, **k); s.ad(f, 'vincha_' + l, 'head', (min(4.2 * e, 5.1 * e), 30, -.8), (max(4.2 * e, 5.1 * e), 33, .8), capa='casco', nivel=1)
        if t == 'capucha':
            def f2(P, c): y, x = P[..., 1], np.abs(P[..., 0]); q = s.mugre(tono(s.sup, P, c, s.S + 64, 1.1), P, c, 9); return np.dstack([q, (c != 'frente') | (y > 30.4) | (x > 3.2)])
            s.encima.setdefault('cabeza', []).append(f2); s.ad(f2, 'capucha2', 'head', (-4, 24, -4), (4, 32, 4), capa='sup', infla=.8, sin=('abajo',), nivel=2)

    def lejos(s):
        """El cuerpo con toda la ropa pintada encima y las piezas que hacen la silueta."""
        def todo(P, c, n):
            r = s.cuerpo(P, c, n)
            for f in s.encima.get(GRUPO[n], []): q = f(P, c); a = q[..., 3:] if q.shape[2] == 4 else 1; r = r * (1 - a) + q[..., :3] * a
            return r
        return [(c, lambda P, q, n=c.parte: todo(P, q, n)) for c in map(s.talla, C.cajas())] + s.silueta


# ---------------------------------------------------------------- recetas
CPELO = ['2a211b', '3b2d20', '57422c', '7a6446', '6e6a63', '8f8b82', '4a2e20', '1f1a18']; PIELES = ['7a7a63', '86826c', '6f7360', '5f5748', '4c4236', '7d7258']; PANT = ['3f4954', '4c4a45', '574c3f', '36393d', '5a5f63', '45503f']; CUEROS = ['4a3524', '2b2521', '3a2c22', '1f1f21']
# una lista da una opcion por persona (1.a, 2.a...); un valor suelto vale para las seis
OFICIOS = dict(
    vecino=dict(sup=['campera', 'camisa', 'buzo', 'remera', 'camisa', 'campera'], tsup=['liso', 'cuadros', 'liso', 'rayas', 'finas', 'cuadros'], csup=['5a5138', '7a3f36', '4d5a4a', 'a6a08f', '3f5568', '5b4b45'], csup2=['38332a', '2f2b2a', '8a8678', '6b4a40', 'a39a80', '2f2b2a'], cinf=PANT, peinado=['corto', 'corona', 'corto', 'rapado', 'revuelto', 'corto'], casco=[None, None, 'capucha', None, None, None]),
    vecina=dict(sup=['remera', 'camisa', 'campera', 'buzo', 'remera', 'camisa'], tsup=['liso', 'puntos', 'liso', 'liso', 'rayas', 'cuadros'], csup=['8a5c55', '7d8a8f', '7a5a3c', '5f5a6b', '6f7d62', 'a39a80'], csup2=['b0a68e', 'b5ae9c', '5a4a4a', '8a8678', '9aa3a3', '32302d'], inf=['pantalon', 'pollera', 'pantalon', 'pantalon', 'pollera', 'pantalon'], cinf=['46515c', '5a4c44', '38404a', '5f6468', '4a3f4a', '4b5348'], peinado=['largo', 'cola', 'largo', 'cola', 'largo', 'revuelto'], barba=False),
    pijama=dict(sup=['campera', 'camisa', 'camisa', 'campera', 'camisa', 'remera'], tsup=['liso', 'rayas', 'finas', 'liso', 'cuadros', 'liso'], csup=['545d49', '7f8c93', '9a9484', '5b4b45', '8a6f66', 'a9a696'], csup2=['8c8b80', '52606c', '6a7076', '8c8b80', '4f403c', '8c8b80'], ccam='8c8b80', tinf=['rayas', 'rayas', 'finas', 'rayas', 'cuadros', 'cuadros'], cinf=['8c8b80', '7f8c93', '9a9484', '7f8c93', '8a6f66', '6f7684'], cinf2=['52606c', '52606c', '6a7076', '4f5c66', '4f403c', 'a39f92'], zapato='zapatilla', descalzo=['l', 'r', 'l', 'r', 'l', 'r'], peinado=['revuelto', 'largo', 'corona', 'corto', 'cola', 'calvo']),
    oficina=dict(sup=['saco', 'metida', 'saco', 'metida', 'saco', 'metida'], csup=['3a3f47', '9aa3a8', '4a443e', 'a5a08e', '2f3135', 'a8a294'], ccam='a29c8a', corbata=['6a2f2a', '34465a', None, '5a5434', '4a2f3a', None], inf=['pantalon', 'pantalon', 'pollera', 'pantalon', 'pantalon', 'pollera'], cinf=['34383f', '45484c', '3d3a38', '3b3f46', '2c2e32', '423d38'], zapato='zapato', czap=['1f1d1c', '2e221b'], insignia=[None, 'b0aa98'], peinado=['corto', 'corona', 'largo', 'corto', 'rapado', 'cola']),
    mecanico=dict(sup='overol', csup=['3d4c5c', '4a5348', '5a4b3c', '3d4c5c', '53565a', '4a5348'], ccam=['8a8678', '6b6a62', 'a39a80'], cinf='=csup', casco=['gorra', None, 'gorra', None, None, 'gorra'], ccasco=['32414f', '6b3129'], herramientas=True, zapato='bota', sucio=.8, guantes=[None, '6b5a3a', None], corta=[True, False]),
    gasolinera=dict(sup=['remera', 'camisa', 'remera'], csup=['8c3a2c', '9a6a2a'], insignia='d0c49a', cinf=['33373c', '4a4a47'], casco=['gorra', 'gorra', None], ccasco=['7a3226', '86602a'], zapato='zapatilla', peinado=['corto', 'cola', 'revuelto', 'corto', 'largo', 'rapado']),
    medico=dict(sup='bata', csup=['a9aaa0', 'a3a59c'], ccam=['5f7f80', '6d8494', '7c8f86'], cinf=['4a5054', '5f7f80', '4d4842'], corbata=[None, '3d5660', None], estetoscopio=[True, False, True, True], barbijo=[None, '7f979b', '7f979b', None], insignia='7a2f28', zapato='zapato', czap=['2b2725', '4a4642'], peinado=['corona', 'cola', 'corto', 'largo', 'calvo', 'corto'], roto=False),
    enfermeria=dict(sup='remera', csup=['5b7f7c', '587089', '7a6684', '5b7f7c', '7f8f86', '587089'], insignia='b8b6a8', cinf='=csup', zapato='zapatilla', czap=['8f8f88', 'a3a097'], barbijo=['8fa3a3', None, '8fa3a3'], casco=[None, 'cofia_q', None], ccasco='5b7f7c', guantes=['7f97a3', None], peinado=['cola', 'corto', 'largo', 'cola', 'rapado', 'cola'], barba=False),
    paciente=dict(sup='bata_paciente', tsup=['puntos', 'finas', 'puntos'], csup=['98a7a6', '8fa0a8', 'a2a594'], csup2=['5d7480', '6a7f86', '6f7a68'], pulsera='d0cdbf', inf='piernas', descalzo=['l', 'r', 'l', 'r', 'l', 'r'], zapato='zapatilla', czap='8a897e', vendaje=[True, False, False, True, False, True], peinado=['rapado', 'largo', 'calvo', 'corto', 'corona', 'largo']),
    camillero=dict(sup=['metida', 'campera'], csup=['34404e', '7a3f2c'], ccam='8a8f90', cinf=['2f363f', '3a3d40'], cruz=True, camilla=[None, 'a49e8a', None], chaleco=['reflectante', None, None], cchal='8f8a2e', guantes='7f97a3', barbijo=[None, None, '8fa3a3'], zapato='bota', czap='1f1e1e', herramientas=[False, True]),
    policia=dict(sup='metida', csup=['39455a', '5e5b49', '39455a'], csup2='2a303b', insignia='c0a95a', cinf=['2a303b', '454234', '2a303b'], cinto='17171a', chaleco=['tactico', None, 'tactico', None, None, 'tactico'], cchal='23262b', casco=['gorra', None, None, 'gorra', None, None], ccasco='252c39', pistolera=True, zapato='bota', czap='1b1b1d', corbata=[None, '1f2430', None], peinado=['corto', 'cola', 'rapado', 'corto', 'corona', 'corto']),
    soldado=dict(escudo=[True, True, None, None, None, None], antigas=[None, None, True, True, None, None], visera=[None, None, None, None, True, True], sup='metida', tsup='camo', csup=['5f6049', '6a614c', '5f6049', '6a614c', '34373a', '3b3a36'], csup2=['3d4230', '4a4130', '3d4230', '4a4130', '25282b', '2a2926'], tinf='camo', cinf='=csup', cinf2='=csup2', cinto='3a3527', chaleco='tactico', cchal=['2f3026', '75664a', '2f3026', '75664a', '1a1b1d', '1f1f20'], casco=['militar', 'militar', 'capucha', 'capucha', 'militar', 'militar'], ccasco=['565842', '615844', '565842', '615844', '1f2123', '232427'], ccasco2=['3f4232', '3f4232', '3f4232', '3f4232', '17181a', '17181a'], banda=['a7a58e', 'a7a58e', '7a2c24', '7a2c24', '1c1c1e', '1c1c1e'], mochila=[None, '4a4836', None, '4a4836', None, None], zapato='bota', czap=['3a3024', '2a2622'], sucio=.65, peinado='rapado', guantes=['2b2a24', None]),
    obrero=dict(sup=['camisa', 'remera', 'buzo'], tsup=['cuadros', 'liso', 'liso'], csup=['6d5444', '77766c', '5a6166'], csup2=['33363a', '8a8678', '8a8678'], chaleco='reflectante', cchal=['a65a22', '9a9330', 'a65a22'], casco=['obra', 'obra', None, 'obra'], ccasco=['b09a3a', '9c9c94', 'a65a22'], cinf=['4a4f55', '5a4e3e'], herramientas=[True, True, False], guantes=['6b5a3a', None], zapato='bota', czap=['5a452f', '4a3a2c'], sucio=.75),
    minero=dict(sup='overol', csup=['56503f', '464b50', '5c4632'], ccam=['4f463c', '5e5a50'], cinf='=csup', casco='minero', ccasco=['8a7c3a', '6f7274', '7a3a2a'], mochila=[None, None, '4b4334'], guantes='4a3f30', zapato='bota', czap='241f1b', sucio=1., barba=[True, False], herramientas=[True, False]),
    cocina=dict(sup=['remera', 'camisa', 'metida'], csup=['aba798', 'a39f90', 'a9a69c'], tinf='cuadros', cinf='8f8d84', cinf2='3a3b3d', chaleco='delantal', cchal=['a8a290', '4a4642', '8c4a42'], casco=['cofia', None, 'cofia', 'gorra'], ccasco=['aba798', '3a3b3d'], zapato='zapato', czap=['1f1d1c', '3a3835'], peinado=['corto', 'cola', 'rapado', 'corto', 'cola', 'corona']),
    sujeto=dict(sup='buzo', csup=['8f8f86', 'a38a5a', '8f8f86'], numero=True, pulsera='c0b14a', cinf='=csup', zapato='zapatilla', czap='77776f', descalzo=['l', 'r', None, 'l', 'r', 'l'], peinado=['rapado', 'calvo', 'rapado'], vendaje=[False, True, False, False], barba=False))
NOMBRES = list(OFICIOS)
# unidades de la historia : las tres primeras son los soldados de arriba, por su banda
UNIDAD = {'a7a58e': 'soldado_1st_cordon', '7a2c24': 'soldado_2nd_cordon', '1c1c1e': 'soldado_site_security'}
_s = {c: v for c, v in OFICIOS['soldado'].items() if c not in ('chaleco', 'cchal', 'casco', 'ccasco', 'banda', 'mochila', 'escudo', 'antigas', 'visera')}; _s.update(csup=['5f6049', '6a614c'], csup2=['3d4230', '4a4130'], ccasco2='3f4232')
OFICIOS.update(soldado_engineers=dict(_s, casco='obra', ccasco=['94803a', '87753a'], chaleco=['tactico', None], cchal='2f3026', herramientas=True, sucio=1.), soldado_medical=dict(_s, camilla=['a49e8a', None], cruz=True, casco=['militar', None], ccasco='565842', barbijo=[None, '8fa3a3'], mochila=[None, '6b6350']),
    soldado_air_supply=dict(_s, chaleco='reflectante', cchal=['a65a22', '9a9330'], casco='auricular', ccasco='8a7c3a'), soldado_signals=dict(_s, casco='auricular', ccasco='1d1e20', mochila='2f3026'), soldado_headquarters=dict(_s, casco=['gorra', None], ccasco='565842', insignia='b9a45a', corbata='3a3527', tsup='liso', tinf='liso', sucio=.1))
import oficios as _O; OFICIOS.update(_O.NUEVOS)
DE_CARA = ['mejilla', 'mandibula', 'ojo', 'craneo', 'nariz', None]; DE_CUERPO = ['costillas', 'vientre', 'antebrazo', 'hombro', 'muslo', 'rodilla', 'canilla', 'espalda', 'costado', 'pecho', 'nuca', 'cuello']


def receta(o, k, d=None, i=None):
    d = d or OFICIOS[o]; i = i if i is not None else NOMBRES.index(o) * 6 + k if o in NOMBRES else 1000 + list(_O.NUEVOS).index(o) * 6 + k if o in _O.NUEVOS else 96 + (list(OFICIOS).index(o) - 16) * 2 + k; g = np.random.default_rng(7000 + i); f = {c: v[k % len(v)] if isinstance(v, list) else v for c, v in d.items()}
    for c, v in f.items(): f[c] = f[v[1:]] if isinstance(v, str) and v.startswith('=') else v
    if f.get('casco') == 'cofia_q': f['casco'] = None
    r = dict(cinf='4c4a45', tsup='liso', csup2='38332a', ccam='a59c84', inf='pantalon', tinf='liso', cinf2='33363a', zapato=str(g.choice(['bota', 'zapatilla', 'zapato'])), czap=CUEROS[i % 4], sucio=float(g.uniform(.2, .8)), descalzo=[None, None, None, 'r'][int(g.integers(4))], peinado=['corto', 'revuelto', 'rapado', 'corona', 'corto', 'calvo'][(k + i // 6) % 6], barba=bool(g.random() < .4))
    r.update(f); r.update(id=f'{o}_{k + 1}', oficio=UNIDAD[f['banda']] if o == 'soldado' else o, semilla=300 + i, piel=PIELES[(k * 2 + i // 6) % 6], cpelo=str(g.choice(CPELO[4:6])) if r['peinado'] == 'corona' else CPELO[(k * 3 + i // 6) % 8], etapa=[0, 1, 1, 2, 0, 2][(k * 5 + i // 6) % 6])
    mu = r['mujer'] = f.get('mujer', r['peinado'] in ('largo', 'cola')); r['barba'] = r['barba'] and not mu; r['cuerpo'] = f.get('cuerpo', ['normal', 'robusto', 'flaco', 'normal', 'flaco', 'robusto'][(k + i // 6 * 5) % 6])
    cu = [h for h in DE_CUERPO if not (r.get('chaleco') == 'tactico' and h in ('costillas', 'vientre', 'espalda', 'pecho', 'costado')) and not (r.get('mochila') and h == 'espalda') and not (r['sup'] == 'bata' and h == 'espalda')]
    ca = DE_CARA[(k + i // 6) % 6]; ca = None if ca == 'craneo' and r.get('casco') else ca; n = 1 + (k + i // 6) % 3; r['heridas'] = ([ca] if ca else []) + [str(x) for x in g.choice(cu, n, replace=False)]
    r.update(boca=[0, 1., .6, 1.3][int(g.integers(4))], manos=int(g.integers(0, 3)), abre=float(g.uniform(0, 1)), nariz=float(g.uniform(0, 1)), cejas=bool(g.random() < .6), arrancada=[None, 'l', 'r', None][int(g.integers(4))] if r['sup'] != 'metida' else None, rota=[None, 'r', 'l'][int(g.integers(3))] if r['zapato'] != 'bota' else None, tinta=2 if o in ('vecino', 'vecina', 'pijama', 'oficina') else 1); r.update({c[1:]: v for c, v in f.items() if c[0] == '_'}); return r   # '_piel': manda sobre lo sorteado


TODAS = [(o, k) for o in OFICIOS for k in range(6 if o in NOMBRES else 4 if o in _O.NUEVOS else 2)]


def malla(R, px):
    for t in range(48, 513, 16):
        try: return Z.malla(R, px, lado=t)
        except ValueError: pass
    raise ValueError('textura')


def hace(q, px=16):   # 16: el pixel del jugador
    r = receta(*q); p = Persona(r, px); return dict(nombre=r['id'], oficio=r['oficio'], tinta=r['tinta'], cerca=malla(p.R, px), lejos=malla(p.lejos(), 16))
