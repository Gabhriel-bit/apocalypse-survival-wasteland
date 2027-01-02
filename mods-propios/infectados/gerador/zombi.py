"""El mismo vecino infectado en tres versiones. python zombi.py CARPETA: arma X, Y, Z y V para el mod.
X: las seis cajas del juego, 16 pixeles. Y: codos, rodillas y ropa en relieve, 16 pixeles. Z: la Y con mas piezas, 32 pixeles.
V: la Y con la cara de Z (nariz, cejas y dientes en relieve), 32 pixeles en todo el cuerpo.
Quien es: vecino que salio de noche con campera sobre la remera. Le mordieron el antebrazo, perdio un zapato y se le abrio el costado."""
import numpy as np
import cuerpo as C
from pincel import *
K = C.caja; S = 11

# cara de frente a 16: 8 x 8. P piel, p piel en sombra, m morado, O cuenca, E ojo, e pupila, H pelo, c carne viva, C carne honda, D diente, s sangre, S sangre fresca, k boca
CARA16 = ['HHHHHHHH', 'HpHHHHpH', 'qpqppqpq', 'OOOqqOOO', 'OEOmmOEO', 'qppqqpcC', 'qqkkkkcC', 'pkDkkDSs']
CARA32 = ['HHHHHHHHHHHHHHHH', 'HHHHHHHHHHHHHHHH', 'HHhHHHpHHHHHhHHH', 'HhPHpPPHHhPHHPpH', 'pPPPPPPPPPPPPPPp', 'pPpPPPPPpPPPPPpp', 'pmOOOOmPPmOOOOmp', 'mOOOOOOppOOOOOOm',
          'pOOEEeOmmOeEEOOp', 'pmOOOOmPPmOOOOmP', 'PpmmmpPPPPpmmcCc', 'PPPPmPpkkpPPcCCc', 'pPPpkDDDDkPScDDc', 'pPPskkkkkkScCDCc', 'PpPSkkkkkkSScDcp', 'pPpsDkDDkDsSSccp']
MAPA = dict(P=(PIEL, 3), p=(PIEL, 2), q=(PIEL, 1), m=(MORADO, 2), O=(MORADO, 0), H=(PELO, 2), h=(PELO, 3), c=(CARNE, 2), C=(CARNE, 0), D=(DIENTE, 2), s=(SECA, 2), S=(FRESCA, 2), k=(CARNE, 0))


def cara(mapa, P):
    h, w = P.shape[:2]; n = len(mapa); r = np.zeros((h, w, 3)); j = (bloque(P, .5, 5) - .5)
    for y in range(h):
        for x in range(w):
            q = mapa[min(n - 1, int((32 - P[y, x, 1]) / 8 * n))][min(n - 1, int((P[y, x, 0] + 4) / 8 * n))]
            r[y, x] = hexa('bfb27e') if q == 'E' else hexa('2e2417') if q == 'e' else MAPA[q][0][int(np.clip(round(MAPA[q][1] + j[y, x] * 1.3 * (q in 'PpqmHh')), 0, 4))] * (.55 if q in 'kC' else 1)
    return r


def piel(P, c, s=0):
    r = tono(PIEL, P, c, S + s); m = ruido(P, 2.6, S + 40) > .64; r[m] = tono(MORADO, P, c, S + s, .8)[m]; return r
def pinta_sangre(r, P, donde, s=0, fresca=.5):
    """donde: 0..1, cuanto hay. Borde a pixeles, no difuminado; gotas sueltas alrededor."""
    d = donde + (bloque(P, 1., S + 60 + s) - .5) * .55 + (ruido(P, 2., S + 61 + s) - .5) * .5; m = d > .5; f = d > .5 + .45 * (1 - fresca); r[m] = tono(SECA, P, 'frente', S + 62, .8)[m]; r[m & f] = tono(FRESCA, P, 'frente', S + 63, .8)[m & f]; return r
def bola(P, c, ra): return np.clip(1.25 - np.linalg.norm((P - c) / ra, axis=-1), 0, 1.2)


