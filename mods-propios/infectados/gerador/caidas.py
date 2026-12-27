"""Las dos caidas del infectado y los cinco golpes que recibe, escritos de nuevo. Mismo formato que anim.py del generador: pose clave = giros por hueso en grados (x adelante, y, z costado).
Se diferencia en que entre clave y clave la velocidad no se frena (Catmull-Rom sobre los cuaterniones). La altura y el apoyo los pone Tumba.java.
python caidas.py ENTRADA.bin SALIDA.bin  cambia solo esos clips dentro de infectados.bin."""
import struct, sys
import numpy as np


def euler(x=0, y=0, z=0):
    (a, b), (c, d), (e, f) = [(np.cos(np.radians(k)), np.sin(np.radians(k))) for k in (x, y, z)]
    return np.array([[c, 0, d], [0, 1, 0], [-d, 0, c]]) @ np.array([[1, 0, 0], [0, a, -b], [0, b, a]]) @ np.array([[e, -f, 0], [f, e, 0], [0, 0, 1.]])
def quat(R):
    w = np.sqrt(max(0, 1 + np.trace(R))) / 2; x, y, z = [np.sqrt(max(0, 1 + 2 * R[i, i] - np.trace(R))) / 2 for i in range(3)]; return np.array([np.copysign(x, R[2, 1] - R[1, 2]), np.copysign(y, R[0, 2] - R[2, 0]), np.copysign(z, R[1, 0] - R[0, 1]), w])


# ------- hacia atras: el golpe lo dobla, se le van las rodillas, cae sentado, sigue de espaldas y la cabeza llega ultima
ATRAS = [
 (0,   dict(pelvis=(5, 0, 0), spine=(8, 0, 3), chest=(8, 3, 2), neck=(8, -4, -4), head=(-14, -4, -8), uarm_l=(-8, 0, 9), farm_l=(-16,), uarm_r=(-30, 8, -2), farm_r=(-30,), thigh_l=(-14, 6, 3), calf_l=(22,), foot_l=(-10,), thigh_r=(2, -20, 0), calf_r=(16,), foot_r=(-10, -16))),
 (.13, dict(pelvis=(2, 4, 0), spine=(-10, 5, 2), chest=(-14, 9, 0), neck=(14, 0, -4), head=(8, 0, -6), uarm_l=(-26, 0, 28), farm_l=(-34,), uarm_r=(-36, 0, -28), farm_r=(-44,), thigh_l=(-20, 6, 3), calf_l=(30,), foot_l=(-12,), thigh_r=(-4, -20, 0), calf_r=(26,), foot_r=(-16, -16))),
 (.34, dict(pelvis=(-14, 4, 0), spine=(-8, 4, 2), chest=(-10, 6, 2), neck=(-2, 4, 0), head=(-8, 8, 0), uarm_l=(-44, 0, 50), farm_l=(-40,), uarm_r=(-46, 0, -52), farm_r=(-46,), thigh_l=(-36, 10, 5), calf_l=(62,), foot_l=(-14,), thigh_r=(-22, -20, -4), calf_r=(56,), foot_r=(-22, -14))),
 (.54, dict(pelvis=(-42, 2, -2), spine=(4, 2, 2), chest=(6, 2, 2), neck=(12, 6, 2), head=(8, 10, 2), uarm_l=(-46, 0, 62), farm_l=(-34,), uarm_r=(-48, 0, -88), farm_r=(-22.8,), thigh_l=(-46, 14, 7), calf_l=(66,), foot_l=(6,), thigh_r=(-40, -22, -8), calf_r=(74,), foot_r=(0, -10))),
 (.70, dict(pelvis=(-74, 0, -4), spine=(2, 0, 3), chest=(2, -2, 2), neck=(14, 8, 3), head=(8, 14, 4), uarm_l=(-34, 0, 64), farm_l=(-26,), uarm_r=(-36, 0, -92), farm_r=(-20.4,), thigh_l=(-34, 18, 9), calf_l=(44,), foot_l=(18,), thigh_r=(-46, -24, -10), calf_r=(66,), foot_r=(14, -4))),
 (.80, dict(pelvis=(-86, 0, -4), spine=(-3, 0, 4), chest=(-6, -5, 1), neck=(-2, 11, 4), head=(-4, 22, 5), uarm_l=(-14, 0, 58), farm_l=(-24,), uarm_r=(-14, 0, -80), farm_r=(-22.8,), thigh_l=(-20, 20, 10), calf_l=(30,), foot_l=(24,), thigh_r=(-38, -26, -10), calf_r=(56,), foot_r=(20,))),
 (.90, dict(pelvis=(-85, 0, -4), spine=(-3, 0, 4), chest=(-4, -6, 0), neck=(-5, 14, 4), head=(4, 32, 6), uarm_l=(4, 0, 48), farm_l=(-32,), uarm_r=(-4, 0, -70), farm_r=(-27.6,), thigh_l=(-8, 21, 10), calf_l=(20,), foot_l=(24,), thigh_r=(-29, -26, -10), calf_r=(50,), foot_r=(20,))),
 (1,   dict(pelvis=(-86, 0, -4), spine=(-4, 0, 4), chest=(-6, -6, 0), neck=(-6, 14, 4), head=(4, 34, 6), uarm_l=(6, 0, 46), farm_l=(-30,), uarm_r=(-4, 0, -70), farm_r=(-27.6,), thigh_l=(-6, 20, 10), calf_l=(18,), foot_l=(24,), thigh_r=(-28, -26, -10), calf_r=(50,), foot_r=(20,)))]
