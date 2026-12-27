"""Telas do Applied Energistics 2, ExtendedAE e AE2 Wireless Terminals desenhadas de novo com a chapa do pack.
As texturas do AE2 são CC BY-NC-SA 3.0, por isso aqui não há nenhum pixel delas: de cada uma só se medem lugares (painel, espaços, setas).
Quem chama é scripts/gen_telas_mods.py."""
import glob, io, os, zipfile
import numpy as np
from PIL import Image
from gen_telas_mods import G, salva
C = G.C; PANEL = (0xC6C6C6, 0xB7B7B7); TRAZO = (0, 0xFFFFFF, 0x373737, 0x555555); ROJO, AMBAR, VERDE = C(150, 44, 26), C(206, 142, 44), C(122, 140, 62)
FUERA = ('states', 'checkbox', 'jei', 'icons')      # ícones: ficam os do mod


def piezas(m, oct=False):
    """partes ligadas: (x, y, largura, altura, pixels)"""
    m = m.copy(); H, W = m.shape; o = []; V = [(0, 1), (1, 0), (0, -1), (-1, 0)] + ([(1, 1), (1, -1), (-1, 1), (-1, -1)] if oct else [])
    for y, x in np.argwhere(m):
        if not m[y, x]: continue
        m[y, x] = False; q = [(y, x)]; i = 0
        while i < len(q):
            b, a = q[i]; i += 1
            for d, e in V:
                if 0 <= b + d < H and 0 <= a + e < W and m[b + d, a + e]: m[b + d, a + e] = False; q.append((b + d, a + e))
        Y = [u[0] for u in q]; X = [u[1] for u in q]; o.append((int(min(X)), int(min(Y)), int(max(X) - min(X) + 1), int(max(Y) - min(Y) + 1), len(q)))
    return o


def mide(a):
    a = a.astype(int); op = a[..., 3] > 200; c = a[..., 0] << 16 | a[..., 1] << 8 | a[..., 2]; cub = ~op; cajas = []
    for v in np.unique(c[op]):
        if int(v) in PANEL + TRAZO: continue
        for x, y, w, h, n in piezas(op & (c == v)):
            if min(w, h) >= 5 and n > .9 * w * h: cajas.append([x - 1, y - 1, w + 2, h + 2, int(v)]); cub[max(0, y - 1):y + h + 1, max(0, x - 1):x + w + 1] = True
    d = op.copy()
    for _ in range(4): z = np.pad(d, 1); d = z[1:-1, 1:-1] & z[:-2, 1:-1] & z[2:, 1:-1] & z[1:-1, :-2] & z[1:-1, 2:]
    return dict(op=op, partes=[list(p[:4]) for p in piezas(op)], cajas=cajas, signos=[list(p[:4]) for p in piezas(d & ~cub & ~np.isin(c, PANEL), True) if min(p[2:4]) >= 6])


def franjas(op, p):
    """o contorno de um painel em faixas de mesma largura"""
    x, y, w, h = p; r = []
    for j in range(y, y + h):
        q = np.flatnonzero(op[j, x:x + w]); a, b = (x, w) if j in (y, y + 1, y + h - 1, y + h - 2) and len(q) > w - 8 else (x + int(q[0]), int(q[-1] - q[0] + 1))
        if r and abs(r[-1][0] - a) < 3 and abs(r[-1][2] - b) < 4: r[-1][3] += 1; r[-1][2] = max(b, r[-1][2])
        else: r.append([a, j, b, 1])
    return r


def abajo(t, x, y, w, h):
    m = x + w // 2; t.cor(m - 1, y, 3, h - 6, G.APAGADO); [t.cor(m - 5 + i, y + h - 6 + i, 11 - 2 * i, 1, G.APAGADO) for i in range(6)]


def codo(t, x, y, w, h, sube):
    """seta do gravador: de lado e depois para o centro"""
    t.cor(x, y + (h - 3 if sube else 0), w - 5, 3, G.APAGADO); t.cor(x + w - 8, y + (4 if sube else 0), 3, h - 4, G.APAGADO); [t.cor(x + w - 10 + i, y + (3 - i if sube else h - 4 + i), 7 - 2 * i, 1, G.APAGADO) for i in range(4)]


