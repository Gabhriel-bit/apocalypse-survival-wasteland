"""Marcha de los infectados. Una sola formula para el juego y las escenas: dada la velocidad salen largo de paso, apoyo, peso y postura.
Regla: el pie apoyado queda quieto en el piso, asi que por ciclo se avanza exactamente `largo(v)` metros. v en metros por segundo."""
import numpy as np
from malla import euler as e, huesos, pierna_ik
C = lambda t, f=0., k=1: np.cos(2 * np.pi * k * (t - f))
VELS = dict(arrastra=.45, camina=1.0, corre=2.3)          # las tres marchas que se guardan; el juego mezcla entre vecinas


def largo(v): return .50 + .45 * v ** .9                   # metros por ciclo (dos pasos)
def apoyo(v): return float(np.clip(.68 - .13 * v, .36, .66))   # parte del ciclo con el pie en el piso
COJERA = .06; DESFASE = .53                                # la pierna mala apoya menos tiempo y llega tarde


def pie(u, d, L, alza, th):
    """u: fase del pie (0 = toca el piso). Devuelve z del pie, altura e inclinacion (+ = talon arriba)."""
    a, b = .47 * L * d, -.53 * L * d
    if u < d: return a - L * u, 0., -14 * max(0, 1 - u / (.16 * d))
    s = (u - d) / (1 - d); q = s ** 3 * (10 - 15 * s + 6 * s * s)      # en el mundo sale quieto y llega quieto
    return b + L * q - L * (1 - d) * s, alza * np.sin(np.pi * s ** .85) ** .8, th * (1 - s) ** 1.5 * (1 - s ** 6) - 14 * s ** 3


def pierna(J, l, M, z, y, inc, giro, hacia, x):
    """Apoya la planta en (x, y, z). Si la pierna no llega, levanta el talon girando sobre la punta."""
    j = J['foot_' + l]; bola = np.array([0, -j[1] + .012, .115]); a, b, c = J['thigh_' + l], J['calf_' + l], j; h = M[:3, :3] @ a + M[:3, 3]; R = np.linalg.norm(b - a) + np.linalg.norm(c - b); g = np.radians(giro); G = np.array([[np.cos(g), 0, np.sin(g)], [0, 1, 0], [-np.sin(g), 0, np.cos(g)]])
    for th in np.arange(max(inc, 0), 71, 2.) if inc >= 0 else [inc]:
        k = np.radians(th); P = np.array([[1, 0, 0], [0, np.cos(k), -np.sin(k)], [0, np.sin(k), np.cos(k)]]); piv = bola if th >= 0 else np.array([0, -j[1] + .012, -.045]); t = np.array([j[0] + x, j[1] + y, j[2] + z]) + G @ (piv - P @ piv)
        if np.linalg.norm(t - h) < R * .985: break
    return pierna_ik(J, l, M, t, giro, th, hacia)


def marcha(v):
    L, dl = largo(v), apoyo(v); dr = dl - COJERA; s = float(np.clip((v - .45) / 1.85, 0, 1)); m = lambda a, b: a + (b - a) * s; ml, mr = dl / 2, DESFASE + dr / 2
    def f(J, t):
        pl, pr = t % 1, (t - DESFASE) % 1; zl, yl, il = pie(pl, dl, L, m(.085, .17), m(28, 55)); zr, yr, ir = pie(pr, dr, L, m(.055, .13), m(20, 45))
        izq, der = C(t, ml), C(t, mr); peso = izq if izq > 0 else -max(0, der)
        raiz = np.array([m(.050, .022) * peso, -m(.050, .088) + m(.020, -.030) * C(t, (ml + mr - .5) / 2, 2) - m(.030, .018) * max(0, der) ** 2, m(.012, .02) * C(t, .1, 2)])
        ca, br = C(t), m(1, .8)                                                    # ca = 1: pie izquierdo adelante
        r = dict(pelvis=e(m(6, 10), -m(7, 11) * ca, m(4, 3) * peso), spine=e(m(9, 13) + 2 * C(t, ml, 2), m(5, 8) * ca, -m(5, 3) * peso - 2), chest=e(m(12, 14) + 2 * C(t, ml + .06, 2), m(7, 11) * ca, -m(4, 3) * peso + 2), neck=e(m(6, 4) + 2 * C(t, ml + .1, 2), -m(3, 5) * ca - 3, 4 + 2 * peso), head=e(m(-20, -32) + 3 * C(t, ml + .14, 2), -m(2, 5) * ca - 3, 9 - 3 * peso),
            uarm_l=e(m(-6, -66) + m(13, 9) * C(t, .07), m(0, 6), m(8, 3)), farm_l=e(m(-18, -26) - m(7, 8) * C(t, .55)), hand_l=e(m(8, 26) + 8 * C(t, .2)),
            uarm_r=e(m(-16, -48) - m(11, 10) * C(t, .09), m(0, -8), m(-7, -4)), farm_r=e(m(-32, -44) + m(6, 9) * C(t, .5)), hand_r=e(m(22, 34) - 8 * C(t, .22)))
        M = huesos(J, dict(pelvis=r['pelvis']), raiz)[0]
        r.update(pierna(J, 'l', M, zl, yl, il, 8, (.16, 0, 1), m(-.015, -.035))); r.update(pierna(J, 'r', M, zr, yr, ir, -m(26, 14), (-.40, 0, 1), m(.0, .025))); return r, raiz
    return f


CLIPS = {n: (marcha(v), 40, True, largo(v) / v, largo(v)) for n, v in VELS.items()}
