"""Cuerpo de cajas comun para vivos e infectados. Medidas del jugador de Minecraft: 32 pixeles de alto, 16 por bloque.
Solo numpy; importarlo no lee argumentos ni escribe nada.

Ejes: Y arriba, frente hacia +Z, x > 0 es la izquierda del modelo. Todo en pixeles del jugador salvo lo que diga metros.

    import cuerpo as C
    partes = C.cajas(codos=True, rodillas=True) + [C.caja('pelo', 'head', (-4, 29, -4), (4, 32, 4), infla=.5, capa='pelo')]
    m, img = C.arma(partes, pinta, pixeles=16)          # pinta(parte, cara, ancho, alto) -> RGBA; None = no dibujar esa cara
    M = C.huesos(C.juntas(), {'uarm_l': C.euler(-80)})  # matrices 4x4 por hueso
    v = C.deforma(m, M)
"""
from collections import namedtuple
import numpy as np

ESCALA = .9375 / 16                       # metros por pixel, como el juego dibuja al jugador: 1,875 m de alto
NOMBRES = ['pelvis', 'spine', 'chest', 'neck', 'head', 'uarm_l', 'farm_l', 'hand_l', 'uarm_r', 'farm_r', 'hand_r', 'thigh_l', 'calf_l', 'foot_l', 'thigh_r', 'calf_r', 'foot_r']
_MADRE = dict(pelvis=None, spine='pelvis', chest='spine', neck='chest', head='neck', uarm='chest', farm='uarm', hand='farm', thigh='pelvis', calf='thigh', foot='calf')
PADRE = [-1 if _MADRE[n.split('_')[0]] is None else NOMBRES.index(_MADRE[n.split('_')[0]] + (n[-2:] if '_' in n and '_' not in _MADRE[n.split('_')[0]] and _MADRE[n.split('_')[0]] not in ('chest', 'pelvis') else '')) for n in NOMBRES]
CARAS = ('frente', 'atras', 'izq', 'der', 'arriba', 'abajo')
CINTURA, CODO, RODILLA, TOBILLO, MUNECA = 16, 18, 6, 1.5, 13.5

# punto de giro de cada hueso, en pixeles. punta = la punta de la mano, para agarres; no es un hueso
_J = dict(pelvis=(0, 12, 0), spine=(0, 13, 0), chest=(0, CINTURA, 0), neck=(0, 24, 0), head=(0, 24, 0), uarm=(5, 22, 0), farm=(6, CODO, 0), hand=(6, MUNECA, 0), punta=(6, 12, 0), thigh=(2, 12, 0), calf=(2, RODILLA, 0), foot=(2, TOBILLO, 0))


def juntas(esc=ESCALA):
    """{hueso: punto de giro en metros}, mas punta_l y punta_r."""
    r = {}
    for n, p in _J.items():
        if n in ('pelvis', 'spine', 'chest', 'neck', 'head'): r[n] = np.array(p, float) * esc
        else: r[n + '_l'] = np.array(p, float) * esc; r[n + '_r'] = np.array(p, float) * [-1, 1, 1] * esc
    return r


# parte, hueso, esquinas a y b. infla: pixeles hacia afuera (segunda capa). sin: caras que no se dibujan. nivel: ultimo nivel de detalle en que aparece (0 cerca .. 4 lejos).
# giro: ((grados x, y, z), pivote en pixeles) para piezas torcidas. estira: el infla no mueve los planos donde dos cajas se unen
Caja = namedtuple('Caja', 'parte hueso a b capa infla sin nivel giro')
def caja(parte, hueso, a, b, capa='piel', infla=0., sin=(), nivel=4, giro=None): return Caja(parte, hueso, tuple(map(float, a)), tuple(map(float, b)), capa, infla, tuple(sin), nivel, giro)