# ------- hacia adelante: se le doblan las rodillas, las clava en el piso, el tronco sigue solo y cae de cara, con los brazos sueltos
FRENTE = [
 (0,   dict(pelvis=(5, 0, 0), spine=(8, 0, 3), chest=(8, 3, 2), neck=(8, -4, -4), head=(-14, -4, -8), uarm_l=(-8, 0, 9), farm_l=(-16,), uarm_r=(-30, 8, -2), farm_r=(-30,), thigh_l=(-14, 6, 3), calf_l=(22,), foot_l=(-10,), thigh_r=(2, -20, 0), calf_r=(16,), foot_r=(-10, -16))),
 (.16, dict(pelvis=(4, 0, 2), spine=(14, 0, 5), chest=(12, 3, 2), neck=(16, 0, -4), head=(2, 0, -10), uarm_l=(-2, 0, 14), farm_l=(-14,), uarm_r=(-14, 0, -12), farm_r=(-22,), thigh_l=(-30, 6, 5), calf_l=(62,), foot_l=(2,), thigh_r=(-14, -10, -5), calf_r=(56,), foot_r=(6, -8))),
 (.34, dict(pelvis=(6, 0, 4), spine=(18, 0, 7), chest=(16, 2, 2), neck=(22, 0, -2), head=(12, 2, -12), uarm_l=(-10, 0, 20), farm_l=(-14,), uarm_r=(-16, 0, -14), farm_r=(-18,), thigh_l=(-22, 6, 9), calf_l=(104,), foot_l=(34,), thigh_r=(-5, -13.5, -7.5), calf_r=(98,), foot_r=(36, -8))),
 (.45, dict(pelvis=(16, 0, 5), spine=(20, 2, 7), chest=(16, 4, 3), neck=(18, 4, 0), head=(8, 8, -8), uarm_l=(-28, 0, 28), farm_l=(-12,), uarm_r=(-28, 0, -18), farm_r=(-16,), thigh_l=(-10, 6, 11), calf_l=(82,), foot_l=(44,), thigh_r=(8, -16, -8), calf_r=(74,), foot_r=(44, -6))),
 (.57, dict(pelvis=(48, 0, 6), spine=(12, 4, 7), chest=(8, 6, 4), neck=(2, 14, 0), head=(-4, 20, -4), uarm_l=(-66, 0, 38), farm_l=(-14,), uarm_r=(-24, 0, -26), farm_r=(-14,), thigh_l=(0, 6, 11), calf_l=(40,), foot_l=(50,), thigh_r=(2, -14, -11), calf_r=(38,), foot_r=(48, -2))),
 (.68, dict(pelvis=(82, 0, 6), spine=(3, 2, 6), chest=(-1, 8, 6), neck=(-10, 24, 0), head=(-10, 34, 0), uarm_l=(-108, 0, 36), farm_l=(-24,), uarm_r=(-14, 0, -28), farm_r=(-14,), thigh_l=(-2, 10, 9), calf_l=(11,), foot_l=(52,), thigh_r=(-10, -16, -12), calf_r=(22,), foot_r=(48,))),
 (.76, dict(pelvis=(88, 0, 6), spine=(3, 0, 6), chest=(1, 8, 6), neck=(-3, 29, 0), head=(-5, 42, 0), uarm_l=(-136, 0, 27), farm_l=(-32,), uarm_r=(-18, 0, -26), farm_r=(-14,), thigh_l=(-6, 14, 6), calf_l=(9,), foot_l=(52,), thigh_r=(-20, -23, -10), calf_r=(30,), foot_r=(46,))),
 (1,   dict(pelvis=(88, 0, 6), spine=(4, 0, 6), chest=(2, 8, 6), neck=(-4, 30, 0), head=(-6, 44, 0), uarm_l=(-150, 0, 26), farm_l=(-34,), uarm_r=(-20, 0, -26), farm_r=(-14,), thigh_l=(-6, 14, 6), calf_l=(8,), foot_l=(52,), thigh_r=(-24, -24, -10), calf_r=(30,), foot_r=(46,)))]
