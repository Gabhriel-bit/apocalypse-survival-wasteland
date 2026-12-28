"""Agarre de frente: el infectado llega, forcejea y muerde el hombro o sale empujado. Los dos cuerpos se calculan juntos, porque las manos de cada uno van al cuerpo del otro.
Medidas en pixeles del jugador (16 por bloque). El infectado esta en el origen mirando a +Z; la victima enfrente, a DIST. x > 0 es la izquierda de cada uno.
Del infectado salen los clips agarra, muerde y suelta; de la victima, player_animation/agarre.json (victima.py). Tiempos del servidor: agarre_regla.js.
La cabeza mide 8 de ancho y no entra al costado del cuello: la mordida va al hombro, donde nace el cuello."""
import numpy as np
import cuerpo as C
from cuerpo import euler as e, NOMBRES, ESCALA
I = NOMBRES.index; DIST = 11.6; ENTRA, LUCHA, FIN = .35, 3., 1.2; J = {k: v / ESCALA for k, v in C.juntas().items()}
DURA = 3.; LIBRE = 1.75                                 # segundos del forcejeo en el juego, contando la llegada; y desde que momento del forcejeo sale el empujon: soltarse puede pasar en cualquiera


def suave(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)
def otro(p): return np.array([-p[0], p[1], DIST - p[2]])                # del espacio de uno al del otro
def empuje(t):
    """0..1: cuanto se le viene encima. Tres embestidas, cada una mas cerca; entre una y otra la victima lo aleja."""
    u = t - ENTRA
    if u < 0: return .25 * suave(t / ENTRA)
    if u >= LUCHA: return .25
    k = min(2, int(u)); return .25 + (.35 + .2 * k) * np.sin(np.pi * np.clip((u - k) / .85, 0, 1)) ** 1.4
def temblor(t, a=1.): return a * (np.sin(t * 23) * .6 + np.sin(t * 37 + 1) * .4)
def punto(M, h, p): return (M[I(h)] @ np.append(np.asarray(p, float), 1))[:3]