def cajas(codos=True, rodillas=True, cintura=True, tobillos=False):
    """El cuerpo desnudo. Con codos=False el brazo es una sola caja; igual pierna, torso y pie."""
    r = [caja('cabeza', 'head', (-4, 24, -4), (4, 32, 4))]
    r += [caja('pecho', 'chest', (-4, CINTURA, -2), (4, 24, 2), sin=('abajo',)), caja('vientre', 'pelvis', (-4, 12, -2), (4, CINTURA, 2), sin=('arriba',))] if cintura else [caja('torso', 'spine', (-4, 12, -2), (4, 24, 2))]
    for l, s in (('l', 1), ('r', -1)):
        e = lambda x0, x1, y0, y1, z0=-2, z1=2: ((min(s * x0, s * x1), y0, z0), (max(s * x0, s * x1), y1, z1))
        r += [caja('brazo_' + l, 'uarm_' + l, *e(4, 8, CODO, 24), sin=('abajo',)), caja('antebrazo_' + l, 'farm_' + l, *e(4, 8, 12, CODO), sin=('arriba',))] if codos else [caja('brazo_' + l, 'uarm_' + l, *e(4, 8, 12, 24))]
        if not rodillas: r.append(caja('pierna_' + l, 'thigh_' + l, *e(0, 4, 0, 12))); continue
        r += [caja('muslo_' + l, 'thigh_' + l, *e(0, 4, RODILLA, 12), sin=('abajo',)), caja('pantorrilla_' + l, 'calf_' + l, *e(0, 4, 2 if tobillos else 0, RODILLA), sin=('arriba',))]
        if tobillos: r.append(caja('pie_' + l, 'foot_' + l, *e(0, 4, 0, 2)))
    return r


# donde se dobla: hueso -> (hueso que sigue, plano). Los vertices del plano se reparten entre los dos: la caja se dobla sin abrirse
_DOBLA = {'uarm': ('farm', CODO), 'farm': ('uarm', CODO), 'thigh': ('calf', RODILLA), 'calf': ('thigh', RODILLA), 'chest': ('pelvis', CINTURA), 'pelvis': ('chest', CINTURA)}


def vecino(hueso, y):
    q = hueso.split('_'); d = _DOBLA.get(q[0]); return d[0] + ('_' + q[1] if len(q) > 1 else '') if d and abs(y - d[1]) < 1e-6 else None


def euler(x=0, y=0, z=0):
    """Grados. Mismo orden que las animaciones: Y por X por Z."""
    (a, b), (c, d), (e, f) = [(np.cos(np.radians(k)), np.sin(np.radians(k))) for k in (x, y, z)]
    return np.array([[c, 0, d], [0, 1, 0], [-d, 0, c]]) @ np.array([[1, 0, 0], [0, a, -b], [0, b, a]]) @ np.array([[e, -f, 0], [f, e, 0], [0, 0, 1.]])


def _esquinas(c, cara):
    """Arriba-izquierda, abajo-izquierda, abajo-derecha, arriba-derecha, vistas desde afuera. Y el tamanio de la cara en pixeles."""
    a, b = np.array(c.a), np.array(c.b); f = c.infla; a, b = a - f, b + f
    for q, lado in ((c.a[1], 0), (c.b[1], 1)):               # la ropa no se separa en el codo, la rodilla ni la cintura
        if f and vecino(c.hueso, q): (a if lado == 0 else b)[1] = q
    (x0, y0, z0), (x1, y1, z1) = a, b; w, h, d = (np.array(c.b) - c.a)
    return {'frente': ([(x0, y1, z1), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1)], w, h), 'atras': ([(x1, y1, z0), (x1, y0, z0), (x0, y0, z0), (x0, y1, z0)], w, h),
        'izq': ([(x1, y1, z1), (x1, y0, z1), (x1, y0, z0), (x1, y1, z0)], d, h), 'der': ([(x0, y1, z0), (x0, y0, z0), (x0, y0, z1), (x0, y1, z1)], d, h),
        'arriba': ([(x0, y1, z0), (x0, y1, z1), (x1, y1, z1), (x1, y1, z0)], w, d), 'abajo': ([(x0, y0, z1), (x0, y0, z0), (x1, y0, z0), (x1, y0, z1)], w, d)}[cara]


