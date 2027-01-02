"""Animaciones propias, escritas a mano. Cada clip: f(J, t en 0..1) -> (rotaciones, raiz). Los pies se apoyan con IK."""
import numpy as np
from malla import euler as e, huesos, pierna_ik, NOMBRES
S = lambda t, f=0., k=1: np.sin(2 * np.pi * (k * t + f))


def apoyo(t, z0, z1, alza, vuelo):
    """Pie en ciclo: apoyado va de z0 a z1 (recto, sin patinar); en `vuelo` vuelve adelante y sube."""
    t %= 1
    if t >= vuelo: u = (t - vuelo) / (1 - vuelo); return z0 + (z1 - z0) * u, 0., 0.
    u = t / vuelo; s = u * u * (3 - 2 * u); return z1 + (z0 - z1) * s, alza * np.sin(np.pi * u) ** .8, u


def arrastra(J, t, paso=.62):
    """Camina arrastrando la pierna derecha herida. `paso` = metros por ciclo."""
    vl, vr = .40, .46; dl, dr = paso * (1 - vl), paso * (1 - vr)
    zl, yl, ul = apoyo(t, .20, .20 - dl, .075, vl); zr, yr, ur = apoyo(t + .47, -.02, -.02 - dr, .016, vr)
    cae = max(0, S(t, -.02)); lado = -S(t, .06)                       # se vence hacia la pierna mala
    raiz = np.array([.034 * lado, -.045 - .030 * cae, .03 * S(t, .1, 1)])
    r = dict(pelvis=e(7 + 3 * S(t, .2, 2), 7 * S(t, .55), -5 * lado), spine=e(13 + 3 * S(t, .1), -5 * S(t, .5), 7 + 4 * lado), chest=e(17 + 4 * S(t, .02), -7 * S(t, .48) + 5, 3 + 3 * lado), neck=e(12 + 3 * S(t, .92), -7, -8 + 3 * S(t, .9)), head=e(-46 + 5 * S(t, .82), -8 + 5 * S(t, .7), -17 - 6 * S(t, .8)),
        uarm_l=e(-6 + 13 * S(t, .42), 0, 9 + 2 * lado), farm_l=e(-14 - 9 * max(0, S(t, .30))), hand_l=e(10 + 12 * S(t, .22)), uarm_r=e(-50 + 6 * S(t, .1), 12, 2 + 3 * S(t, .3)), farm_r=e(-38 + 8 * S(t, .95), 0, 8), hand_r=e(32 + 10 * S(t, .75)))
    M = huesos(J, dict(pelvis=r['pelvis']), raiz)[0]; tl, tr = J['foot_l'], J['foot_r']
    pl = 22 * np.sin(np.pi * ul) * (1 if ul < .55 else .2) + (-12 * max(0, ul - .55) / .45 if ul else 0) + (16 * max(0, (.20 - dl * .72 - zl) / (dl * .28)) if not ul else 16 * (1 - min(1, ul / .3)))
    r.update(pierna_ik(J, 'l', M, [tl[0] + .01, tl[1] + yl + .045 * max(0, (pl - 6) / 22), tl[2] + zl], 9, pl, (.15, 0, 1)))
    r.update(pierna_ik(J, 'r', M, [tr[0] - .045, tr[1] + yr + .006, tr[2] + zr], -48, 3 + 9 * np.sin(np.pi * ur), (-.75, 0, 1)))
    return r, raiz


def mezcla(a, b, t):
    """Interpola dos poses {hueso: matriz} (t 0..1) por eje y angulo."""
    r = {}
    for h in set(a) | set(b):
        A, B = a.get(h, np.eye(3)), b.get(h, np.eye(3)); D = A.T @ B; an = np.arccos(np.clip((np.trace(D) - 1) / 2, -1, 1)); ej = np.array([D[2, 1] - D[1, 2], D[0, 2] - D[2, 0], D[1, 0] - D[0, 1]]); n = np.linalg.norm(ej)
        if n < 1e-7: r[h] = A if an < 1 else B; continue
        from malla import rot; r[h] = A @ rot(ej, np.degrees(an) * t)
    return r


