"""Oficios que se suman a los dieciseis primeros. Cada uno cambia cuerpo, ropa y equipo, y lleva encima lo que cuenta que le paso.
Se dibujan con los mismos metodos de gente.Persona: `pone(s)` agrega las piezas del oficio."""
import re
import numpy as np
import zombi as Z
from pincel import *
LADOS = (('l', 1), ('r', -1)); PLATA = rampa('a9a994', .6); NEGRO = rampa('1b1b1d', 1.); MADERA = rampa('6b4c2f', 1.1); MANTA = rampa('8f8f8c', .8)

NUEVOS = dict(
    # Los que entraron primero la noche del incendio: chaqueton, tubo de aire y el hacha todavia en la espalda
    bombero=dict(util='bombero', sup='campera', csup=['4a4434', '2c2b2a', '6a5c3a', '2c2b2a'], ccam='5b5f63', cinf=['4a4434', '2c2b2a', '6a5c3a', '2c2b2a'], ccasco=['6b2a22', '86702c', '6b2a22', '2f2f2e'], zapato='bota', czap='1b1a18', sucio=1., peinado=['corto', 'rapado', 'calvo', 'cola'], guantes='2b2a24', _cuerpo=['robusto', 'normal', 'robusto', 'normal'], _heridas=[['costado', 'mejilla'], ['muslo', 'canilla'], ['ojo', 'rodilla'], ['mandibula']]),
    # Subio al monte a buscar comida. Lo mordieron igual
    cazador=dict(util='cazador', sup='camisa', tsup='cuadros', csup=['6f3a2c', '44533f', '5a4a36', '3d4a5a'], csup2=['2c2724', '29302a', '2c2724', '26282c'], tinf='camo', cinf='55543c', cinf2='3a3a2a', chaleco=None, cchal=['b8641f', 'a65a22', '6a6144', 'b8641f'], zapato='bota', sucio=.8, barba=[True, True, False, True], peinado=['revuelto', 'corto', 'cola', 'corona'], _heridas=[['antebrazo', 'cuello'], ['canilla', 'mejilla'], ['hombro'], ['nariz', 'muslo']]),
    # Se defendio con lo que tenia a mano, y la horqueta quedo clavada
    granjero=dict(util='granjero', sup='overol', csup=['465568', '4c5a4a', '5a5046', '465568'], ccam=['7a3f36', '8a8678', '6d6a4a', '7f7a6a'], cinf='=csup', zapato='bota', czap='4a3a28', sucio=1., corta=[True, False, False, True], peinado=['corona', 'calvo', 'largo', 'corto'], barba=[True, False, False, True], ccasco='a8925a', _cuerpo=['robusto', 'flaco', 'normal', 'robusto'], _heridas=[['mejilla'], ['mandibula', 'antebrazo'], ['ojo'], ['craneo', 'costado']]),
    # Del penal: mameluco naranja, y las esposas todavia en una muneca
    preso=dict(util='preso', sup='overol', csup=['b0602a', 'a8582a', 'b0602a', '9a9484'], ccam='=csup', cinf='=csup', numero=True, zapato='zapatilla', czap='8a897e', descalzo=[None, 'l', None, 'r'], peinado=['rapado', 'corto', 'calvo', 'rapado'], barba=[True, False, True, False], _mujer=False, _cuerpo=['robusto', 'flaco', 'normal', 'flaco'], _heridas=[['cuello', 'muslo'], ['ojo', 'vientre'], ['costillas'], ['nariz', 'espalda']]),
    # Cuadrilla de limpieza del cordon: el traje se rompio y eso alcanzo
    traje=dict(util='traje', sup='buzo', csup=['b09a3a', 'b3b1a4', 'b09a3a', '6f7f6a'], cinf='=csup', zapato='bota', czap=['2a2a28', '4f5340'], sucio=.7, guantes=['26282a', '4f5340'], peinado='rapado', barba=False, _cuerpo='robusto', _arrancada=None, _heridas=[['vientre', 'mejilla'], ['muslo', 'ojo'], ['hombro', 'mandibula'], ['costado', 'nariz']]),
    # Turno noche del centro comercial
    guardia=dict(util='guardia', sup='metida', csup=['2f3338', '7f7a66', '2f3338', '3a4a3e'], csup2='1f2226', cinf=['26282c', '3a352c', '26282c', '26282c'], corbata=['17181a', None, None, '17181a'], cinto='141416', casco=['gorra', None, 'gorra', None], ccasco='1d1f23', insignia='b9b19a', zapato='bota', czap='1a1a1c', peinado=['corona', 'corto', 'rapado', 'cola'], _cuerpo=['robusto', 'robusto', 'normal', 'normal'], _heridas=[['mejilla', 'nuca'], ['cuello'], ['ojo', 'antebrazo'], ['mandibula', 'rodilla']]),
    # Ultimo pedido: casco puesto y la caja termica en la espalda
    repartidor=dict(util='repartidor', sup='campera', csup=['7a2f26', '2f5a4c', '8a6a24', '34465a'], ccam='77766c', cinf=['33373c', '2c2e32', '3f4954', '33373c'], ccasco=['26282a', '8f8f86', '7a2f26', '26282a'], zapato='zapatilla', peinado='rapado', barba=False, guantes=['1f1f20', None], _heridas=[['canilla', 'rodilla'], ['antebrazo', 'costado'], ['hombro', 'muslo'], ['costillas', 'canilla']]),
    # Murio en la ruta con todo lo que pudo cargar
    evacuado=dict(util='evacuado', sup=['campera', 'buzo', 'campera', 'saco'], csup=['5a5f4a', '6b5a4c', '46515c', '4a443e'], ccam='9a9484', cinf=['4a4c50', '574c3f', '3f4954', '3d3a38'], bufanda=None, zapato='zapato', descalzo=[None, None, 'r', None], sucio=1., peinado=['largo', 'corona', 'revuelto', 'calvo'], _heridas=[['muslo'], ['cuello', 'canilla'], ['vientre'], ['mejilla', 'antebrazo']]))