def ropa_pecho(P, c, campera):
    """Remera clara manchada; campera=True la pinta puesta encima, para la version de seis cajas y para lejos."""
    r = tono(REMERA, P, c, S + 2); x, y, z = P[..., 0], P[..., 1], P[..., 2]
    if c == 'frente': r[(y > 23) & (np.abs(x) < 1.6)] = PIEL[2]
    r = pinta_sangre(r, P, bola(P, [.4, 21.5, 2], [2.6, 3.8, 3]) * (c == 'frente') + .55 * bola(P, [2.4, 17.5, 2], [3, 3, 3]), 1)
    if c in ('frente', 'izq'):                                                     # costado abierto: carne y costillas
        d = np.hypot((x - 2.6) / 1.9, (y - 18.6) / 2.3) + (c == 'izq') * np.abs(z - 2) * .55; m = d < 1; r[m] = CARNE[0] * .7; co = m & (np.mod(np.floor(y * 2) / 2, 1.5) < .75) & (d < .86); r[co] = tono(HUESO, P, c, S, .6)[co]; b = (d >= 1) & (d < 1.28); r[b] = tono(FRESCA, P, c, S + 9, .8)[b]
    if campera:
        ab = 1.15 + .5 * (bloque(P, 1., S + 3) - .5) + .10 * np.abs(y - 18); q = (c != 'frente') | (np.abs(x + .2) > ab); q &= ~((c == 'frente') & (np.hypot((x - 2.4) / 1.5, (y - 18.6) / 2) < 1)); r[q] = lona(P, c)[q]
        if c == 'frente': b = q & (np.abs(x + .2) < ab + 1); r[b] = LONA[1]
    return r


def lona(P, c, s=0):
    r = tono(LONA, P, c, S + 4 + s, 1.1); y = P[..., 1]; m = ruido(P, 2.2, S + 15 + s) > .70; r[m] = tono(BARRO, P, c, S + 16)[m]; r[ruido(P, 1.6, S + 17 + s) > .80] = LONA[4] * .96; return r
def jean(P, c, s=0):
    r = tono(JEAN, P, c, S + 6 + s, 1.); y = P[..., 1]; m = y < 3.4 * bloque(P * [1, 0, 1], 1., S + 18 + s) + 1.2 + s * 0; r[m] = tono(BARRO, P, c, S + 19)[m]; g = (ruido(P, 2., S + 20 + s) > .66) & (y > 5) & (y < 11); r[g] = tono(rampa('5f6c74', .8), P, c, S)[g]; return r
def pierna(P, c, l, rota=True):
    r = jean(P, c, 0 if l == 'l' else 30); x, y, z = P[..., 0], P[..., 1], P[..., 2]
    if l == 'r':
        if c in ('frente', 'der'): d = np.hypot((x + 2.2) / 1.7, (y - 6.3) / 1.9) + (c == 'der') * np.abs(z - 2) * .6; m = d < 1; r[m] = piel(P, c, 3)[m]; r = pinta_sangre(r, P, np.clip(1.05 - d * .75, 0, 1) * .9 + .42 * (y < 6) * (np.abs(x + 2.2) < 1.2), 5, .35)
        m = y < 2.6 + 1.6 * (bloque(P * [1, 0, 1], 1., S + 21) - .5); r[m] = piel(P, c, 4)[m]; r[m & (y < 1)] = tono(BARRO, P, c, S + 22)[m & (y < 1)]
    else: r = pinta_sangre(r, P, .62 * bola(P, [1.5, 11, 2], [2.4, 3.4, 2.5]), 6, .2)
    return r
def bota(P, c):
    r = tono(CUERO, P, c, S + 7, 1.); y = P[..., 1]; r[y < .55] = SUELA[1]
    if c == 'frente': r[(y > 1.6) & (np.abs(P[..., 0] - 2) < 1) & (np.mod(np.floor(y * 2), 2) == 0)] = rampa('8d8468')[2]
    return r