def dos_huesos(a, b, c, Rp, h, fin, codo):
    """Codo o rodilla para que la punta llegue a `fin`. Devuelve los dos giros, cada uno respecto a su padre, y el giro final en el mundo."""
    L1, L2 = np.linalg.norm(b - a), np.linalg.norm(c - b); d = np.asarray(fin, float) - h; n = np.linalg.norm(d); D = np.clip(n, abs(L1 - L2) + .3, (L1 + L2) * .997); u = d / n; k = np.asarray(codo, float); k = k - u * (k @ u); k /= np.linalg.norm(k)
    ca = np.clip((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1); q = h + u * L1 * ca + k * L1 * np.sqrt(1 - ca * ca); f = h + u * D
    def base(x, z): y = -x / np.linalg.norm(x); z = z - y * (z @ y); z /= np.linalg.norm(z); return np.stack([np.cross(y, z), y, z], 1)
    f0 = np.array([0, 0, 1.]); R1 = base(q - h, k) @ base(b - a, f0).T; R2 = base(f - q, k) @ base(c - b, f0).T; return Rp.T @ R1, R1.T @ R2, R2
def brazo(l, M, mano, codo):
    a, b, c = J['uarm_' + l], J['farm_' + l], J['punta_' + l]; Rp = M[I('chest')][:3, :3]; r1, r2, _ = dos_huesos(a, b, c, Rp, punto(M, 'chest', a), mano, -np.asarray(codo, float)); return {'uarm_' + l: r1, 'farm_' + l: r2}
def pierna(l, M, pie, giro, punta=0):
    a, b, c = J['thigh_' + l], J['calf_' + l], J['foot_' + l]; Rp = M[I('pelvis')][:3, :3]; r1, r2, R = dos_huesos(a, b, c, Rp, punto(M, 'pelvis', a), pie, (.15 if l == 'l' else -.15, 0, 1)); return {'thigh_' + l: r1, 'calf_' + l: r2, 'foot_' + l: R.T @ e(punta, giro)}


BOCA = (0, 25.2, 4.)                                                       # borde de abajo de la cara
HOMBRO = (6., 24., .6)                                                    # donde muerde, en la victima
def tramos(t, fin):
    u = np.clip((t - ENTRA - LUCHA) / FIN, 0, 1); m, s = fin == 'muerde', fin == 'suelta'
    return dict(en=suave(t / ENTRA), L=empuje(t), u=u, clava=suave(u / .2) * m, arranca=suave((u - .64) / .18) * m, atras=suave(u / .3) * s, aturde=suave((u - .32) / .5) * s)


def torso_z(t, k):
    L, c, a, at, b = k['L'], k['clava'], k['arranca'], k['atras'], k['aturde']; w = temblor(t, 1.5 if ENTRA < t < ENTRA + LUCHA else .4); f = 1 - max(c, at); gx = 9 * np.sin(t * 5.1) * f; m = c * (1 - a); s = m * np.sin((t - ENTRA - LUCHA - .24) * 34) * (k['u'] > .2) * 6
    r = dict(pelvis=e(3 + 5 * L * f + 1 * m - 9 * at + 9 * b, 3 * np.sin(t * 4) * f, 5 * m), spine=e(4 + 7 * L * f - 1 * m - 12 * at + 20 * b, 4 * np.sin(t * 6) * f, 9 * m), chest=e(5 + 7 * L * f + 1 * m - 12 * at + 20 * b, 5 * np.sin(t * 6 + .6) * f + s * .5, 9 * m + 3 * np.sin(t * 5) * f),
             neck=e(2 + 4 * L * f + 8 * m - 6 * at + 10 * b, gx * .4 + s, 4 * m), head=e(-12 - 3 * L * f + 2 * w * f + 14 * m - 14 * a + 4 * at + 14 * b, gx + s, 8 * np.sin(t * 7) * f + 6 * m + 8 * b)); return r, np.array([-1.3 * k['en'] * f, -.5 - .6 * L * f - .9 * m - .7 * at, -6.5 * (1 - k['en']) + (1.9 * L - .3) * f * k['en'] - 6.5 * at - 1.5 * b])


def torso_v(t, k):
    en, L, c, a, at, b = k['en'], k['L'], k['clava'], k['arranca'], k['atras'], k['aturde']; w = temblor(t + 5, 1.2 if t < ENTRA + LUCHA else .4); f = 1 - max(c, at); d = c * a; m = at * (1 - b)
    r = dict(pelvis=e(-2 - 3 * L * en * f - 4 * c + 8 * d + 6 * m), spine=e(-3 - 5 * L * en * f + w - 5 * c + 16 * d + 9 * m, 4 * np.sin(t * 5) * f), chest=e(-2 - 5 * L * en * f - 5 * c + 12 * d + 7 * m, -6 * en * f - 6 * c, 6 * c), neck=e(2 - 3 * L * f, 6 * en * f, 13 * min(1, 2 * c)), head=e(2 - 13 * L * en * f + w - 8 * c + 10 * d - 8 * m, 18 * en * f + 14 * c, -8 * en * f + 27 * c - 6 * d))
    return r, np.array([0, -.4 * en - .5 * L * f - 2.6 * c + 1.2 * d, -.9 * L * en * f - .5 * c + .9 * m])


# pie, segundo del forcejeo, pixeles: cada embestida cuesta un paso, atras la victima y adelante el infectado
PASOS = {'v': (('r', .20, 1.6), ('l', 1.16, 2.6), ('r', 2.12, 2.4), ('l', 2.62, 1.2)), 'z': (('l', .36, 1.6), ('r', 1.32, 2.6), ('l', 2.28, 2.4), ('r', 2.74, 1.2))}
# al terminar la victima vuelve a donde de verdad esta: el tiron la trae, o el empujon la lleva adelante
VUELVE = {'muerde': (('r', .60, -4.), ('l', .90, -3.8)), 'suelta': (('r', .04, -1.6), ('l', .34, -2.6))}
def pasos(q, l, u, v, fin):
    """Cuanto avanzo ese pie y a que altura va. u: segundo del forcejeo. v: segundo del final."""
    w = lambda x: np.clip(x / .30, 0, 1); r = [(d, w(u - a)) for m, a, d in PASOS[q] if m == l] + [(d, w(v - a)) for m, a, d in VUELVE[fin] if m == l and q == 'v']
    return sum(d * suave((x - .22) / .56) for d, x in r), sum(1.6 * np.sin(np.pi * x) ** .6 for _, x in r)
def cede(u): return .5 * sum(d * suave((u - a + .10) / .42) for _, a, d in PASOS['v'])      # los dos cuerpos, entre un pie y el otro
def vuelve(v, fin): a = VUELVE[fin][0][1]; return suave((v - a) / (.5 if fin == 'muerde' else .6))


def par(t, fin='muerde'):
    """((giros, raiz) del infectado, (giros, raiz) de la victima), en pixeles."""
    k = tramos(t, fin); en, c, at, b = k['en'], k['clava'], k['atras'], k['aturde']; rz, pz = torso_z(t, k); rv, pv = torso_v(t, k); u = t - ENTRA; v = max(0, u - LUCHA)
    if fin == 'suelta': u = min(u, LIBRE) if v == 0 else LIBRE
    va = cede(u); pz = pz + [0, 0, va]; pv = pv - [0, 0, va * (1 - vuelve(v, fin))]; H = lambda r, p: C.huesos(J, r, p)
    Mv = H(rv, pv); d = otro(punto(Mv, 'chest', HOMBRO)) - punto(H(rz, pz), 'head', BOCA); pz = pz + d * [suave(k['u'] / .11) * (fin == 'muerde') * (1 - .6 * k['arranca']), c * (1 - k['arranca']), c] + np.array([-1., -.5, -4.6]) * k['arranca'] * c            # la boca manda: el cuerpo entero la lleva
    for q, r, p, l0, r0 in (('z', rz, pz, 1.8, -2.6), ('v', rv, pv, 1.2, -4.)):
        M = H(r, p); z_ = q == 'z'
        for l, z in (('l', l0), ('r', r0)):
            f = J['foot_' + l]; av, alza = pasos(q, l, u, v, fin); av = av if z_ else -av; i = l == 'l'; llega = np.clip(t / ENTRA * 2 - i, 0, 1) if z_ else 1; sale = np.clip(k['u'] / .17 - i, 0, 1) if z_ and at else 0; mu = z_ and fin == 'muerde' and k['u'] > 0
            clava = np.clip((k['u'] + .02) / .13 - i * .75, 0, 1) if mu else 0; tira = np.clip((k['u'] - .58) / .16 - i, 0, 1) if mu else 0            # un paso al llegar, otro al clavar, uno atras al arrancar, y a los tumbos si lo empujan
            z = z + av - 6.5 * (1 - suave(llega)) - (6.2 if i else 4.6) * suave(sale) + 7.5 * suave(clava) - (6.5 + 3.9) * suave(tira)
            talon = np.clip(-(z - av + (6.5 + 3.9 - 7.5) * suave(tira)) - 1 - 5 * at, 0, 6) * 5; s = lambda x: np.sin(np.pi * x)
            r.update(pierna(l, M, (f[0] * 1.2, f[1] + .02 * talon + 1.6 * s(llega) + 1.2 * s(sale) + alza + 1.5 * s(clava) + 1.3 * s(tira), f[2] + z), 8 if i else -14, talon))
    Mz = H(rz, pz)
    for l, sg in (('l', 1), ('r', -1)):
        ax = otro(punto(Mv, 'chest', (-sg * 4.7, 19.6, 1.2))); h = punto(Mz, 'chest', J['uarm_' + l]); ini = h + [sg * .5, 0, 8.5]; lib = h + np.array([sg * (3 + 2 * at), -6 + 7 * at * (1 - b), 5 - 3 * b]); rz.update(brazo(l, Mz, (ini * (1 - en) + ax * en) * (1 - at) + lib * at, (sg * .8, -.8, -.2)))
    Mz = H(rz, pz); cara = otro(punto(Mz, 'head', (1.5, 27.2, 4.6))); hom = otro(punto(Mz, 'chest', (-5, 22.5, 2.6))); hr, hl = punto(Mv, 'chest', J['uarm_r']), punto(Mv, 'chest', J['uarm_l']); v = .3 * temblor(t * 1.3)
    dr = (hr + [-.6, 1, 8]) * (1 - en) + (cara + [0, v, 0]) * en; dl = (hl + [.6, -1.5, 8]) * (1 - en) + (hom + [0, v, 0]) * en; dr = dr * (1 - c) + (otro(punto(Mz, 'chest', (3.5, 21, 2.6)))) * c; dl = dl * (1 - c) + otro(punto(Mz, 'chest', (-6.5, 20, 2.6))) * c
    if at: g = at * (1 - b); q = np.array([0, .4, 9.8]); baja = np.array([0, -7.5, 5]); dr = dr * (1 - at) + (hr + q) * g + (hr + baja) * at * b; dl = dl * (1 - at) + (hl + q) * g + (hl + baja) * at * b
    rv.update(brazo('r', Mv, dr, (-.7, -.8, -.1))); rv.update(brazo('l', Mv, dl, (.7, -.8, -.1))); return (rz, pz), (rv, pv)


def segundo(clip, s):
    """Del segundo de cada clip al de la escena. El forcejeo se aprieta un poco para que termine justo cuando decide el servidor."""
    if clip != 'agarra': return ENTRA + LUCHA + s
    return s if s < ENTRA else ENTRA + (s - ENTRA) * LUCHA / (DURA - ENTRA)
def escena(clip, s): return par(segundo(clip, s), 'suelta' if clip == 'suelta' else 'muerde')
def corrido(clip, s):
    """Lo que en el juego avanza el infectado de verdad, en pixeles: al llegar y al salir empujado. El servidor lo mueve por la misma curva (agarre_regla.js), asi que el clip no lo lleva."""
    return -6.5 * (1 - suave(s / ENTRA)) if clip == 'agarra' else -6.5 * suave(s / FIN / .3) if clip == 'suelta' else 0.
SEGUNDOS = dict(agarra=DURA, muerde=FIN, suelta=FIN)


def para_anim():
    def hace(n):
        def f(_, t): (r, p), _v = escena(n, t * SEGUNDOS[n]); return r, (p - [0, 0, corrido(n, t * SEGUNDOS[n])]) * ESCALA
        return f
    return {n: (hace(n), int(round(d * 30)) + 1, False, d, 0) for n, d in SEGUNDOS.items()}