def panza(s, x=3.7, z=4.2, y0=12.4, y1=18.6):
    """Cuerpo ancho de verdad, no solo una caja mas gorda: la camisa se abre abajo."""
    f = lambda P, c: s.piel(P, c, 6) if False else s.mugre(s.tela(P, c, s.sup, s.sup2, s.r['tsup'], 1), P, c, 1)
    s.ad(f, 'panza', 'pelvis', (-x, y0, 1.6), (x, 16.2, z), capa='sup', giro=((4, 0, 0), (0, 14, 2)), sin=('atras', 'arriba'), nivel=3, sil=3); s.ad(f, 'panza_b', 'chest', (-x + .3, 16, 1.6), (x - .3, y1, z - .5), capa='sup', giro=((-6, 0, 0), (0, 16, 2)), nivel=1); s.ad(lambda P, c: s.piel(P, c, 6), 'rollo', 'pelvis', (-x + .2, y0 - .9, 1.7), (x - .2, y0 + .2, z - .2), nivel=1)


def franjas(s, V, B, alturas, extra=None):
    """Tela con cinta reflectante a esas alturas."""
    def f(P, c):
        q = s.mugre(tono(V, P, c, s.S + 601, 1.), P, c, 7); y = P[..., 1]
        for h in alturas: m = np.abs(y - h) < .85; q[m] = tono(B, P, c, s.S + 602)[m] * .8; m = np.abs(y - h) < .42; q[m] = tono(PLATA, P, c, s.S + 603, .5)[m]
        return q
    return f


