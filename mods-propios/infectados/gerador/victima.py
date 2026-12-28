"""La victima del agarre con el cuerpo del jugador, que tiene brazos y piernas de una pieza: escribe pack/kubejs/assets/apocalypse/player_animation/agarre.json.

    python mods-propios/infectados/gerador/victima.py

Las manos y las suelas van adonde las pone agarre.py; de ahi salen los giros. Los nombres con _m son los mismos en espejo, para cuando el infectado es de los zurdos."""
import json, math, pathlib, numpy as np
import agarre as A, cuerpo as C
F = np.diag([1., -1, -1]); HOMBRO = dict(r=np.array([-5., 2, 0]), l=np.array([5., 2, 0])); CADERA = dict(r=np.array([-1.9, 12, 0]), l=np.array([1.9, 12, 0])); PALMA = dict(r=np.array([-1., 9.5, 0]), l=np.array([1., 9.5, 0])); PARTE = dict(r='right', l='left')
def modelo(p): return F @ (np.asarray(p, float) - [0, 24, 0])                       # de Y arriba y frente +Z al modelo del jugador: Y abajo y frente -Z
def rx(a): c, s = math.cos(a), math.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def ry(a): c, s = math.cos(a), math.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def rz(a): c, s = math.cos(a), math.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.]])
def grados(R): return np.degrees([math.atan2(R[2, 1], R[2, 2]), -math.asin(max(-1, min(1, R[2, 0]))), math.atan2(R[1, 0], R[0, 0])])
def eje(y, z): y = y / np.linalg.norm(y); z = z - y * (z @ y); z = z / np.linalg.norm(z); return np.stack([np.cross(y, z), y, z], 1)


def pose(clip, s):
    """{parte: (giro 3x3, punto de giro)} en el modelo del jugador."""
    _, (r, p) = A.escena(clip, s); M = C.huesos(A.J, r, p); P = lambda h, q: modelo(A.punto(M, h, q)); g = lambda h: F @ M[A.I(h)][:3, :3] @ F
    cuello, cadera = P('chest', (0, 24, 0)), P('pelvis', (0, 12, 0)); T = eje(cadera - cuello, (g('chest') + g('pelvis'))[:, 2]); cuello = cadera - T @ [0, 12., 0]; o = dict(torso=(T, cuello), head=(g('head'), cuello))
    for l in 'rl':
        mano = P('farm_' + l, A.J['punta_' + l]); h = cuello + T @ HOMBRO[l]; v = T.T @ (mano - h); v = v / np.linalg.norm(v); w = PALMA[l] / np.linalg.norm(PALMA[l]); b = math.asin(max(-1, min(1, -v[0]))) - math.asin(-w[0]); Q = T @ rx(math.atan2(v[2], v[1])) @ rz(b); d = mano - Q @ PALMA[l] - h; k = np.linalg.norm(d); o[PARTE[l] + '_arm'] = (Q, h + d * min(1, 2.5 / max(k, 1e-9)))   # lo que falta lo pone el hombro
        S = M[A.I('foot_' + l)]; f = np.array([2. if l == 'l' else -2., 0, 0]); suela = P('foot_' + l, f); h = cuello + T @ CADERA[l]; R = eje(suela - h, np.array([0, 0, 1.]) @ np.diag([1, 1, 1]) + 0 * h); R = R @ ry(math.radians(8 if l == 'l' else -14) * 1.); o[PARTE[l] + '_leg'] = (R, suela - R @ [0, 12., 0])
    return o
REPOSO = dict(torso=np.zeros(3), head=np.zeros(3), right_arm=HOMBRO['r'], left_arm=HOMBRO['l'], right_leg=CADERA['r'], left_leg=CADERA['l'])


def clip(n, espejo=False, sostiene=10):
    """Una clave por tick. Al final se queda en la ultima pose medio segundo, por si el aviso del servidor tarda."""
    T = round(A.SEGUNDOS[n] * 20); Q = [pose(n, t / 20) for t in range(T + 1)]; B = {}
    for h in Q[0]:
        de = h if not espejo else h.replace('right', '#').replace('left', 'right').replace('#', 'left'); g = np.degrees(np.unwrap(np.radians([grados(q[de][0]) for q in Q]), axis=0)); p = np.array([q[de][1] - REPOSO[de] for q in Q]) * [1, -1, 1]
        for k in range(1, len(g)): a = g[k]; o = np.array([a[0] + 180, 180 - a[1], a[2] + 180]); c = [x + 360 * np.round((g[k - 1] - x) / 360) for x in (a, o)]; g[k] = min(c, key=lambda x: np.abs(x - g[k - 1]).sum())
        if espejo: g, p = g * [1, -1, -1], p * [-1, 1, 1]
        K = lambda v: {('0.0' if t == 0 else f'{t / 20 + .001:.3f}'): {'vector': [round(float(x), 2) for x in v[min(t, T)]]} for t in [*range(T + 1), T + sostiene]}
        B[h] = dict(rotation=K(g), position=K(p))
    return dict(loop=False, animation_length=round((T + sostiene) / 20 + .001, 3), bones=B)


if __name__ == '__main__':
    f = pathlib.Path(__file__).resolve().parents[3] / 'pack/kubejs/assets/apocalypse/player_animation/agarre.json'; N = dict(agarra='grab', muerde='grab_bite', suelta='grab_loose')
    f.write_text(json.dumps(dict(format_version='1.8.0', animations={v + m: clip(k, bool(m)) for k, v in N.items() for m in ('', '_m')}), separators=(',', ':')) + '\n', encoding='utf-8', newline='\n'); print(f, f.stat().st_size // 1024, 'KB')
