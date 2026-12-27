"""Pintura en pixeles: rampas de cinco tonos, ruido por manchas y luz de caja. Todo se calcula por el lugar del cuerpo, asi 16 y 32 pixeles salen del mismo dibujo."""
import numpy as np
hexa = lambda s: np.array([int(s[i:i + 2], 16) for i in (0, 2, 4)]) / 255


def rampa(base, c=1.):
    """Cinco tonos: la sombra se va al frio y la luz al amarillo, apenas."""
    b = hexa(base) if isinstance(base, str) else np.asarray(base, float); return np.stack([np.clip(b * (1 + c * k) + np.array([.010, 0, -.012]) * k * 2.2, 0, 1) for k in (-.52, -.27, 0, .19, .38)])
def _h(i, s): i = (i.astype(np.int64) * [73856093, 19349663, 83492791]).sum(-1) ^ (s * 2654435761); i = (i ^ i >> 13) * 1274126177; return ((i ^ i >> 16) & 65535) / 65535.


def bloque(P, t, s): return _h(np.floor(np.asarray(P) / t + 1000.001), s)              # manchas cuadradas de t pixeles
def ruido(P, t, s):
    q = np.asarray(P) / t + 1000.; i = np.floor(q); f = q - i; f = f * f * (3 - 2 * f); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): r = r + _h(i + [a, b, c], s) * (f[..., 0] if a else 1 - f[..., 0]) * (f[..., 1] if b else 1 - f[..., 1]) * (f[..., 2] if c else 1 - f[..., 2])
    return r


LUZ = dict(frente=0, atras=-.25, izq=-.1, der=-.1, arriba=.75, abajo=-1.6)
def tono(r, P, cara, s=0, k=1., grano=1.):
    """Nivel 0..4 de la rampa. Bordes de la caja mas oscuros, mancha grande suave y grano por pixel."""
    h, w = P.shape[:2]; n = 2.05 + LUZ[cara] + k * 2.1 * (ruido(P, 3.2, s) - .5) + grano * 1.0 * (_h(np.round(P * 4 + 4000), s + 1) - .5); n[-1] -= .45 * (h > 3)
    if w > 3: n[:, 0] -= .35; n[:, -1] -= .35
    return r[np.clip(np.round(n), 0, 4).astype(int)]


PIEL = rampa('7a7a63', .9); MORADO = rampa('574c4c', .9); CARNE = rampa('561a15', 1.); SECA = rampa('38130f', .85); FRESCA = rampa('5c1511', .8); HUESO = rampa('b3a67f', .65); DIENTE = rampa('a5966a', .6); BARRO = rampa('4a3b2a', .8)
PELO = rampa('33281f', 1.); LONA = rampa('5a5138', .95); FORRO = rampa('38332a', .8); REMERA = rampa('a59c84', .75); JEAN = rampa('46535f', .9); CUERO = rampa('4a3524', 1.); SUELA = rampa('1f1a16', .6); METAL = rampa('8f8a7a', .9)