def bombero(s):
    V = s.sup; B = rampa('8f7a2a', .8); f = franjas(s, V, B, (13.2, 20.4)); s.capa('torso', lambda P, c: s.hueco(s.herido(f(P, c), P, c, 'torso'), P, s.borde(P, 9.8)), 'chaqueton', .85, 9.6, capa='chaleco', nivel=3)
    for l, q in LADOS: s.capa('brazo_' + l, lambda P, c: s.hueco(franjas(s, V, B, (15.2,))(P, c), P), 'mangon_' + l, .6, 13, capa='chaleco', nivel=2); s.capa('pierna_' + l, lambda P, c: s.hueco(franjas(s, V, B, (4.6,))(P, c), P, P[..., 1] > 2.6), 'perneras_' + l, .55, 2.6, capa='inf', nivel=1)
    s.ad(s.liso(rampa('8a7a3a', .9), 604), 'tubo_aire', 'chest', (-1.55, 13.8, -6), (1.55, 23.3, -2.9), capa='chaleco', sin=('frente',), nivel=3, sil=3); s.ad(s.liso(METAL, 605), 'valvula', 'chest', (-.8, 12, -5.6), (.8, 13.4, -4), nivel=1); s.ad(s.liso(NEGRO, 606), 'mascara_c', 'chest', (-1.8, 16.6, 3), (1.9, 20, 5), capa='chaleco', giro=((9, 12, -8), (0, 19, 3)), nivel=1); s.ad(s.liso(NEGRO, 607), 'manguera', 'chest', (2.4, 14.4, 2.8), (3.3, 22.6, 3.7), giro=((0, 0, 9), (3, 22, 3)), nivel=1)
    g = ((-7, float(s.r['semilla'] % 5) - 2, 5), (0, 30, 0)); W = rampa(s.r['ccasco'], 1.); k = dict(capa='casco', giro=g, nivel=3, sil=4); c = s.liso(W, 608); fin = ('abajo', 'atras'); s.ad(c, 'cascob', 'head', (-4, 29.6, -4), (4, 32.8, 4), infla=.8, sin=('abajo',), **k); s.ad(c, 'alab', 'head', (-5, 28.9, -7.4), (5, 29.8, 5.6), sin=('abajo',), **k); s.ad(c, 'crestab', 'head', (-.8, 33, -4.2), (.8, 34.9, 3.6), capa='casco', giro=g, nivel=2); s.ad(s.liso(PLATA, 609), 'escudo_c', 'head', (-1.5, 30.4, 4.8), (1.5, 33.6, 5.4), capa='casco', giro=g, nivel=1)
    if s.r['semilla'] % 2: g = ((0, 0, 38), (0, 18, -7)); s.ad(s.liso(MADERA, 610), 'mango', 'chest', (-.45, 10.4, -7.1), (.45, 26.4, -6.2), capa='chaleco', giro=g, nivel=3, sil=3); s.ad(s.liso(rampa('7a2a20', .9), 611), 'hacha', 'chest', (-1.6, 23.2, -7.1), (3.8, 26.6, -6.2), capa='chaleco', giro=g, nivel=3, sil=3)


def cazador(s):
    V = rampa(s.r['cchal'], 1.); f = lambda P, c: s.hueco(s.herido(s.mugre(tono(V, P, c, s.S + 620), P, c, 7), P, c, 'torso'), P, ~((c == 'frente') & (np.abs(P[..., 0]) < .9))); s.capa('torso', f, 'chaleco', .75, 12.6, capa='chaleco', nivel=3)
    for l, q in LADOS: s.ad(s.liso(V, 621), 'bolsillo_' + l, 'chest', (min(q * 1.4, q * 4), 14, 2.7), (max(q * 1.4, q * 4), 16.8, 3.7), capa='chaleco', nivel=1)
    for k in range(5): s.ad(s.liso(rampa('8a3a26' if k % 2 else 'a8843a', .8), 622 + k), f'cartucho{k}', 'chest', (1.2 + .62 * k, 18.6, 2.7), (1.7 + .62 * k, 20.4, 3.3), nivel=0)
    s.ad(s.liso(NEGRO, 627), 'prisma_a', 'chest', (-1.5, 17.8, 2.8), (-.2, 20.3, 3.8), capa='chaleco', giro=((8, 0, -7), (0, 20, 3)), nivel=1); s.ad(s.liso(NEGRO, 628), 'prisma_b', 'chest', (.1, 17.8, 2.8), (1.4, 20.3, 3.8), capa='chaleco', giro=((8, 0, -7), (0, 20, 3)), nivel=1)
    P0 = rampa('7a6a52', 1.); k = dict(capa='casco', nivel=3, sil=4); g = ((-4, 0, 4), (0, 30, 0)); s.ad(s.liso(P0, 629, 1.4), 'gorro', 'head', (-4, 30, -4), (4, 32.8, 4), infla=.7, sin=('abajo',), giro=g, **k); s.ad(s.liso(P0, 630, 1.6), 'visera', 'head', (-3.8, 30.4, 4.4), (3.8, 33, 5.6), giro=((-14, 0, 4), (0, 30, 4)), sin=('atras',), **{**k, 'sil': 3})
    for l, e in LADOS: s.ad(s.liso(P0, 631, 1.6), 'orejera_' + l, 'head', (min(e * 4.1, e * 5.4), 24.6, -2.4), (max(e * 4.1, e * 5.4), 31, 2), giro=((0, 0, e * (6 + 9 * (l == 'l'))), (e * 4.4, 31, 0)), sin=('arriba',), **{**k, 'sil': 3})
    s.ad(lambda P, c: s.tela(P, c, rampa('6a6144', 1.), rampa('45422e', 1.), 'liso', 632), 'morral', 'pelvis', (4.2, 8.4, -2.5), (6.3, 13.4, 2.5), capa='chaleco', giro=((0, 0, 6), (5, 13, 0)), nivel=1); s.ad(s.liso(CUERO, 633), 'correa', 'chest', (-.6, 12, 2.8), (.6, 26, 3.3), giro=((0, 0, 36), (0, 19, 2)), nivel=1)
    if s.r['semilla'] % 2 == 0: s.ad(s.liso(rampa('6f7276', .8), 634), 'trampa_a', 'calf_r', (-5, 2.6, -3), (1, 3.4, 3.4), capa='zapato', giro=((0, 14, 5), (-2, 3, 0)), nivel=1); s.ad(s.liso(rampa('6f7276', .8), 635), 'cadena_t', 'calf_r', (-2.4, .2, -7), (-1.8, .8, -2.6), nivel=1)