def mordida(r, P, c, capa=True):
    """Antebrazo derecho mordido, con el hueso a la vista."""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; d = np.sqrt(((y - 15.6) / 1.9) ** 2 + ((z - 1.3) / 1.7) ** 2 + ((x + 7) / 2.2) ** 2) + .35 * (bloque(P, 1., S + 23) - .5); r = pinta_sangre(r, P, np.clip(1.35 - .55 * d, 0, .8) + .30 * (y < 15), 7, .6); m = d < 1; r[m] = tono(CARNE, P, c, S + 24, .9)[m]; r[d < .55] = CARNE[0] * .7; return r
def brazo(P, c, l, manga=99.):
    """manga: hasta que altura llega la tela (la del brazo derecho esta arrancada)."""
    y = P[..., 1]; r = piel(P, c, 1)
    if l == 'r': r = mordida(r, P, c)
    r[y < 12.8] *= .82; r = pinta_sangre(r, P, (.72 if l == 'r' else .5) * (y < 14) * np.clip((14.4 - y) / 2, 0, 1), 8, .35); m = y > manga + (1.6 * (bloque(P * [1, 0, 1], 1., S + 25) - .5) if l == 'r' else 0); r[m] = lona(P, c, 2)[m]; return r


def craneo(P, c, mapa, pelo=True):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    if c == 'frente': return cara(mapa, P)
    r = piel(P, c, 2); q = 1.1 * (bloque(P * [1, 0, 1], 1., S + 26) - .5)
    if pelo: m = (c == 'arriba') | (y > (28.2 if c != 'atras' else 25.6) + q + np.where(z > 1.5, 2.2, 0) * (c != 'atras')); m &= ~((ruido(P, 1.8, S + 27) > .72) & (y > 30)); r[m] = tono(PELO, P, c, S + 8, 1.2)[m]
    if c == 'izq': d = np.hypot((z - 2.6) / 2., (y - 26) / 1.6); r[d < 1] = CARNE[1]; r[(d < .8) & (np.abs(y - 25.7) < .6) & (np.mod(np.floor(z * 1.01), 2) == 0)] = DIENTE[2]; r = pinta_sangre(r, P, .75 * (d >= 1) * np.clip(1.7 - d, 0, 1), 9)
    if c in ('izq', 'der'): e = (np.abs(z + .3) < .8) & (np.abs(y - 28) < 1); r[e] = PIEL[1]
    if c == 'abajo': r[:] = tono(PIEL, P, c, S); r = pinta_sangre(r, P, .7 * (z > 0), 10)
    return r


def plano(P, c, parte, mapa=CARA16):
    """El vecino vestido, todo pintado sobre las cajas del cuerpo. Sirve para X y para los niveles lejanos de Y y Z."""
    l = parte[-1]
    if parte == 'cabeza': return craneo(P, c, mapa)
    if parte in ('pecho', 'torso', 'vientre'):
        r = ropa_pecho(P, c, True); y = P[..., 1]; m = y < 12.9; r[m] = CUERO[1]; r[m & (np.abs(P[..., 0]) < .8) & (c == 'frente')] = METAL[3]; return r
    if 'brazo' in parte: return brazo(P, c, l, 13.4 if l == 'l' else 18.6)
    r = pierna(P, c, l); y = P[..., 1]
    if l == 'l': m = y < 3.4; r[m] = bota(P, c)[m]
    return r


def cierra(P, c, m, q, largo):
    """Patillas y nuca: en las esquinas el pelo del frente y el de atras baja tanto como el del costado. Si no, entre la capa y la cabeza se ve el cielo."""
    x, y, z = np.abs(P[..., 0]), P[..., 1], P[..., 2]; e = (x > 3.1) if c in ('frente', 'atras') else (np.abs(z) > 3.1) if c in ('izq', 'der') else np.zeros(m.shape, bool); return np.where(e, y > largo + q * 0, m)