def pistas(ps):
    """ps = [(t, pose, raiz)]: clip por poses clave con suavizado."""
    def f(J, t):
        for (t0, a, ra), (t1, b, rb) in zip(ps, ps[1:]):
            if t <= t1: u = np.clip((t - t0) / (t1 - t0), 0, 1); u = u * u * (3 - 2 * u); return mezcla(a, b, u), np.array(ra) * (1 - u) + np.array(rb) * u
        return ps[-1][1], np.array(ps[-1][2], float)
    return f


TORSO = dict(spine=e(13, 0, 7), chest=e(17, 5, 3), neck=e(12, -7, -8), head=e(-42, -8, -17), uarm_l=e(-6, 0, 9), farm_l=e(-14), hand_l=e(10), uarm_r=e(-50, 12, 2), farm_r=e(-38, 0, 8), hand_r=e(32))


def quieto(J, t):
    """Respira y se balancea, sin despegar los pies."""
    raiz = np.array([.018 * S(t), -.045 + .006 * S(t, .1, 2), .012 * S(t, .3)]); r = dict(TORSO, pelvis=e(7 + 1.5 * S(t, .2), 0, -3 * S(t)), spine=e(13 + 2 * S(t, .1, 2), 2 * S(t, .4), 7 + 2 * S(t, .1)), chest=e(17 + 2 * S(t, .15, 2), 5 + 3 * S(t, .5), 3), neck=e(14 + 3 * S(t, .6), -7, -8), head=e(-42 + 5 * S(t, .7), -8 + 9 * S(t, .3), -17 + 5 * S(t, .9)),
        uarm_l=e(-6 + 3 * S(t, .3), 0, 9), farm_l=e(-14 + 3 * S(t, .5)), uarm_r=e(-38 + 5 * S(t, .2), 12, 2), farm_r=e(-38 + 5 * S(t, .4), 0, 8), hand_r=e(32 + 8 * S(t, .8, 2)))
    M = huesos(J, dict(pelvis=r['pelvis']), raiz)[0]; tl, tr = J['foot_l'], J['foot_r']
    r.update(pierna_ik(J, 'l', M, [tl[0] + .02, tl[1], tl[2] + .09], 12, 0, (.15, 0, 1))); r.update(pierna_ik(J, 'r', M, [tr[0] - .05, tr[1], tr[2] - .11], -40, 0, (-.7, 0, 1))); return r, raiz


# ---- golpes y caidas: solo el torso (las piernas siguen con la caminata) salvo las caidas
ATAQUE = pistas([(0, TORSO, (0, 0, 0)), (.30, dict(TORSO, spine=e(0, -8, 4), chest=e(-4, -14, 0), neck=e(2, 4, 0), head=e(-20, 6, -6), uarm_l=e(-95, -10, 14), farm_l=e(-62), hand_l=e(-28), uarm_r=e(-120, 14, -8), farm_r=e(-55), hand_r=e(-24)), (0, .01, -.05)),
    (.52, dict(TORSO, spine=e(28, 10, 4), chest=e(30, 16, 0), neck=e(20, -4, 0), head=e(-46, -6, -4), uarm_l=e(-84, 14, 2), farm_l=e(-16), hand_l=e(34), uarm_r=e(-92, -12, 4), farm_r=e(-12), hand_r=e(38)), (0, -.05, .12)), (.70, dict(TORSO, spine=e(26, 6, 6), chest=e(26, 8, 2), uarm_l=e(-50, 16, 4), farm_l=e(-52), uarm_r=e(-62, -10, 4), farm_r=e(-50)), (0, -.04, .08)), (1, TORSO, (0, 0, 0))])