def granjero(s):
    k = dict(capa='casco', nivel=3, sil=4); g = ((-8, 0, 6), (0, 30, 0)); V = rampa(s.r['ccasco'], 1.1); f = lambda P, c: s.mugre(tono(V, P, c, s.S + 640, .8, 2.) * np.where(np.mod(np.floor((P[..., 0] + P[..., 2]) * 1.2), 2) == 0, .84, 1.)[..., None], P, c, 9)
    if s.r['semilla'] % 4 != 1: s.ad(f, 'copa', 'head', (-3.7, 30.4, -3.7), (3.7, 33.8, 3.7), sin=('abajo',), giro=g, infla=.4, **k); s.ad(f, 'ala', 'head', (-6.8, 30, -6.8), (6.8, 30.6, 6.8), giro=g, sin=('abajo',), **k); s.ad(s.liso(CUERO, 641), 'cinta', 'head', (-3.7, 30.6, -3.7), (3.7, 31.6, 3.7), infla=.6, sin=('arriba', 'abajo'), giro=g, capa='casco', nivel=1)
    if s.r['semilla'] % 2 == 0:                                                 # entro por el costado y no lo freno
        g = ((62, 24, 0), (1.6, 17, 0)); s.ad(s.liso(MADERA, 642), 'mango', 'chest', (1.1, 17, -2.1), (2.3, 32.6, -.9), capa='chaleco', giro=g, nivel=3, sil=3); s.ad(s.liso(rampa('5c5a56', .9), 643), 'cruceta', 'chest', (-.4, 16, -2), (3.8, 17, -1), giro=g, nivel=1)
        for j, x in enumerate((-.4, 1.4, 3.2)): s.ad(s.liso(rampa('5c5a56', .9), 644 + j), f'diente_h{j}', 'chest', (x, 8.6, -1.8), (x + .6, 16.4, -1.2), giro=g, nivel=2, sil=3 if j == 1 else None)
    else:
        for l, q in LADOS: s.ad(s.liso(rampa('5a4a34', 1.), 647), 'guante_' + l, 'farm_' + l, (min(4 * q, (4 + s.an) * q), 11.6, -2), (max(4 * q, (4 + s.an) * q), 15.4, 2), infla=.45, capa='zapato', nivel=1)
        s.ad(lambda P, c: tono(rampa('8a7a54', 1.), P, c, s.S + 648) * np.where(np.mod(np.floor((P[..., 1] + P[..., 0]) * 1.6), 2) == 0, .7, 1.)[..., None], 'soga', 'pelvis', (-5.6, 7.6, -1.8), (-4.2, 13.4, 1.8), capa='chaleco', giro=((0, 0, -5), (-5, 13, 0)), nivel=1)
    if s.r['cuerpo'] == 'robusto': panza(s, 3.6, 4.1)
    s.ad(lambda P, c: s.mugre(s.tela(P, c, rampa('7a2f26', .9), rampa('b0a68e', .8), 'puntos', 649), P, c, 3), 'panuelo', 'chest', (-3.6, 22.8, -2.8), (3.6, 24.8, 3.2), capa='sup', giro=((6, 0, 0), (0, 24, 0)), nivel=1)