def alfa(r, m): return np.dstack([r, m.astype(float)])
def partes(ver):
    """[(caja, funcion(P, cara) -> RGB o RGBA)]"""
    z = ver in 'ZV'; mapa = CARA32 if z else CARA16; b = C.cajas(ver != 'X', ver != 'X', ver != 'X', ver != 'X'); R = []; ad = lambda f, *a, **k: R.append((K(*a, **k), f)); fijo = lambda ram, s=0, k=.9: lambda P, c: tono(ram, P, c, S + s, k)
    if ver == 'X':
        for c in b: R.append((c, lambda P, q, n=c.parte: plano(P, q, n)))
        def casquete(P, c): y = P[..., 1]; q = 1.4 * (bloque(P * [1, 0, 1], 1., S + 28) - .5); m = (c == 'arriba') | (y > dict(frente=30.4, atras=25.8).get(c, 28.4) + q); m &= ruido(P, 1.7, S + 29) < .74; m = cierra(P, c, m, q, 28.2); return alfa(tono(PELO, P, c, S + 30, 1.2), m)
        ad(casquete, 'pelo', 'head', (-4, 24, -4), (4, 32, 4), capa='pelo', infla=.5, sin=('abajo',), nivel=2); return R
    for c in b:
        n, l = c.parte, c.parte[-1]
        if n == 'cabeza': c = c._replace(a=(-4, 25, -4)); f = lambda P, q: craneo(P, q, mapa) if q != 'abajo' else tono(CARNE, P, q, S) * .8
        elif n in ('pecho', 'vientre'): f = lambda P, q: ropa_pecho(P, q, False)
        elif n == 'antebrazo_r': f = lambda P, q: brazo(P, q, 'r')
        elif 'brazo' in n: f = lambda P, q, l=l: brazo(P, q, l)
        elif n == 'pie_l': f = lambda P, q: bota(P, q)
        elif n == 'pie_r': f = lambda P, q: np.where((ruido(P, 1.5, S + 31) > .52)[..., None], tono(BARRO, P, q, S), piel(P, q, 5))
        else: f = lambda P, q, l=l: pierna(P, q, l)
        R.append((c, f))
    # mandibula caida y torcida
    def quijada(P, c): r = piel(P, c, 6); r = pinta_sangre(r, P, .85 * (c in ('frente', 'izq', 'der')) * (P[..., 2] > -.5), 11, .7); return tono(CARNE, P, 'frente', S) * .6 if c == 'arriba' else r
    ad(quijada, 'mandibula', 'head', (-3.5, 22.9, -1), (3.5, 24.6, 3.7), giro=((9, 0, -4), (0, 25, -1)), nivel=2)
    # pelo: casquete con huecos y mechones
    def casco(P, c): y = P[..., 1]; q = 1.6 * (bloque(P * [1, 0, 1], 1. if not z else .5, S + 28) - .5); m = (c == 'arriba') | (y > dict(frente=30.2, atras=25.4).get(c, 28.2) + q); m &= ruido(P, 1.7, S + 29) < .76; m = cierra(P, c, m, q, 28.2); return alfa(tono(PELO, P, c, S + 30, 1.25), m)
    ad(casco, 'pelo', 'head', (-4, 25, -4), (4, 32, 4), capa='pelo', infla=.45, sin=('abajo',), nivel=2)
    for k, (a, e, g) in enumerate((((-3.4, 31.6, 1.2), (-.6, 32.9, 4.2), (14, 8, 6)), ((.4, 31.7, .2), (3.6, 32.7, 3.2), (-10, -14, -5)), ((-3, 31.5, -4.2), (1, 32.6, -1.4), (8, 20, 4)))): ad(fijo(PELO, 32 + k, 1.2), f'mechon{k}', 'head', a, e, capa='pelo', giro=(g, (0, 32, 0)), nivel=1)
    # campera abierta: espalda y costados, dos delanteras con cuerpo, cuello y faldones
    def tela(P, c):
        r = lona(P, c); y = P[..., 1]; return alfa(r, y > 10.6 + 1.5 * bloque(P * [1, 0, 1], 1., S + 33))
    ad(tela, 'campera', 'chest', (-4, 16, -2), (4, 24, 2), capa='sup', infla=.55, sin=('frente', 'abajo'), nivel=2); ad(tela, 'campera_b', 'pelvis', (-4, 10.4, -2), (4, 16, 2), capa='sup', infla=.55, sin=('frente', 'arriba', 'abajo'), nivel=2)
    def delantera(P, c):
        r = lona(P, c, 1); x, y = np.abs(P[..., 0]), P[..., 1]
        if c == 'frente': r[x < 2.2] = LONA[1]; r[(np.abs(y - 20.2) < .5) & (x > 2.4)] = LONA[1]; r[(np.abs(y - 21) < .5) & (x > 2.4)] = LONA[4]; r = pinta_sangre(r, P, .8 * bola(P, [.8, 20, 2.6], [2.6, 4.5, 2]) + .7 * bola(P, [2.6, 16.5, 2.6], [2.5, 2.5, 2]), 12, .3)
        return alfa(r, y > 10.6 + 2.2 * bloque(P * [1, 0, 1], 1., S + 34)) if c != 'arriba' else r
    for l, x0, x1, y0 in (('l', 1.7, 4.5, 19.6), ('r', -4.5, -1.35, 16)):           # la izquierda esta arrancada: deja ver las costillas
        if y0 == 16: ad(delantera, 'delantera_' + l, 'chest', (x0, 16, 1.7), (x1, 24.3, 2.75), capa='sup', sin=('abajo', 'atras'), nivel=2); ad(delantera, 'faldon_' + l, 'pelvis', (x0, 10.6, 1.7), (x1, 16, 2.75), capa='sup', sin=('arriba', 'atras'), nivel=2)
        else: ad(lambda P, c: alfa(delantera(P, c)[..., :3], P[..., 1] > 20 + 1.8 * bloque(P * [1, 0, 1], 1., S + 35)), 'delantera_' + l, 'chest', (x0, y0, 1.7), (x1, 24.3, 2.75), capa='sup', sin=('atras',), nivel=2); ad(delantera, 'faldon_' + l, 'pelvis', (x0 + .7, 10.6, 1.7), (x1, 15.6, 2.75), capa='sup', sin=('atras',), nivel=2)
    ad(fijo(LONA, 36), 'cuello', 'chest', (-3.6, 23.6, -3), (3.6, 25.4, -2), capa='sup', giro=((-12, 0, 0), (0, 24, -2)), nivel=1)
    for l, s in (('l', 1), ('r', -1)): ad(fijo(LONA, 37), 'solapa_' + l, 'chest', (min(s * 1.4, s * 3.6), 22.3, 2.5), (max(s * 1.4, s * 3.6), 24.9, 3.15), capa='sup', giro=((6, 0, s * 16), (s * 2.5, 23.5, 2.6)), nivel=1)
    # mangas: la izquierda entera con punio, la derecha arrancada
    ad(lambda P, c: lona(P, c, 2), 'manga_l', 'uarm_l', (4, 18, -2), (8, 24, 2), capa='sup', infla=.45, sin=('abajo',), nivel=2); ad(lambda P, c: lona(P, c, 2), 'manga_l2', 'farm_l', (4, 13.9, -2), (8, 18, 2), capa='sup', infla=.45, sin=('arriba',), nivel=2); ad(fijo(LONA, 38), 'punio_l', 'farm_l', (4, 13.4, -2), (8, 14.4, 2), capa='sup', infla=.7, nivel=0)
    ad(lambda P, c: alfa(lona(P, c, 2), P[..., 1] > 18.7 + 2.4 * bloque(P * [1, 0, 1], 1., S + 39)), 'manga_r', 'uarm_r', (-8, 18.5, -2), (-4, 24, 2), capa='sup', infla=.45, sin=('abajo',), nivel=2)
    # hueso del antebrazo, cinturon, bota, pie descalzo, botamanga
    ad(fijo(HUESO, 40, .7), 'hueso_ante', 'farm_r', (-7.1, 14.4, 1.2), (-6.3, 17.1, 2.35), giro=((6, 0, 5), (-6.7, 15.7, 1.7)), nivel=1)
    def cinto(P, c): r = tono(CUERO, P, c, S + 41); r[(c == 'frente') & (np.abs(P[..., 0]) < .9)] = METAL[3]; return r
    ad(cinto, 'cinturon', 'pelvis', (-4, 11.8, -2), (4, 12.9, 2), capa='inf', infla=.28, sin=('arriba', 'abajo'), nivel=1)
    ad(lambda P, c: bota(P, c), 'puntera_l', 'foot_l', (.1, 0, 1.6), (3.9, 1.8, 3.6), capa='zapato', sin=('atras',), nivel=2); ad(lambda P, c: bota(P, c), 'cania_l', 'calf_l', (0, 2, -2), (4, 4.6, 2), capa='zapato', infla=.35, nivel=2); ad(lambda P, c: np.where((P[..., 1] < .55)[..., None], SUELA[1], tono(CUERO, P, c, S + 42)), 'talon_l', 'foot_l', (0, 0, -2), (4, 2, 2), capa='zapato', infla=.2, nivel=1)
    ad(lambda P, c: piel(P, c, 7) * (.85 if c != 'arriba' else 1), 'dedos_r', 'foot_r', (-3.7, 0, 1.7), (-.3, 1.1, 3.1), sin=('atras',), nivel=2)
    ad(lambda P, c: alfa(jean(P, c, 30), P[..., 1] > 2.2 + 1.8 * bloque(P * [1, 0, 1], 1., S + 43)), 'botamanga_r', 'calf_r', (-4, 2.2, -2), (0, 5, 2), capa='inf', infla=.3, sin=('arriba', 'abajo'), nivel=1)
    if not z: return R
    # ---- cara de Z
    ad(lambda P, c: piel(P, c, 8), 'nariz', 'head', (-.75, 26.6, 3.9), (.55, 28.4, 4.75), giro=((-8, 0, 5), (0, 28, 4)), nivel=0); ad(lambda P, c: tono(MORADO, P, c, S + 44, .7), 'cejas', 'head', (-3.4, 28.75, 3.9), (3.4, 29.5, 4.4), nivel=0)
    for s in (1, -1): ad(lambda P, c: piel(P, c, 9), f'oreja{s}', 'head', (4 if s > 0 else -4.7, 27, -1), (4.7 if s > 0 else -4, 29.1, .4), nivel=0)
    for k, (x, h) in enumerate(((-1.95, .55), (-1.05, .8), (.15, .5))): ad(fijo(DIENTE, 45 + k, .5), f'diente{k}', 'head', (x, 26 - h, 3.4), (x + .8, 26.1, 4.2), nivel=0)
    if ver == 'V': return R
    # ---- Z: mas piezas
    for k, (y, x1) in enumerate(((17.1, 3.6), (18.5, 4.1), (19.9, 3.9))): ad(fijo(HUESO, 50 + k, .7), f'costilla{k}', 'chest', (1.0, y, 1.8), (x1, y + .65, 2.4), giro=((0, 6, -9), (4, y, 2)), nivel=1)
    for k, (z0, h) in enumerate(((-1.7, 1.5), (-.4, 1.8), (.9, 1.4))): ad(lambda P, c: piel(P, c, 10) * .9, f'dedo_l{k}', 'hand_l', (6.3, 12.1 - h, z0), (7.6, 12.2, z0 + 1.05), giro=((0, 0, -10 - 4 * k), (7, 12, 0)), nivel=1)
    for k, (z0, h) in enumerate(((-1.5, 1.2), (.7, 1.7))): ad(lambda P, c: pinta_sangre(piel(P, c, 11), P, P[..., 0] * 0 + .55, 14), f'dedo_r{k}', 'hand_r', (-7.6, 12.1 - h, z0), (-6.3, 12.2, z0 + 1.05), giro=((-14, 0, 12), (-7, 12, 0)), nivel=1)
    for l, s, y, x in (('l', 1, 12.2, 2.6), ('r', -1, 12.6, -4.2), ('r2', -1, 18.6, -4.1)): ad(fijo(LONA, 55, .8), 'bolsillo_' + l, 'pelvis' if y < 16 else 'chest', (x, y, 2.7), (x + 1.9, y + 2.2, 3.15), capa='sup', nivel=0)
    for k, (x, y, z0, q) in enumerate(((-6.9, 16.6, 2.2, 14), (-4.7, 16.9, 2.2, -8), (-8.7, 16.4, -.6, 5))): ad(fijo(LONA, 58 + k), f'jiron{k}', 'uarm_r', (x, y, z0), (x + 1.1, y + 2.9, z0 + .35), capa='sup', giro=((q, 0, q / 2), (x, y + 2.9, z0)), nivel=0)
    ad(fijo(REMERA, 62), 'jiron_remera', 'pelvis', (-1.1, 10.4, 2.1), (.9, 12.4, 2.5), capa='sup', giro=((-5, 0, 7), (0, 12.4, 2)), nivel=0)
    for k, (a, e, g) in enumerate((((-4.7, 28.5, 1.6), (-4.1, 31.6, 3.2), (0, 0, -6)), ((-2.4, 29.6, 4.1), (-1, 31.8, 4.75), (-7, 0, 9)), ((1.2, 30, 4.1), (3.2, 31.9, 4.7), (-5, 0, -11)), ((-2, 24.4, -5), (2.6, 27, -4.3), (6, 0, 4)))): ad(fijo(PELO, 64 + k, 1.2), f'mecha{k}', 'head', a, e, capa='pelo', giro=(g, tuple((np.array(a) + e) / 2)), nivel=0)
    return R