# ------- recibir un golpe: se suma a lo que este haciendo. Sale rapido, se pasa un poco para el otro lado y vuelve. raiz: metros
CABEZA = [(0, {}), (.16, dict(spine=(-5, 3, 0), chest=(-11, 9, 0), neck=(-6, 9, -2), head=(-15, 20, -3), uarm_l=(-8, 0, 5), uarm_r=(-6, 0, -5), raiz=(0, -.01, -.03))), (.30, dict(spine=(-5, 2, 0), chest=(-9, 6, 0), neck=(-4, 6, -1), head=(-8, 13, -2), uarm_l=(-12, 0, 6), uarm_r=(-10, 0, -6), raiz=(0, -.015, -.035))), (.58, dict(spine=(2, 0, 0), chest=(4, -1, 0), neck=(6, -3, 0), head=(9, -4, 0), uarm_l=(3, 0, 1), uarm_r=(2, 0, -1), raiz=(0, -.01, .005))), (.80, dict(neck=(-1, 0, 0), head=(-2, 1, 0))), (1, {})]
TORSO = [(0, {}), (.17, dict(spine=(-13, 2, 0), chest=(-14, 6, 2), neck=(10, -3, 0), head=(14, -3, 0), uarm_l=(-24, 0, 14), farm_l=(-14,), uarm_r=(-18, 0, -14), farm_r=(-12,), raiz=(0, -.02, -.05))), (.34, dict(spine=(-10, 1, 0), chest=(-11, 4, 1), neck=(1, -1, 0), head=(2, 0, 0), uarm_l=(-26, 0, 15), farm_l=(-20,), uarm_r=(-20, 0, -15), farm_r=(-18,), raiz=(0, -.025, -.055))), (.62, dict(spine=(5, 0, 0), chest=(5, -1, 0), neck=(-3, 0, 0), head=(-4, 0, 0), uarm_l=(4, 0, 2), farm_l=(2,), uarm_r=(3, 0, -2), farm_r=(2,), raiz=(0, -.015, .01))), (1, {})]
def _lado(s): return [(0, {}), (.17, dict(spine=(-3, 13 * s, -3 * s), chest=(-5, 23 * s, -4 * s), neck=(2, -13 * s, 0), head=(3, -11 * s, 0), **{'uarm_' + 'lr'[s < 0]: (26, 0, 14 * s), 'farm_' + 'lr'[s < 0]: (-22,)}, raiz=(-.015 * s, -.01, -.03))), (.36, dict(spine=(-2, 10 * s, -2 * s), chest=(-3, 17 * s, -3 * s), neck=(1, -7 * s, 0), head=(2, -5 * s, 0), **{'uarm_' + 'lr'[s < 0]: (30, 0, 15 * s), 'farm_' + 'lr'[s < 0]: (-30,)}, raiz=(-.015 * s, -.015, -.03))), (.66, dict(spine=(1, -3 * s, 0), chest=(2, -5 * s, 0), neck=(0, 2 * s, 0), **{'uarm_' + 'lr'[s < 0]: (-6, 0, 1 * s), 'farm_' + 'lr'[s < 0]: (4,)}, raiz=(0, -.005, 0))), (1, {})]
PIERNA = [(0, {}), (.20, dict(spine=(15, 4, 2), chest=(8, 2, 1), neck=(-4,), head=(-8,), uarm_l=(-10, 0, 10), uarm_r=(-8, 0, -10), raiz=(0, -.10, .03))), (.40, dict(spine=(16, 3, 2), chest=(9, 1, 1), neck=(-5,), head=(-12,), uarm_l=(-14, 0, 12), uarm_r=(-12, 0, -12), raiz=(0, -.12, .04))), (.72, dict(spine=(3, 0, 0), chest=(1,), head=(-3,), uarm_l=(0, 0, 3), uarm_r=(0, 0, -3), raiz=(0, -.025, .005))), (1, {})]
CLIPS = {'muere_atras': (ATRAS, 37, .9), 'muere_frente': (FRENTE, 37, 1.), 'golpe_cabeza': (CABEZA, 19, .5), 'golpe_torso': (TORSO, 19, .5), 'golpe_izq': (_lado(1), 19, .5), 'golpe_der': (_lado(-1), 19, .5), 'golpe_pierna': (PIERNA, 19, .55)}