def preso(s):
    for l, q in LADOS: s.capa('brazo_' + l, lambda P, c: s.hueco(s.mugre(tono(s.sup, P, c, s.S + 660), P, c, 5), P, P[..., 1] > 19.2), 'manga_n' + l, .5, 19, nivel=2)
    s.capa('torso', lambda P, c: s.hueco(s.herido(s.mugre(tono(s.sup, P, c, s.S + 661), P, c, 5), P, c, 'torso'), P), 'mameluco', .45, 11, nivel=2)
    M = s.liso(rampa('6f7276', .8), 662); a = s.an; q, l = (1, 'l') if s.r['semilla'] % 2 else (-1, 'r'); x0, x1 = sorted((q * 4, q * (4 + a))); s.ad(M, 'esposa', 'farm_' + l, (x0, 12.9, -2), (x1, 14, 2), infla=.5, sin=('arriba', 'abajo'), capa='chaleco', nivel=1)
    for k in range(4): s.ad(M, f'eslabon{k}', 'farm_' + l, (q * 6 - .3 - .2 * (k % 2), 11.6 - 1.3 * k, 1.9), (q * 6 + .3 + .2 * (k % 2), 12.7 - 1.3 * k, 2.5), nivel=1 if k % 2 == 0 else 0, sil=3 if k == 0 else None)
    s.ad(M, 'esposa_b', 'farm_' + l, (q * 6 - 1.3, 5.2, 1.7), (q * 6 + 1.3, 7.6, 2.4), capa='chaleco', giro=((0, 0, 14), (q * 6, 7, 2)), nivel=1)
    if s.r['semilla'] % 3 == 0:
        for l, q in LADOS: s.ad(M, 'grillo_' + l, 'calf_' + l, (min(0, 4 * q), 1.8, -2), (max(0, 4 * q), 3, 2), infla=.5, sin=('arriba', 'abajo'), capa='chaleco', nivel=1)
        s.ad(M, 'cadena_p', 'calf_r', (-2.4, .3, -5.4), (-1.6, 1.1, -2), nivel=1)
    if s.r['cuerpo'] == 'robusto': panza(s, 3.5, 3.9)
    T = rampa('2c3236', .8); s.capa('brazo_r', lambda P, c: np.dstack([tono(T, P, c, s.S + 663), (np.abs(ruido(P, 1.5, s.S + 664) - .5) < .10) & (P[..., 1] < 18.6)]), 'tatuaje', .06, 13, nivel=1)