Z = {}
GOLPE_CABEZA = pistas([(0, Z, (0, 0, 0)), (.25, dict(neck=e(-22, 18, 8), head=e(-34, 26, 12), chest=e(-10, 8, 2)), (0, 0, -.03)), (1, Z, (0, 0, 0))])
GOLPE_TORSO = pistas([(0, Z, (0, 0, 0)), (.22, dict(spine=e(-16, 0, 0), chest=e(-14, 6, 4), head=e(16), uarm_l=e(-24, 0, 14), uarm_r=e(-14, 0, -14)), (0, -.02, -.06)), (1, Z, (0, 0, 0))])
GOLPE_IZQ = pistas([(0, Z, (0, 0, 0)), (.22, dict(spine=e(0, 16, -6), chest=e(-4, 26, -8), uarm_l=e(38, 0, 16), farm_l=e(-20)), (0, 0, -.03)), (1, Z, (0, 0, 0))])
GOLPE_DER = pistas([(0, Z, (0, 0, 0)), (.22, dict(spine=e(0, -16, 6), chest=e(-4, -26, 8), uarm_r=e(48, 0, -16), farm_r=e(-20)), (0, 0, -.03)), (1, Z, (0, 0, 0))])
GOLPE_PIERNA = pistas([(0, Z, (0, 0, 0)), (.30, dict(spine=e(18, 4, 0), chest=e(10), head=e(-14)), (0, -.13, .05)), (1, Z, (0, 0, 0))])
_de_pie = dict(TORSO, pelvis=e(7), thigh_l=e(-16, 6, 3), calf_l=e(24), foot_l=e(-10), thigh_r=e(4, -20, 0), calf_r=e(16), foot_r=e(-10, -16))
_rodillas = dict(TORSO, pelvis=e(10, 0, 4), spine=e(20, 0, 8), chest=e(24), neck=e(20), head=e(6, 0, -14), uarm_l=e(-4, 0, 10), uarm_r=e(-12, 0, -8), farm_r=e(-20), thigh_l=e(-34, 6, 4), calf_l=e(112), foot_l=e(40), thigh_r=e(-20, -8, -4), calf_r=e(104), foot_r=e(44))
_boca_abajo = dict(pelvis=e(88, 0, 6), spine=e(4, 0, 6), chest=e(2, 8, 6), neck=e(-4, 30, 0), head=e(-6, 44, 0), uarm_l=e(-150, 0, 26), farm_l=e(-34), hand_l=e(0), uarm_r=e(-20, 0, -26), farm_r=e(-14), hand_r=e(10), thigh_l=e(-6, 14, 6), calf_l=e(10), foot_l=e(52), thigh_r=e(-24, -24, -10), calf_r=e(46), foot_r=e(46))
_boca_arriba = dict(pelvis=e(-86, 0, -4), spine=e(-4, 0, 4), chest=e(-6, -6, 0), neck=e(-6, 14, 4), head=e(4, 34, 6), uarm_l=e(6, 0, 52), farm_l=e(-30), hand_l=e(16), uarm_r=e(-10, 0, -74), farm_r=e(-46), hand_r=e(20), thigh_l=e(-6, 20, 10), calf_l=e(18), foot_l=e(24), thigh_r=e(-28, -26, -10), calf_r=e(50), foot_r=e(20))
MUERE_FRENTE = pistas([(0, _de_pie, (0, -.04, 0)), (.42, _rodillas, (0, -.46, .02)), (.80, dict(_boca_abajo, pelvis=e(82, 0, 6)), (0, -.80, .30)), (.90, dict(_boca_abajo, pelvis=e(85, 0, 6), chest=e(-6, 8, 6)), (0, -.775, .32)), (1, _boca_abajo, (0, -.81, .32))])
MUERE_ATRAS = pistas([(0, _de_pie, (0, -.04, 0)), (.18, dict(_de_pie, spine=e(-22), chest=e(-26, 10, 0), neck=e(-20), head=e(-24), uarm_l=e(-60, 0, 40), uarm_r=e(-70, 0, -40)), (0, -.06, -.10)), (.70, dict(_boca_arriba, pelvis=e(-74), uarm_l=e(-60, 0, 60), uarm_r=e(-70, 0, -60), thigh_l=e(-40, 12, 6), calf_l=e(40)), (0, -.72, -.52)), (.84, dict(_boca_arriba, pelvis=e(-82), thigh_l=e(-26, 12, 6)), (0, -.79, -.56)), (1, _boca_arriba, (0, -.80, -.56))])