# cuanto baja el cuerpo en cada cuadro para quedar apoyado, medido con la persona que mas flota; a las demas las sube Persona.alza. En el juego la altura fina la pone Tumba.java
ALTO = {'muere_atras': [0.005, 0.004, 0.002, -0.001, -0.005, -0.009, -0.014, -0.022, -0.031, -0.044, -0.059, -0.078, -0.096, -0.116, -0.144, -0.177, -0.227, -0.286, -0.349, -0.415, -0.482, -0.557, -0.566, -0.564, -0.584, -0.621, -0.649, -0.671, -0.603, -0.507, -0.528, -0.581, -0.568, -0.558, -0.558, -0.553, -0.537],
        'muere_frente': [0.005, 0.005, 0.003, -0.001, 0.006, 0.009, -0.008, -0.032, -0.065, -0.117, -0.170, -0.194, -0.186, -0.196, -0.224, -0.257, -0.279, -0.282, -0.288, -0.296, -0.308, -0.324, -0.305, -0.279, -0.255, -0.261, -0.255, -0.257, -0.269, -0.289, -0.282, -0.288, -0.305, -0.319, -0.329, -0.332, -0.331]}


def hornea(claves, n, huesos):
    T = np.array([k[0] for k in claves]); Z = np.array([k[1].get('raiz', (0, 0, 0)) for k in claves], float); Q = np.array([[quat(euler(*k[1].get(h, (0,)))) for h in huesos] for k in claves])
    for i in range(1, len(Q)): Q[i] *= np.where((Q[i] * Q[i - 1]).sum(-1) < 0, -1, 1)[:, None]
    Q = np.concatenate([Q.reshape(len(Q), -1), Z], 1); V = np.zeros_like(Q); d = [(Q[i + 1] - Q[i]) / (T[i + 1] - T[i]) for i in range(len(T) - 1)]
    for i in range(1, len(T) - 1): a, b = T[i] - T[i - 1], T[i + 1] - T[i]; V[i] = np.where(d[i - 1] * d[i] > 0, (b * d[i - 1] + a * d[i]) / (a + b), 0); lim = 3 * np.minimum(abs(d[i - 1]), abs(d[i])); V[i] = np.clip(V[i], -lim, lim)   # sin pasarse de la clave
    R = []
    for t in np.linspace(0, 1, n):
        i = min(len(T) - 2, int(np.searchsorted(T, t, 'right')) - 1); h = T[i + 1] - T[i]; u = (t - T[i]) / h; q = (2 * u ** 3 - 3 * u * u + 1) * Q[i] + (u ** 3 - 2 * u * u + u) * h * V[i] + (3 * u * u - 2 * u ** 3) * Q[i + 1] + (u ** 3 - u * u) * h * V[i + 1]; w = q[:-3].reshape(-1, 4); R.append((q[-3:], w / np.linalg.norm(w, axis=-1, keepdims=True)))
    return R


def para_anim():
    """Lo mismo con la forma de anim.CLIPS: nombre -> (funcion(J, t) que da giros y raiz, cuadros, bucle, segundos, metros)."""
    def uno(claves, n, seg, alto):
        H = sorted({h for _, p in claves for h in p if h != 'raiz'}); G = [(z + (0, y, 0), g) for (z, g), y in zip(hornea(claves, n, H), alto or [0] * n)]
        def mat(q): x, y, z, w = q; return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
        def f(J, t): z, g = G[int(round(t * (n - 1)))]; return {h: mat(q) for h, q in zip(H, g)}, z
        return f, n, False, seg, 0
    return {k: uno(*v, ALTO.get(k)) for k, v in CLIPS.items()}


def cambia(b):
    o = 5; nh = b[4]; H = []
    for _ in range(nh): n, = struct.unpack_from('>H', b, o); H.append(b[o + 2:o + 2 + n].decode()); o += 2 + n + 13
    c, = struct.unpack_from('>H', b, o); o += 2; sal = [b[:o]]
    for _ in range(c):
        a = o; n, = struct.unpack_from('>H', b, o); nom = b[o + 2:o + 2 + n].decode(); o += 2 + n; q, bu, s, m = struct.unpack_from('>H?2f', b, o); o += 11 + q * (12 + nh * 16)
        if nom not in CLIPS: sal.append(b[a:o]); continue
        k, q, s = CLIPS[nom]; G = [(z + (0, y, 0), g) for (z, g), y in zip(hornea(k, q, H), ALTO.get(nom, [0] * q))]; sal.append(struct.pack('>H', n) + nom.encode() + struct.pack('>H?2f', q, False, s, 0) + b''.join(struct.pack('>3f', *z) + g.astype('>f4').tobytes() for z, g in G))
    return b''.join(sal) + b[o:]


if __name__ == '__main__': b = open(sys.argv[1], 'rb').read(); open(sys.argv[2], 'wb').write(cambia(b))