def puntos(c, cara, ancho, alto):
    """Posicion en pixeles del centro de cada punto de la textura de esa cara: (alto, ancho, 3). Para pintar por lugar del cuerpo."""
    q = [np.array(p, float) for p in _esquinas(c, cara)[0]]; u = ((np.arange(ancho) + .5) / ancho)[None, :, None]; v = ((np.arange(alto) + .5) / alto)[:, None, None]; return q[0] * (1 - u) * (1 - v) + q[3] * u * (1 - v) + q[1] * (1 - u) * v + q[2] * u * v


def arma(partes, pinta, pixeles=16, esc=ESCALA, lado=None):
    """Malla y textura. pixeles por bloque: 16 o 32. Malla: v (metros), w (vertice x hueso), uv (0..1, v hacia arriba), caras [(4 vertices, 4 uv)], capa y nivel por cara."""
    k = pixeles / 16; F = []
    for c in partes:
        for cara in CARAS:
            if cara in c.sin: continue
            q, w, h = _esquinas(c, cara); w, h = max(1, int(np.ceil(w * k - 1e-6))), max(1, int(np.ceil(h * k - 1e-6))); im = pinta(c.parte, cara, w, h)
            if im is None: continue
            im = np.asarray(im); im = im / 255 if im.dtype == np.uint8 else im; im = im if im.shape[2] == 4 else np.dstack([im, np.ones(im.shape[:2])])
            assert im.shape[:2] == (h, w), f'{c.parte} {cara}: {im.shape[:2]} en lugar de {(h, w)}'; F.append((c, q, w, h, im))
    orden = sorted(range(len(F)), key=lambda i: (-F[i][3], -F[i][2]))
    for t in ([lado] if lado else [16, 32, 48, 64, 96, 128, 192, 256, 384, 512]):
        x = y = alto = 0; L = {}
        for i in orden:
            w, h = F[i][2:4]
            if x + w > t: x = 0; y += alto; alto = 0
            L[i] = (x, y); x += w; alto = max(alto, h)
        if y + alto <= t and max(f[2] for f in F) <= t: break
    else: raise ValueError('la textura no alcanza')
    img = np.zeros((t, t, 4), 'f'); v, W, uv, caras, capa, nivel, parte = [], [], [], [], [], [], []
    for i, (c, q, w, h, im) in enumerate(F):
        x, y = L[i]; img[y:y + h, x:x + w] = im; n = len(v); R = euler(*c.giro[0]) if c.giro else None
        for p in q:
            g = np.zeros(17); o = vecino(c.hueso, p[1]) if not c.giro else None; g[NOMBRES.index(c.hueso)] = .5 if o else 1.
            if o: g[NOMBRES.index(o)] = .5
            p = np.array(p, float); p = R @ (p - c.giro[1]) + c.giro[1] if c.giro else p; v.append(p * esc); W.append(g)
        uv += [(x / t, 1 - y / t), (x / t, 1 - (y + h) / t), ((x + w) / t, 1 - (y + h) / t), ((x + w) / t, 1 - y / t)]; caras.append(([n, n + 1, n + 2, n + 3],) * 2); capa.append(c.capa); nivel.append(c.nivel); parte.append(c.parte)
    return dict(v=np.array(v), w=np.array(W), uv=np.array(uv), caras=caras, capa=capa, nivel=nivel, parte=parte), img


def huesos(J, rots, raiz=(0, 0, 0)):
    M = []
    for i, n in enumerate(NOMBRES):
        R = np.asarray(rots.get(n, np.eye(3))); L = np.eye(4); L[:3, :3] = R; L[:3, 3] = J[n] - R @ J[n]
        if PADRE[i] < 0: L[:3, 3] += raiz; M.append(L)
        else: M.append(M[PADRE[i]] @ L)
    return np.stack(M)


def deforma(m, M): return np.einsum('vb,bij,vj->vi', m['w'], M, np.c_[m['v'], np.ones(len(m['v']))])[:, :3]