def traje(s):
    V = s.sup; K = rampa('8a8a80', .7)
    def tela(P, c): q = s.mugre(tono(V, P, c, s.S + 670, .8), P, c, 5); q *= (1 - .16 * (np.mod(P[..., 1] + .3 * P[..., 0], 3.4) < .45))[..., None]; return q
    s.capa('torso', lambda P, c: s.hueco(s.herido(tela(P, c), P, c, 'torso'), P), 'traje_t', 1., 11, capa='chaleco', nivel=3); s.ad(lambda P, c: tono(NEGRO, P, c, s.S + 671), 'cierre', 'chest', (-.35, 12, 3.6), (.35, 23.8, 4.1), nivel=1)
    for l, q in LADOS:
        x = sorted((4 * q, (4 + s.an) * q)); s.capa('brazo_' + l, lambda P, c: s.hueco(s.herido(tela(P, c), P, c, 'brazo_' + l), P), 'traje_b' + l, .8, 13, capa='chaleco', nivel=3); s.capa('pierna_' + l, lambda P, c: s.hueco(tela(P, c), P), 'traje_p' + l, .75, 3, capa='chaleco', nivel=2)
        s.ad(s.liso(K, 672), 'cinta_b' + l, 'farm_' + l, (x[0], 13.2, -2), (x[1], 14.6, 2), infla=1.05, sin=('arriba', 'abajo'), capa='chaleco', nivel=1); s.ad(s.liso(K, 673), 'cinta_p' + l, 'calf_' + l, (min(0, 4 * q), 3.4, -2), (max(0, 4 * q), 4.8, 2), infla=1., sin=('arriba', 'abajo'), capa='chaleco', nivel=1)
    g = ((3, 0, float(s.r['semilla'] % 7) - 3), (0, 25, 0)); ab = lambda P: (np.abs(P[..., 0]) < 3.4) & (np.abs(P[..., 1] - 28.4) < 2.5); roto = lambda P: ruido(P, 2.6, s.S + 674) + .10 * P[..., 0] * (1 if s.r['semilla'] % 2 else -1) > .5
    def capucha(P, c):
        q = tela(P, c); m = np.ones(P.shape[:2], bool)
        if c == 'frente':
            v = ab(P); marco = (np.abs(P[..., 0]) < 4) & (np.abs(P[..., 1] - 28.4) < 3.1)
            if s.px == 16: v = (np.abs(P[..., 0]) < 3.1) & (np.abs(P[..., 1] - 28.4) < 2.1); y, x = np.nonzero(v); marco = np.zeros_like(v); marco[y.min() - 1:y.max() + 2, x.min() - 1:x.max() + 2] = True      # el marco, de un pixel justo
            q[marco] = NEGRO[2]; q[v] = (Z.pinta_sangre(tono(rampa('7f8f8c', .7), P, c, s.S + 675, .5), P, .9 * Z.bola(P, [0, 26.6, 5], [3, 2, 3]), s.S + 676, .6))[v]; m = ~(v & roto(P))
        return np.dstack([q, m])
    s.ad(capucha, 'capucha_t', 'head', (-4, 23.4, -4), (4, 33.2, 4.4), infla=1.2, sin=('abajo',), capa='casco', giro=g, nivel=3, sil=4)
    s.ad(s.liso(rampa('5b6a5e', .9), 677), 'tanque', 'chest', (-1.55, 13.8, -6.3), (1.55, 23.3, -3.2), capa='chaleco', sin=('frente',), nivel=3, sil=3); s.ad(s.liso(NEGRO, 678), 'tubo', 'chest', (2.8, 20.4, -4.4), (3.8, 27.4, -3.4), giro=((22, 0, -8), (3, 21, -4)), nivel=1); s.ad(s.liso(rampa('4f5340', 1.), 679), 'filtro', 'head', (-1.5, 23.2, 5.2), (1.5, 25.6, 7.2), capa='casco', giro=g, nivel=1)


def guardia(s):
    if s.r['cuerpo'] == 'robusto': panza(s, 3.9, 4.6)
    s.ad(s.liso(rampa('b9b19a', .5), 690), 'cartel_e', 'chest', (-3.2, 21.2, -2.9), (3.2, 22.9, -2.4), sin=('frente',), nivel=1); s.ad(s.liso(NEGRO, 691), 'radio', 'chest', (2.4, 20.8, 2.2), (3.8, 23.6, 3.4), capa='chaleco', nivel=1); s.ad(s.liso(NEGRO, 692), 'antena', 'chest', (3.2, 23.4, 2.5), (3.6, 26.8, 2.9), nivel=1)
    s.ad(s.liso(NEGRO, 693), 'linterna_c', 'pelvis', (-5.4, 6.4, -.5), (-4.4, 12.4, .5), capa='zapato', giro=((0, 0, -4), (-5, 12, 0)), nivel=1); s.ad(s.liso(rampa('6f7276', .8), 694), 'lente', 'pelvis', (-5.55, 5.4, -.65), (-4.25, 6.4, .65), giro=((0, 0, -4), (-5, 12, 0)), nivel=1)
    M = s.liso(rampa('9a8a4a', .8), 695)
    for k in range(3): s.ad(M, f'llave{k}', 'pelvis', (4.3, 10 + .15 * k, -.8 + .7 * k), (4.7, 11.6, -.4 + .7 * k), giro=((9 * (k - 1), 0, 4), (4.5, 11.6, 0)), nivel=1)


