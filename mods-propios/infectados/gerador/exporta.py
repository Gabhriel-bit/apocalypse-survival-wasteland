"""Escribe infectados.bin e infectados.png para el mod: personas de cajas, munones y animaciones. Lo llama gera.py. Liviano: solo numpy, sin Blender."""
import os, struct, sys, types, numpy as np
from PIL import Image
import cuerpo as C
from pincel import *

AQUI = os.path.dirname(os.path.abspath(__file__)); ATLAS = 512; ANCHO = None   # ANCHO: si no es cuadrada
PIEZA = dict(pelvis=0, spine=0, chest=0, neck=1, head=1, uarm_l=2, farm_l=3, hand_l=3, uarm_r=4, farm_r=5, hand_r=5, thigh_l=6, calf_l=7, foot_l=7, thigh_r=8, calf_r=9, foot_r=9)
CAPA = dict(piel=0, sup=1, inf=2, zapato=3, pelo=4, casco=5, chaleco=6, brillo=7)


def pierna_ik(J, l, Mp, pie, giro=0., punta=0., hacia=(0, 0, 1)):
    """Cadera y rodilla para que el tobillo llegue a `pie`."""
    a, b, c = J['thigh_' + l], J['calf_' + l], J['foot_' + l]; Rp = Mp[:3, :3]; h = Rp @ a + Mp[:3, 3]; L1, L2 = np.linalg.norm(b - a), np.linalg.norm(c - b); d = np.asarray(pie, float) - h; D = min(np.linalg.norm(d), (L1 + L2) * .998); u = d / np.linalg.norm(d)
    k = np.asarray(hacia, float); k = k - u * (k @ u); k /= np.linalg.norm(k); ca = (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D); rod = h + u * L1 * ca + k * L1 * np.sqrt(max(0, 1 - ca * ca)); fin = h + u * D
    def base(x, k): y = -x / np.linalg.norm(x); z = k - y * (k @ y); z /= np.linalg.norm(z); return np.stack([np.cross(y, z), y, z], 1)
    f0 = np.array([0, 0, 1.]); R1 = base(rod - h, k) @ base(b - a, f0).T; R2 = base(fin - rod, k) @ base(c - b, f0).T; return {'thigh_' + l: Rp.T @ R1, 'calf_' + l: R1.T @ R2, 'foot_' + l: R2.T @ C.euler(punta, giro, 0)}