def lejos():
    return [(c, lambda P, q, n=c.parte: plano(P, q, n)) for c in C.cajas()]


def munones():
    """{pieza: (en el cuerpo, en lo que se cae)}: tapa de carne y hueso que sobresale."""
    f = lambda ram: lambda P, c: tono(ram, P, c, S + 70, 1.1); r = {}
    def par(k, ha, hb, a, b, eje, s):
        """a, b: seccion del corte sobre el plano; eje y sentido hacia afuera del cuerpo"""
        a, b = np.array(a, float), np.array(b, float); m = (a + b) / 2; sal = []
        for h, t in ((ha, s), (hb, -s)):
            p, q = a.copy(), b.copy(); p[eje], q[eje] = sorted((a[eje] - .3 * t, a[eje] + .35 * t)); u, v = m - .75, m + .75; u[eje], v[eje] = sorted((a[eje], a[eje] + (1.5 if h == ha else .9) * t)); sal.append([(K('carne', h, p, q), f(CARNE)), (K('hueso', h, u, v), f(HUESO))])
        r[k] = sal
    par(1, 'chest', 'head', (-2.4, 24, -1.8), (2.4, 24, 1.8), 1, 1)
    for i, (l, s) in enumerate((('l', 1), ('r', -1))):
        o = lambda x0, x1: (min(s * x0, s * x1), max(s * x0, s * x1)); x0, x1 = o(4.2, 7.8); t0, t1 = o(.2, 3.8)
        par(2 + 2 * i, 'chest', 'uarm_' + l, (4 * s, 19.6, -1.8), (4 * s, 23.8, 1.8), 0, s); par(3 + 2 * i, 'uarm_' + l, 'farm_' + l, (x0, 18, -1.8), (x1, 18, 1.8), 1, -1)
        par(6 + 2 * i, 'pelvis', 'thigh_' + l, (t0, 12, -1.8), (t1, 12, 1.8), 1, -1); par(7 + 2 * i, 'thigh_' + l, 'calf_' + l, (t0, 6, -1.8), (t1, 6, 1.8), 1, -1)
    return r


def malla(R, pixeles, **k):
    """(malla, textura); la malla lleva el hueso de cada cara."""
    por = {c.parte: (c, f) for c, f in R}; assert len(por) == len(R), 'nombres repetidos'
    m, im = C.arma([c for c, _ in R], lambda p, cara, w, h: por[p][1](C.puntos(por[p][0], cara, w, h), cara), pixeles, **k); m['hueso'] = [por[p][0].hueso for p in m['parte']]; return m, im


VERSIONES = dict(X=16, Y=16, Z=32, V=32)