def repartidor(s):
    V = rampa(s.r['ccasco'], 1.); g = ((2, 0, float(s.r['semilla'] % 5) - 2), (0, 26, 0)); lado = 1 if s.r['semilla'] % 2 else -1
    def casco(P, c):
        q = s.mugre(tono(V, P, c, s.S + 700, .8), P, c, 9); m = np.ones(P.shape[:2], bool); x, y = P[..., 0], P[..., 1]; r = np.abs(ruido(P, 2.4, s.S + 701) - .5) < .03; q[r] = V[0] * .6
        if c == 'frente': m = ~((np.abs(x) < 3.7) & (np.abs(y - 28.5) < 1.9))
        q[(np.abs(x - .8) < .7) & (c in ('arriba', 'atras'))] = tono(PLATA, P, c, s.S + 702)[(np.abs(x - .8) < .7) & (c in ('arriba', 'atras'))]; return np.dstack([q, m])
    s.ad(casco, 'casco_m', 'head', (-4, 23.8, -4), (4, 32.6, 4), infla=1.1, sin=('abajo',), capa='casco', giro=g, nivel=3, sil=4); s.ad(s.liso(V, 703), 'menton_m', 'head', (-3.4, 23, 4.6), (3.4, 26, 6.3), capa='casco', giro=g, sin=('atras',), nivel=3)
    s.ad(lambda P, c: np.dstack([tono(rampa('39444a', 1.), P, c, s.S + 704), P[..., 0] * lado > -.8 + 1.2 * bloque(P, 1., s.S + 705)]), 'visor_m', 'head', (-3.7, 26.6, 5.1), (3.7, 30.4, 5.5), capa='casco', giro=g, nivel=1)
    C = rampa(s.r['csup'], 1.); D = rampa('b0aa98', .6)
    def caja(P, c): q = s.mugre(tono(C, P, c, s.S + 706, .7), P, c, 4); u = P[..., 0] if c in ('frente', 'atras', 'arriba') else P[..., 2] + 7; y = P[..., 1]; m = np.abs(y - 25.4) < .5; q[m] = tono(PLATA, P, c, s.S + 707)[m]; m = (c == 'atras') & (np.abs(u) < 2.6) & (np.abs(y - 20) < 2.4) & (ruido(P, 1.6, s.S + 708) < .74); q[m] = tono(D, P, c, s.S + 709)[m]; return q
    s.ad(caja, 'termica', 'chest', (-3.8, 15.6, -9.1), (3.8, 23.6, -2.8), capa='chaleco', giro=((-4, 0, 3), (0, 18, -3)), sin=('frente',), nivel=4, sil=4); s.ad(s.liso(C, 710), 'tapa_t', 'chest', (-3.9, 23.5, -9.2), (3.9, 24.1, -2.7), capa='chaleco', giro=((-22, 0, 3), (0, 23.6, -3)), nivel=3)
    for l, q in LADOS: s.ad(s.liso(NEGRO, 711), 'correa_' + l, 'chest', (q * 2.6 - .6, 14.6, 2.3), (q * 2.6 + .6, 24.6, 3.), capa='chaleco', nivel=1); s.ad(s.liso(NEGRO, 712), 'rodilla_' + l, 'calf_' + l, (min(q * .2, q * 3.8), 4.2, 1.7), (max(q * .2, q * 3.8), 7, 2.9), capa='zapato', nivel=1)