def rot(eje, g):
    e = np.asarray(eje, float); e = e / np.linalg.norm(e); a = np.radians(g); K = np.array([[0, -e[2], e[1]], [e[2], 0, -e[0]], [-e[1], e[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K


def clips():
    """Las animaciones ya escritas para el cuerpo anterior, con las medidas de este. No carga Blender: `malla` se reemplaza por lo unico que usan."""
    m = types.ModuleType('malla'); m.euler, m.huesos, m.pierna_ik, m.NOMBRES, m.rot = C.euler, C.huesos, pierna_ik, C.NOMBRES, rot; sys.modules['malla'] = m; import anim; return anim.CLIPS


def quat(R):
    t = np.trace(R)
    if t > 0: s = np.sqrt(t + 1) * 2; q = [(R[2, 1] - R[1, 2]) / s, (R[0, 2] - R[2, 0]) / s, (R[1, 0] - R[0, 1]) / s, s / 4]
    else:
        i = int(np.argmax(np.diag(R))); j, k = (i + 1) % 3, (i + 2) % 3; s = np.sqrt(max(1e-9, 1 + R[i, i] - R[j, j] - R[k, k])) * 2; q = [0] * 4; q[i] = s / 4; q[j] = (R[j, i] + R[i, j]) / s; q[k] = (R[k, i] + R[i, k]) / s; q[3] = (R[k, j] - R[j, k]) / s
    return np.array(q) / np.linalg.norm(q)
def s(t): b = t.encode(); return struct.pack('>H', len(b)) + b


def escribe(f, m, cual, x0, y0, t):
    """cual: indices de las caras. Vertices propios de esas caras."""
    us = [i for k in cual for i in m['caras'][k][0]]; r = {o: n for n, o in enumerate(us)}; f.write(struct.pack('>2i', len(us), len(cual)))
    for i in us: o = np.argsort(-m['w'][i], kind='stable'); a, b = int(o[0]), int(o[1]); f.write(struct.pack('>3f2Bf', *m['v'][i], a, b, m['w'][i][a]))
    for k in cual:
        F, U = m['caras'][k]; p = m['v'][F]; n = np.cross(p[1] - p[0], p[2] - p[0]); n /= np.linalg.norm(n); h = m['hueso'][k]
        for i, u in zip(F, U): f.write(struct.pack('>H2f', r[i], (x0 + np.clip(m['uv'][u][0], .0005, .9995) * t) / (ANCHO or ATLAS), (y0 + (1 - np.clip(m['uv'][u][1], .0005, .9995)) * t) / ATLAS))
        f.write(struct.pack('>3f2B', *n, C.NOMBRES.index(h), PIEZA[h]))


def con_hueso(R, par):
    m, im = par; h = {c.parte: c.hueso for c, _ in R}; m['hueso'] = [h[p] for p in m['parte']]; return m, im


def manchas():
    """Cuatro manchas de sangre para el piso, a 16 pixeles por bloque."""
    im = np.zeros((32, 32, 4))
    for k in range(4):
        y, x = np.mgrid[0:16, 0:16]; P = np.stack([x, y, x * 0 + 40 * k], -1).astype(float); d = np.hypot(x - 7.5, y - 7.5) / 7.5 + 1.1 * (ruido(P, 3.3, 80) - .5); m = (d < .62) | (bloque(P, 1., 81) > .93) & (d < .95); a, b = k // 2 * 16, k % 2 * 16; im[a:a + 16, b:b + 16, :3] = tono(SECA, P, 'frente', 82); im[a:a + 16, b:b + 16, 3] = m
    return im


def main(sal, personas, cortes):
    """personas: nombre, oficio, rigida, cerca=(malla, textura), lejos=(malla, textura) o None. cortes: zombi.munones()"""
    os.makedirs(sal, exist_ok=True)
    def tapa(R): R = [(c._replace(parte=str(i)), f) for i, (c, f) in enumerate(R)]; return con_hueso(R, C.arma([c for c, _ in R], lambda p, cara, w, h: R[int(p)][1](C.puntos(R[int(p)][0], cara, w, h), cara), 16))
    cor = {k: [tapa(R) for R in v] for k, v in cortes.items()}; ims = {'mancha': manchas()}; ims.update({('c', k, i): q[1] for k, v in cor.items() for i, q in enumerate(v)})
    for p in personas:
        for n in ('cerca', 'lejos'):
            if p[n]: ims[p['nombre'], n] = p[n][1]
    x = y = alto = 0; L = {}; hoja = np.zeros((ATLAS, ANCHO or ATLAS, 4))
    for k in sorted(ims, key=lambda k: -len(ims[k])):
        t = len(ims[k])
        if x + t > (ANCHO or ATLAS): x = 0; y += alto; alto = 0
        L[k] = (x, y, t); hoja[y:y + t, x:x + t] = ims[k]; x += t; alto = max(alto, t)
    assert y + alto <= ATLAS, 'no alcanza el atlas'; J = C.juntas(); cl = clips()
    with open(sal + '/infectados.bin', 'wb') as f:
        f.write(b'INF2' + struct.pack('>B', 17))
        for i, n in enumerate(C.NOMBRES): f.write(s(n) + struct.pack('>b3f', C.PADRE[i], *J[n]))
        f.write(struct.pack('>H', len(cl)))
        for n, (fn, qd, bucle, dur, dist) in cl.items():
            f.write(s(n) + struct.pack('>H?2f', qd, bucle, dur, dist))
            for k in range(qd):
                rot, raiz = fn(J, k / (qd if bucle else qd - 1)); f.write(struct.pack('>3f', *raiz)); [f.write(struct.pack('>4f', *quat(np.asarray(rot.get(h, np.eye(3)))))) for h in C.NOMBRES]
        a, b, t = L['mancha']; f.write(struct.pack('>4f', a / (ANCHO or ATLAS), b / ATLAS, t / (ANCHO or ATLAS), t / ATLAS)); f.write(struct.pack('>H', len(personas)))
        for p in personas:
            f.write(s(p['nombre']) + s(p['oficio']) + struct.pack('>2B', 4 if p.get('rigida') else p.get('tinta', 0), 1)); f.write(struct.pack('>51f', *np.array([p.get('junta', J)[h] for h in C.NOMBRES]).ravel())); f.write(struct.pack('>B', 5)); cu = []
            for l in range(5):
                q = 'lejos' if l > 2 and p['lejos'] else 'cerca'; m = p[q][0]; m['hueso'] = m.get('hueso') or [C.NOMBRES[int(np.argmax(m['w'][F[0]]))] for F, _ in m['caras']]; g = {}
                for k in range(len(m['caras'])):
                    if m['nivel'][k] >= l: g.setdefault(CAPA.get(m['capa'][k], 7), []).append(k)
                f.write(struct.pack('>B', len(g))); [(f.write(struct.pack('>B', c)), escribe(f, m, v, *L[p['nombre'], q])) for c, v in sorted(g.items())]; cu.append(sum(map(len, g.values())))
            for k in range(1, 10):
                for i in (0, 1): m = cor[k][i][0]; escribe(f, m, range(len(m['caras'])), *L['c', k, i])
            print(p['nombre'], 'caras por nivel', cu)
    Image.fromarray((hoja.clip(0, 1) * 255 + .5).astype('uint8')).save(sal + '/infectados.png'); print('bin', os.path.getsize(sal + '/infectados.bin') // 1024, 'KB, png', os.path.getsize(sal + '/infectados.png') // 1024, 'KB')