def gatea(J, t):
    """Sin piernas: pecho al piso, un brazo tira y el otro busca. El tronco se retuerce."""
    s = S(t); c = S(t, .25); raiz = np.array([.03 * s, -.79 + .012 * abs(c), -.35 + .05 * S(t, .1, 2)])
    b = lambda x: (e(-158 + 34 * x, 0, 0), e(-22 - 48 * max(0, -x)), e(30 + 14 * x)); ul, fl, hl = b(s); ur, fr, hr = b(-s)
    return dict(pelvis=e(84, 5 * s, 9 * s), spine=e(-7, 0, -9 * s), chest=e(-15 + 4 * S(t, .1, 2), 0, -9 * s), neck=e(-26, 6 * c, 0), head=e(-36 + 5 * S(t, .2, 2), 8 * c, 8 * s), uarm_l=ul @ e(0, 0, 18), farm_l=fl, hand_l=hl, uarm_r=ur @ e(0, 0, -18), farm_r=fr, hand_r=hr,
        thigh_l=e(-2, 12, 8 - 5 * s), calf_l=e(12 + 5 * c), foot_l=e(50), thigh_r=e(-10, -14, -9 - 5 * s), calf_r=e(24 - 5 * c), foot_r=e(46)), raiz


_g = lambda a, b, c, d, gi: dict(TORSO, spine=e(8 + 8 * (a + c < 1), gi, 0), chest=e(12, gi * 1.4, 0), neck=e(4, 0, 0), head=e(-24, -gi, 0), uarm_l=e(-150 + 62 * a, 0, 10), farm_l=e(-52 + 30 * a), hand_l=e(-20 + 40 * a), uarm_r=e(-150 + 62 * c, 0, -10), farm_r=e(-52 + 30 * c), hand_r=e(-20 + 40 * c))
GOLPEA = pistas([(0, _g(1, 0, 0, 0, 7), (0, 0, .05)), (.32, _g(.35, 0, 0, 0, 2), (0, .01, 0)), (.46, _g(0, 0, 1, 0, -7), (0, -.01, .06)), (.80, _g(0, 0, .35, 0, -2), (0, .01, 0)), (1, _g(1, 0, 0, 0, 7), (0, 0, .05))])   # contra una puerta, un brazo y el otro


# nombre: (funcion, cuadros, bucle, segundos, metros por ciclo)
CLIPS = dict(quieto=(quieto, 32, True, 4.2, 0), ataque=(ATAQUE, 20, False, .75, 0), golpe_cabeza=(GOLPE_CABEZA, 12, False, .45, 0), golpe_torso=(GOLPE_TORSO, 12, False, .45, 0), golpe_izq=(GOLPE_IZQ, 12, False, .45, 0),
    golpe_der=(GOLPE_DER, 12, False, .45, 0), golpe_pierna=(GOLPE_PIERNA, 12, False, .5, 0), muere_frente=(MUERE_FRENTE, 28, False, 1., 0), muere_atras=(MUERE_ATRAS, 28, False, .9, 0), golpea=(GOLPEA, 28, True, 1.15, 0), gatea=(gatea, 32, True, 1.6, .55))
import marcha as _m
CLIPS.update(_m.CLIPS)
import caidas as _c
CLIPS.update(_c.para_anim())
import agarre as _a
CLIPS.update(_a.para_anim())