def evacuado(s):
    k = s.r['semilla'] % 2
    def manta(P, c): q = tono(MANTA, P, c, s.S + 720, 1., 1.6); b = ruido(P, 5., s.S + 727)[..., None]; q = q * (.62 + .5 * b); q[P[..., 1] < 7.4 + 2.4 * bloque(P * [1, 0, 1], 1., s.S + 728)] = tono(BARRO, P, c, s.S + 729)[P[..., 1] < 7.4 + 2.4 * bloque(P * [1, 0, 1], 1., s.S + 728)]; u = P[..., 0] if c in ('frente', 'atras') else P[..., 2]; q *= (1 - .2 * (np.mod(u + .3 * P[..., 1], 2.6) < .6))[..., None]; m = np.abs(P[..., 1] - 9.4) < .7; q[m] = tono(rampa('6a3a34', .8), P, c, s.S + 721)[m]; return q
    s.ad(lambda P, c: s.hueco(manta(P, c), P, s.borde(P, 6.6, 1.8, 5)), 'manta', 'chest', (-6, 6.4, -4.3), (6, 24.4, -3.2), capa='chaleco', sin=('arriba',), giro=((3, 0, 2), (0, 24, -3)), nivel=3, sil=3); s.ad(manta, 'manta_h', 'chest', (-5.2, 22.8, -3.8), (5.2, 25.6, 2.8), capa='chaleco', sin=('abajo', 'frente'), nivel=3, sil=3)
    for l, q in LADOS: s.ad(manta, 'manta_' + l, 'uarm_' + l, (min(q * 3.8, q * 8.9), 17.4, -3), (max(q * 3.8, q * 8.9), 24.8, 2.9), capa='chaleco', giro=((0, 0, q * -3), (q * 5, 24, 0)), sin=('der' if q > 0 else 'izq',), nivel=3)
    if k:
        for n, a, b in (('t', (-4.7, 32, -4.8), (4.7, 33.2, 4)), ('a', (-4.7, 24, -5.4), (4.7, 33, -4.4)), ('l', (4.4, 24, -4.8), (5.4, 33, 2.4)), ('r', (-5.4, 24, -4.8), (-4.4, 33, 2.4))): s.ad(manta, 'cab_' + n, 'head', a, b, capa='chaleco', sin=('abajo',), nivel=3, sil=3 if n in 'ta' else None)
    V = rampa(('6b3f2a', '3f4c5c', '5a5a44', '7a5a3a')[s.r['semilla'] % 4], 1.); f = lambda P, c: np.where(((np.abs(np.abs(P[..., 1] - 6.4) - 2.6) < .35) | (np.abs(P[..., 2]) > 3.4))[..., None], CUERO[2], s.mugre(tono(V, P, c, s.S + 722), P, c, 3))
    s.ad(f, 'valija', 'farm_r', (-7.95, 3.2, -4.75), (-4.1, 9.6, 4.75), capa='chaleco', giro=((-5, 0, 4), (-6, 11, 0)), nivel=3, sil=3); s.ad(s.liso(CUERO, 723), 'manija', 'farm_r', (-6.5, 9.6, -1.4), (-5.7, 11.2, 1.4), nivel=1); s.ad(lambda P, c: s.mugre(s.tela(P, c, rampa('8a5c55', .8), rampa('b0a68e'), 'rayas', 724), P, c, 3), 'manga_v', 'farm_r', (-5, 1.6, 1), (-4.5, 5.6, 3.4), giro=((8, 0, 0), (-5, 5, 2)), nivel=1)
    s.ad(s.liso(rampa('c4c0b0', .5), 725), 'tarjeta', 'chest', (-1.2, 17.6, 2.7), (1.2, 19.4, 3.1), giro=((0, 0, 8), (0, 21, 3)), nivel=1); s.ad(s.liso(rampa('7a2c24', .8), 726), 'cordon', 'chest', (-.3, 19.2, 2.7), (.2, 24, 3), giro=((0, 0, 12), (0, 23, 3)), nivel=0)


# lo que queda entero debajo del equipo no se dibuja
TAPADO = dict(bombero=('abrigo', 'manga', 'solapa', 'cuello', 'punio', 'cinturon', 'botamanga'), traje=('buzo', 'manga', 'bolsillo', 'capucha', 'punio', 'cinturon', 'cania', 'nariz', 'oreja', 'pelo', 'mechon'), preso=('peto', 'bolsillo', 'hebilla', 'manga'), repartidor=('oreja', 'pelo', 'mechon', 'cejas', 'solapa', 'cuello'), cazador=('camisa', 'oreja', 'pelo', 'cinturon'), evacuado=('punio', 'capucha', 'cinturon', 'botamanga', 'cuello'), guardia=('charretera', 'bolsillo'))
def pone(s):
    u = s.r.get('util')
    if not u: return
    va = lambda x: not any(re.fullmatch(t + r'(_?[lrab]|_f|\d)*', x[0].parte) for t in TAPADO.get(u, ()))
    s.R = [x for x in s.R if va(x)]; s.silueta = [x for x in s.silueta if va(x)]; globals()[u](s)