def tira(t, x, y, w, h):      # barra de avanço: verde em cima, vermelho embaixo
    for i in range(h - 2): f = 2 * i / (h - 3); t.cor(x + 1, y + 1 + i, w - 2, 1, VERDE * (1 - f) + AMBAR * f if f < 1 else AMBAR * (2 - f) + ROJO * (f - 1))


def dibuja(m, w, h, n):
    t = G.Tela(max(w, h), 'ae2/' + n); chicas = []
    for p in m['partes']:
        if p[0] == 0 and n == 'vibchamber': p = [0, 0, 176, p[3]]
        if min(p[2:]) < 30: chicas.append(p) if min(p[2:]) >= 6 else None; continue
        t.painel([p] if n == 'vibchamber' else franjas(m['op'], p), rebites=n != 'background' and p[3] > 60 and 'modes' not in n)
    for x, y, a, b, v in sorted(m['cajas'], key=lambda c: -c[2] * c[3]):      # o grande primeiro: senão tapa a borda dos espaços
        if n == 'text_field': continue
        L = v & 255; t.poco(max(0, x), max(0, y), a, b, *((G.POCO * 1.5,) if L > 200 else (G.POCO * 1.25,) if L == 0xAF else ()))
    for x, y, a, b in m['signos']:
        if n == 'vibchamber' and x > 100: continue
        if a == 6 and b == 18: t.poco(x, y, a, b)
        elif b == 18 and a % 18 == 0: [t.poco(x + i, y, 18, 18) for i in range(0, a, 18)]
        elif a > 100: t.poco(x, y, a, b, C(6, 4, 4))
        elif a > 40 and b > 40: t.poco(x, y, a, b, C(16, 14, 14))      # onde aparece o jogador
        elif a == 10 and b == 10: t.poco(x, y, a, b)
        elif (a, b) == (17, 14): codo(t, x, y, a, b, y > 50 and 'inscriber' in n and y > [q[1] for q in m['signos'] if q[2:] == [17, 14]][0])
        elif b > a: abajo(t, x, y, a, b)
        elif b >= 7 and 15 < a < 40: t.seta(x, y + (b - 13) // 2 if b > 13 else y, a, min(b, 13), G.APAGADO)
    for x, y, a, b in chicas:
        if (a, b) == (6, 18): tira(t, x, y, a, b)
        elif n == 'cpu_selector': t.saliente(x, y, a, b, G.POCO * 2.1, G.BORDA, G.SOMBRA)
        elif n == 'extra_panels' and (a, b) == (9, 9): t.cor(x, y, a, b, C(70, 48, 36))
        else: t.saliente(x, y, a, b, G.POCO * 2, G.BORDA, G.SOMBRA)
    if n == 'vibchamber': t.desenho(80, 21, G.CHAMA_VAZIA, {'x': G.APAGADO}); t.desenho(176, 1, G.CHAMA, {'o': AMBAR * 1.15, 'a': AMBAR, 'b': ROJO}); tira(t, 176, 14, 6, 18)
    if n == 'text_field':
        for i, q in enumerate((1., 1.6, .8)): t.poco(0, i * 12, 128, 12, G.POCO * q)
    if n == 'terminal': [t.poco(i * 18, 204, 18, 18, G.POCO * .7) for i in range(9)]
    return t.a[:h * t.k, :w * t.k]


def gera(jars):
    M = []
    for g in ('appliedenergistics2-forge-*.jar', 'ExtendedAE-*.jar', 'ae2wtlib-*.jar'):
        j = zipfile.ZipFile(glob.glob(os.path.join(jars, g))[0])
        for rel in sorted(j.namelist()):
            n = os.path.basename(rel)[:-4]
            if not (rel.startswith(('assets/ae2/textures/guis/', 'assets/ae2/textures/wtlib/guis/')) and rel.endswith('.png')) or n in FUERA: continue
            a = np.asarray(Image.open(io.BytesIO(j.read(rel))).convert('RGBA')); salva(dibuja(mide(a), a.shape[1], a.shape[0], n), rel[7:]); M.append(n)
    return M
