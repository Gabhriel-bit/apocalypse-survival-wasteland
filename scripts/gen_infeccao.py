"""Gera o visual da infecção no jogador (26.12.7.0): peças em relevo, pintura da pele, ícone e borda da tela.

Uso:  python scripts/gen_infeccao.py                                  # grava tudo no pack
      python scripts/gen_infeccao.py --previa PASTA [--skin SKIN.png] # também desenha prévias (sem o jogo)
(precisa de Pillow e numpy; tudo é desenhado aqui, sem arte de terceiros)

Saídas:
  pack/kubejs/startup_scripts/infeccao_modelo.js            peças (lido por startup_scripts/infeccao.js)
  pack/kubejs/assets/kubejs/textures/entity/infeccao/       relevo.png, olhos.png, pele_<fase>_<largo|slim>.png
  pack/kubejs/assets/kubejs/textures/gui/infeccao_borda.png borda da tela nas fases 3 e 4
  pack/config/hordes/assets/hordes/textures/mob_effect/{infected,immunity}.png   ícones dos efeitos
  pack/config/hordes/assets/hordes/textures/gui/jei/cure_list.png                página de curas do JEI

Como funciona: cada membro do jogador é uma caixa. O contorno dela aberto é uma tira (s, v): s dá a volta no membro
(lado -x, frente, lado +x, costas, a mesma ordem do UV da skin) e v desce. Veias, feridas e pústulas são postas em
(s, v); cada uma pinta a pele (textura no formato da skin) e/ou cria peças em relevo com altura a partir da pele.
Unidade = 1 pixel de skin (1/16 de bloco). y para baixo, frente = -z, como no ModelPart do Minecraft.
"""
import argparse
import json
import math
import os
import site
import sys

sys.path.append(site.getusersitepackages())
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KJS = os.path.join(ROOT, 'pack', 'kubejs')
TEX = os.path.join(KJS, 'assets', 'kubejs', 'textures')
HORDES = os.path.join(ROOT, 'pack', 'config', 'hordes', 'assets', 'hordes', 'textures')
K = 2             # texels por pixel de skin
ATLAS = 64        # atlas do relevo em unidades (o PNG tem ATLAS * K)
CLAREIA = .80     # 1 = cores originais; menor = mais claro (o shader do pack escurece as entidades)
PRONTO = .30      # quanto a peça entra na pele


def C(*a):
    return np.array(a, float)


# ------------------------------------------------------------------ membros
class Membro:
    def __init__(self, nome, x0, y0, z0, w, h, d, uv):
        self.nome, self.w, self.h, self.d, self.uv = nome, w, h, d, uv
        self.x0, self.y0, self.z0 = x0, y0, z0
        self.x1, self.y1, self.z1 = x0 + w, y0 + h, z0 + d
        self.volta = 2 * (w + d)

    def lado(self, s):
        """s -> (face, início da face, largura). Faces: 0 = -x, 1 = frente, 2 = +x, 3 = costas."""
        s %= self.volta
        ini = 0
        for f, larg in enumerate((self.d, self.w, self.d, self.w)):
            if s < ini + larg:
                return f, ini, larg
            ini += larg
        raise AssertionError

    def ponto(self, face, a, v):
        """a = posição dentro da face (0..largura)."""
        y = self.y0 + v
        return [(self.x0, y, self.z1 - a), (self.x0 + a, y, self.z0),
                (self.x1, y, self.z0 + a), (self.x1 - a, y, self.z1)][face]


NORMAIS = [(-1, 0, 0), (0, 0, -1), (1, 0, 0), (0, 0, 1), (0, -1, 0), (0, 1, 0)]


def membros(slim):
    b = 3 if slim else 4
    return {m.nome: m for m in (
        Membro('head', -4, -8, -4, 8, 8, 8, (0, 0)),
        Membro('body', -4, 0, -2, 8, 12, 4, (16, 16)),
        Membro('right_arm', 1 - b, -2, -2, b, 12, 4, (40, 16)),
        Membro('left_arm', -1, -2, -2, b, 12, 4, (32, 48)),
        Membro('right_leg', -2, 0, -2, 4, 12, 4, (0, 16)),
        Membro('left_leg', -2, 0, -2, 4, 12, 4, (16, 48)))}


# ------------------------------------------------------------------ materiais do relevo
def rng(*s):
    h = 2166136261
    for c in repr(s):
        h = ((h ^ ord(c)) * 16777619) & 0xffffffff
    return np.random.default_rng(h)


def ruido(h, w, cel, r):
    gy, gx = int(h / cel) + 2, int(w / cel) + 2
    g = r.random((gy, gx))
    y, x = np.arange(h) / cel, np.arange(w) / cel
    y0, x0 = y.astype(int), x.astype(int)
    fy, fx = (y - y0)[:, None], (x - x0)[None]
    fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
    a, b, c, d = g[y0][:, x0], g[y0][:, x0 + 1], g[y0 + 1][:, x0], g[y0 + 1][:, x0 + 1]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


# nome: (cor escura, cor clara, cor dos pontos, chance dos pontos)
MATERIAIS = {
    'veia': (C(48, 16, 40), C(108, 34, 62), C(150, 54, 78), .07),
    'carne': (C(78, 10, 12), C(142, 26, 22), C(206, 74, 58), .08),
    'funda': (C(26, 4, 6), C(62, 8, 10), C(110, 18, 18), .06),
    'inflamada': (C(108, 40, 44), C(158, 72, 64), C(86, 26, 38), .10),
    'morta': (C(70, 80, 50), C(116, 126, 80), C(48, 46, 34), .12),
    'podre': (C(42, 44, 30), C(82, 80, 50), C(24, 18, 16), .16),
    'osso': (C(150, 134, 100), C(214, 202, 166), C(118, 84, 58), .10),
    'pus': (C(104, 106, 38), C(164, 158, 66), C(120, 62, 40), .10),
    'ponta': (C(196, 184, 98), C(228, 220, 150), C(244, 240, 200), .10),
    'crosta': (C(34, 14, 12), C(72, 30, 22), C(110, 34, 26), .10),
    'olho3': (C(196, 158, 40), C(226, 196, 78), C(240, 220, 120), .15),
    'olho4': (C(236, 184, 30), C(255, 226, 92), C(255, 250, 190), .25),
}
LADRILHO = {n: (i % 4 * 16, i // 4 * 16) for i, n in enumerate(MATERIAIS)}


def clareia(im):
    im = im.copy()
    im[..., :3] = 255 * (np.clip(im[..., :3], 0, 255) / 255) ** CLAREIA
    return im


def atlas_relevo():
    im = np.zeros((ATLAS * K, ATLAS * K, 4))
    for n, (a, b, p, ch) in MATERIAIS.items():
        r = rng('mat', n)
        s = 16 * K
        t = np.clip(ruido(s, s, 3, r) * .6 + ruido(s, s, 1.3, r) * .55 - .08, 0, 1)[..., None]
        q = a * (1 - t) + b * t
        q[r.random((s, s)) < ch] = p
        x, y = LADRILHO[n]
        im[y * K:y * K + s, x * K:x * K + s, :3] = q
        im[y * K:y * K + s, x * K:x * K + s, 3] = 255
    return clareia(im)


def atlas_olhos():
    """Só os ladrilhos dos olhos: textura da camada que brilha no escuro (preto = nada)."""
    im = np.zeros((ATLAS * K, ATLAS * K, 4))
    x, y = LADRILHO['olho4']
    r = rng('brilho')
    s = 16 * K
    t = r.random((s, s, 1))
    im[y * K:y * K + s, x * K:x * K + s, :3] = C(255, 176, 20) * (1 - t) + C(255, 214, 84) * t
    im[y * K:y * K + s, x * K:x * K + s, 3] = 255
    return im


# ------------------------------------------------------------------ construção
class Obra:
    """Uma skin (larga ou slim). Guarda as peças e as pinceladas com a fase em que aparecem."""

    def __init__(self, slim):
        self.slim = slim
        self.m = membros(slim)
        self.pecas = []       # dicts
        self.pinta = []       # (fmin, fmax, membro, função(tela, fase))
        self.r = rng('infeccao', 'sorte')

    # --- relevo
    def peca(self, membro, s, v, larg, alt, relevo, mat, ang=0., fmin=1, fmax=4, base=0., tilt=0., incl=0., face=None, luz=False):
        """Caixa larg (ao longo de s) x alt (ao longo de v), que sobe `relevo` da pele, girada `ang` em volta da normal.
        base: começa acima da pele (para empilhar). tilt/incl: inclina em volta de s / de v (só frente e costas)."""
        m = self.m[membro]
        if face is None:
            f, ini, _ = m.lado(s)
            a = s % m.volta - ini
            p = m.ponto(f, a, v)
        else:                                  # topo (4) e base (5): s, v = x, z a partir do canto
            f = face
            p = (m.x0 + s, m.y0 if f == 4 else m.y1, m.z0 + v)
        n = NORMAIS[f]
        z0, z1 = (base - .05 if base else -PRONTO), relevo
        esp = z1 - z0
        if f in (1, 3):
            rz = ang if f == 1 else -ang
            rot = (tilt, incl, rz)
            cx = (-larg / 2, -alt / 2, -z1 if f == 1 else z0, larg, alt, esp)
        elif f in (0, 2):
            rot = (ang if f == 0 else -ang, 0, 0)
            cx = (-z1 if f == 0 else z0, -alt / 2, -larg / 2, esp, alt, larg)
        else:
            rot = (0, ang, 0)
            cx = (-larg / 2, -z1 if f == 4 else z0, -alt / 2, larg, esp, alt)
        w, h, d = cx[3:]
        u0, v0 = LADRILHO[mat]
        folga_u, folga_v = 16 - 2 * (w + d), 16 - (h + d)
        assert folga_u >= 0 and folga_v >= 0, (membro, mat, cx)
        u = u0 + int(self.r.integers(0, int(folga_u) + 1))
        vv = v0 + int(self.r.integers(0, int(folga_v) + 1))
        # grupo: 0 = cabe debaixo da armadura; 1 = some com a armadura do membro; 2 = some também com a calça
        lim = {'head': .45, 'body': .70}.get(membro, .70)
        g = 1 if relevo > lim else 0
        if membro.endswith('leg'):
            g = 1
        if membro == 'body' and v > 7 and relevo > .2:
            g = 2
        self.pecas.append(dict(membro=membro, fmin=fmin, fmax=fmax, g=g, p=p, rot=rot, n=n, uv=(u, vv), cx=cx, luz=luz))

    def octo(self, membro, s, v, diam, relevo, mat, fmin=1, fmax=4, base=0., giro=0., face=None):
        """Disco facetado: dois quadrados cruzados a 45 graus."""
        q = diam * .80
        self.peca(membro, s, v, q, q, relevo, mat, giro, fmin, fmax, base, face=face)
        self.peca(membro, s, v, q, q, relevo - .015, mat, giro + math.pi / 4, fmin, fmax, base, face=face)

    def pustula(self, membro, s, v, tam, fmin=4, face=None):
        """Bolha em camadas: base inflamada, bolsa de pus e ponta. As pequenas têm menos peças."""
        g = self.r.random() * 1.5
        if tam < .85:
            self.peca(membro, s, v, tam * 1.5, tam * 1.5, .24, 'inflamada', g, fmin, face=face)
            self.octo(membro, s, v, tam * 1.15, .24 + tam * .42, 'pus', fmin, base=.24, giro=g + .4, face=face)
        else:
            self.octo(membro, s, v, tam * 1.65, .28, 'inflamada', fmin, giro=g, face=face)
            self.octo(membro, s, v, tam * 1.20, .28 + tam * .26, 'pus', fmin, base=.28, giro=g + .4, face=face)
            self.peca(membro, s, v, tam * .66, tam * .66, .28 + tam * .46, 'pus', g, fmin, 4, .28 + tam * .26, face=face)
            self.peca(membro, s, v, tam * .34, tam * .34, .28 + tam * .58, 'ponta', g + .7, fmin, 4, .28 + tam * .46, face=face)
        if face is None:
            self.mancha(membro, s, v, tam * 1.5, C(120, 36, 44), .62, fmin)

    # --- pintura
    def mancha(self, membro, s, v, raio, cor, forca, fmin=1, fmax=4, irregular=.55, cresce=0.):
        sem = int(self.r.integers(1 << 30))

        def f(t, fase):
            y, x = np.mgrid[0:t.h, 0:t.w]
            dx = ((x + .5) / K - s + t.m.volta / 2) % t.m.volta - t.m.volta / 2
            dy = (y + .5) / K - v
            rr = rng(sem)
            d = np.hypot(dx, dy) / (raio * (1 + cresce * (fase - fmin)))
            d = d + (ruido(t.h, t.w, 3, rr) - .5) * irregular * 1.6
            t.mistura(cor, np.clip((1 - d) * 2.4, 0, 1) * forca)
        self.pinta.append((fmin, fmax, membro, f))

    def linha(self, membro, pts, larg, cor, forca, fmin=1, fmax=4):
        def f(t, fase):
            y, x = np.mgrid[0:t.h, 0:t.w]
            d = np.full((t.h, t.w), 99.)
            for (s0, v0), (s1, v1) in zip(pts, pts[1:]):
                dx = ((x + .5) / K - s0 + t.m.volta / 2) % t.m.volta - t.m.volta / 2
                dy = (y + .5) / K - v0
                ex, ey = s1 - s0, v1 - v0
                q = np.clip((dx * ex + dy * ey) / (ex * ex + ey * ey + 1e-6), 0, 1)
                d = np.minimum(d, np.hypot(dx - q * ex, dy - q * ey))
            t.mistura(cor, np.clip((larg / 2 + .25 - d) * 3, 0, 1) * forca)
        self.pinta.append((fmin, fmax, membro, f))

    def tom(self, membro, cor, forcas, v0=0., v1=99., topo=True):
        """Tom de pele por fase (forcas = {fase: alfa}), entre v0 e v1, com manchas e borda suave."""
        sem = int(self.r.integers(1 << 30))

        def f(t, fase):
            a = forcas.get(fase, 0)
            if not a:
                return
            rr = rng(sem)
            y = (np.mgrid[0:t.h, 0:t.w][0] + .5) / K
            q = np.clip((y - v0) / 1.5 + .2, 0, 1) * np.clip((v1 - y) / 1.5 + .2, 0, 1)
            t.mistura(cor, a * q * (.72 + .56 * ruido(t.h, t.w, 4, rr)))
            if topo:
                for tampa in ((t.cima,) if v0 <= 0 else ()) + ((t.baixo,) if v1 >= t.m.h else ()):
                    n = ruido(tampa.shape[0], tampa.shape[1], 4, rr)
                    mistura(tampa, cor, a * (.72 + .56 * n))
        self.pinta.append((1, 4, membro, f))

    # --- veias
    def veia(self, membro, s, v, ang, comp, larg=.6, relevo=.34, fmin=1, ramos=2, curva=.34, v_min=.3, v_max=None):
        m = self.m[membro]
        v_max = m.h - .3 if v_max is None else v_max
        pts = [(s, v)]
        passo = 1.25
        alvo = ang
        filhos = []
        n = max(2, round(comp / passo))
        for i in range(n):
            ang = alvo + (self.r.random() - .5) * 2 * curva * 1.5
            s, v = s + math.cos(ang) * passo, v + math.sin(ang) * passo
            if not v_min <= v <= v_max:
                break
            pts.append((s, v))
            if ramos and i and i % 2 == 0 and i < n - 1:
                ramos -= 1
                filhos.append((s, v, ang + (.75 if self.r.random() < .5 else -.75), comp * .42))
        if len(pts) < 2:
            return
        self.linha(membro, pts, larg * 2.0, C(96, 36, 62), .42, fmin)
        self.linha(membro, pts, larg * .9, C(56, 20, 44), .90, fmin)
        if relevo:
            for i, ((s0, v0), (s1, v1)) in enumerate(zip(pts, pts[1:])):
                f0, f1 = m.lado(s0)[0], m.lado(s1)[0]
                if f0 != f1:                   # a dobra do membro fica só pintada
                    continue
                afina = 1 - .45 * i / len(pts)
                cp = math.hypot(s1 - s0, v1 - v0) + larg * .35
                _, ini, lf = m.lado(s0)
                dentro = abs(math.cos(math.atan2(v1 - v0, s1 - s0))) * cp / 2 + larg / 2
                meio = min(max((s0 + s1) / 2, ini % m.volta + 0), 1e9)
                a = meio % m.volta - ini
                if a - dentro < -.3 or a + dentro > lf + .3:
                    continue
                self.peca(membro, meio, (v0 + v1) / 2, cp, larg * afina, relevo * (.75 + .25 * afina), 'veia',
                          math.atan2(v1 - v0, s1 - s0), fmin)
        for fs, fv, fa, fc in filhos:
            self.veia(membro, fs, fv, fa, fc, larg * .72, relevo * .72, fmin, 0, curva)


class Tela:
    """Textura de um membro: a tira dos lados e as duas tampas."""

    def __init__(self, m):
        self.m = m
        self.h, self.w = m.h * K, m.volta * K
        self.tira = np.zeros((self.h, self.w, 4))
        self.cima = np.zeros((m.d * K, m.w * K, 4))
        self.baixo = np.zeros((m.d * K, m.w * K, 4))

    def mistura(self, cor, a):
        mistura(self.tira, cor, a)


def mistura(im, cor, a):
    a = np.clip(a, 0, 1)[..., None] if isinstance(a, np.ndarray) else np.full(im.shape[:2] + (1,), a)
    fundo = im[..., 3:]
    total = a + fundo * (1 - a)
    im[..., :3] = np.where(total > 0, (cor * a + im[..., :3] * fundo * (1 - a)) / np.maximum(total, 1e-6), 0)
    im[..., 3:] = total


VERDE, VERDE2 = C(92, 128, 54), C(84, 100, 44)
LIVIDO, NEGRO, SANGUE = C(74, 46, 70), C(28, 20, 18), C(110, 14, 14)


def mordida(o, s, v):
    """Marca de mordida em relevo: inchaço, dois arcos de furos fundos e crosta no meio."""
    a = 'right_arm'
    o.mancha(a, s, v, 3.6, C(112, 34, 52), .60, 1, cresce=.12)
    o.mancha(a, s, v, 2.1, SANGUE, .85, 1)
    o.octo(a, s, v, 3.0, .30, 'inflamada', 1, giro=.2)
    o.octo(a, s, v, 1.35, .44, 'crosta', 1, base=.30, giro=.5)
    for i in range(12):                        # borda rasgada em anel, com vãos entre os dentes
        t = i / 12 * 2 * math.pi
        rx, ry = 1.42, 1.55
        if i in (0, 6):
            continue
        o.peca(a, s + math.cos(t) * rx, v + math.sin(t) * ry, .52, .34, .62 + .10 * (i % 2), 'carne' if i % 2 else 'crosta',
               t + math.pi / 2, 1, base=.25)


def rasgo(o, membro, s, v, ang, comp, larg=1., fmin=3, relevo=.62):
    """Corte aberto: fundo escuro, carne no meio e lábios de pele levantados dos dois lados."""
    dx, dy = math.cos(ang), math.sin(ang)
    o.linha(membro, [(s - dx * comp / 2, v - dy * comp / 2), (s + dx * comp / 2, v + dy * comp / 2)], larg * 1.7, SANGUE, .78, fmin)
    o.peca(membro, s, v, comp, larg * .8, .16, 'funda', ang, fmin)
    n = max(2, round(comp / 1.1))
    for i in range(n):
        q = (i + .5) / n - .5
        afina = 1 - abs(q) * .9
        for lado in (-1, 1):
            off = larg * (.62 * afina + .10) * lado
            o.peca(membro, s + dx * comp * q - dy * off, v + dy * comp * q + dx * off, comp / n + .18,
                   larg * .46 + .10 * o.r.random(), relevo * (.72 + .35 * o.r.random()) * (.6 + .4 * afina),
                   'carne' if o.r.random() < .55 else 'inflamada', ang + (o.r.random() - .5) * .35, fmin)


def buraco(o, membro, s, v, diam, fmin=3, relevo=.66, ossos=0):
    """Ferida funda: cratera de carne com borda alta e, se pedido, costelas à mostra."""
    o.mancha(membro, s, v, diam * .95, SANGUE, .85, fmin)
    o.mancha(membro, s, v, diam * .62, C(44, 6, 8), .95, fmin, irregular=.2)
    o.octo(membro, s, v, diam * .95, .14, 'funda', fmin)
    n = 12 if diam > 3 else 9
    for i in range(n):
        t = i / n * 2 * math.pi + .2
        rr = diam * (.50 + .07 * o.r.random())
        o.peca(membro, s + math.cos(t) * rr, v + math.sin(t) * rr, diam * math.pi / n * .92, .55 + .2 * o.r.random(),
               relevo * (.70 + .4 * o.r.random()), ('carne', 'inflamada', 'carne', 'morta')[i % 4], t + math.pi / 2, fmin)
    for i in range(ossos):
        y = v + (i - (ossos - 1) / 2) * diam * .30
        larg = diam * (.86 if i == ossos // 2 else .70)
        o.peca(membro, s, y, larg, .52, relevo * .72, 'osso', .10, fmin)


def constroi(slim):
    o = Obra(slim)
    B = o.m['right_arm'].w
    fr = 4                        # s onde começa a frente nos braços, pernas e tronco (d = 4)
    # ---- fase 1: mordida e veias no braço direito
    fora, frente = 2.0, fr + B / 2          # meio do lado de fora e da frente do braço direito
    mordida(o, fora + .2, 7.7)
    o.veia('right_arm', fora - .4, 5.9, -1.65, 6.0, .74, .42, 1, 2)
    o.veia('right_arm', fora + 1.0, 6.2, -1.15, 6.4, .62, .36, 1, 1)
    o.veia('right_arm', fora - .8, 9.3, 1.8, 2.8, .62, .36, 1, 1)
    o.veia('right_arm', frente - .6, 8.4, 1.25, 3.0, .58, .34, 1, 1)
    o.veia('right_arm', frente + .3, 8.6, -1.7, 6.8, .58, .34, 1, 2)
    o.veia('right_arm', fora - 2.8, 8.4, -1.9, 6.0, .50, .30, 1, 1)
    o.tom('right_arm', LIVIDO, {1: .16, 2: .20, 3: .20, 4: .14}, 3.5, 99)
    # ---- fase 2: o outro braço, pescoço e pele esverdeada
    ef = fr + B + 2.0                       # lado de fora do braço esquerdo
    o.veia('left_arm', ef, 10.8, -1.6, 9.5, .74, .42, 2, 3)
    o.veia('left_arm', fr + B / 2, 11, -1.5, 8.0, .60, .36, 2, 2)
    o.veia('left_arm', ef + 2.6, 9.6, -1.7, 6.5, .52, .32, 2, 1)
    o.veia('right_arm', fr + B + 2, 10.4, -1.6, 8.0, .56, .34, 2, 2)
    o.veia('right_arm', fr + B + 4 + B / 2, 10.2, -1.5, 8.0, .56, .34, 2, 2)
    for s, a, c in ((8.6, -1.40, 2.6), (15.4, -1.75, 2.6), (6.0, -1.5, 4.8), (18.2, -1.6, 4.8), (3.0, -1.7, 3.4),
                    (21.2, -1.4, 3.4), (26.4, -1.5, 3.6), (29.6, -1.7, 3.6)):
        o.veia('head', s, 7.7, a, c, .46, .28, 2, 1)
    for s, a, c in ((6.2, 1.9, 4.6), (9.8, 1.25, 4.6), (8.0, 1.6, 3.2), (4.8, 2.5, 2.4), (11.2, .7, 2.4), (18.4, 1.5, 5), (21.6, 1.7, 5)):
        o.veia('body', s, .3, a, c, .60, .34, 2, 1)
    verde = {2: .36, 3: .46, 4: .56}
    o.tom('head', VERDE, verde)
    o.tom('right_arm', VERDE, {2: .32, 3: .42, 4: .52}, 4, 99)
    o.tom('left_arm', VERDE, {2: .32, 3: .42, 4: .52}, 4, 99)
    o.tom('body', VERDE, {2: .18, 3: .22, 4: .30}, 0, 2.6)
    # ---- fase 3: feridas no tronco e no rosto, olhos amarelados
    rosto = 8.0                             # s do canto esquerdo (de quem olha) da frente da cabeça
    for x in (2.0, 6.0):                    # órbitas fundas
        o.mancha('head', rosto + x, 4.4, 1.75, C(44, 26, 40), .82, 3, irregular=.3)
        o.mancha('head', rosto + x, 4.4, 1.0, NEGRO, .95, 3, irregular=.0)
        o.peca('head', rosto + x, 3.42, 2.3, .42, .36, 'inflamada', .12 if x < 4 else -.12, 3, 3)
        o.peca('head', rosto + x, 3.36, 2.5, .50, .42, 'podre', .16 if x < 4 else -.16, 4)
        o.peca('head', rosto + x, 5.42, 2.0, .36, .30, 'inflamada', -.10 if x < 4 else .10, 3)
        o.peca('head', rosto + x, 4.45, 1.7, .95, .10, 'olho3', 0, 3, 3)
        o.peca('head', rosto + x, 4.45, 1.7, .95, .12, 'olho4', 0, 4, luz=True)
    # bochecha rasgada com os dentes à mostra (lado esquerdo do rosto)
    o.mancha('head', rosto + 6.1, 6.5, 1.9, SANGUE, .85, 3)
    o.peca('head', rosto + 6.0, 6.55, 2.7, 1.2, .10, 'funda', .1, 3)
    for i in range(4):
        o.peca('head', rosto + 5.0 + i * .66, 6.32 + i * .06, .46, .48, .26, 'osso', 0, 3)
        o.peca('head', rosto + 5.1 + i * .66, 6.92 + i * .06, .44, .36, .22, 'osso', 0, 3)
    for x, y, c, a, m in ((5.0, 5.75, 1.5, -.25, 'carne'), (6.4, 5.72, 1.6, .15, 'inflamada'), (7.45, 6.4, 1.1, 1.4, 'carne'),
                          (5.2, 7.42, 1.6, .15, 'carne'), (6.7, 7.45, 1.4, -.12, 'inflamada'), (4.42, 6.6, 1.2, 1.5, 'inflamada')):
        o.peca('head', rosto + x, y, c, .48, .42, m, a, 3)
    rasgo(o, 'head', rosto + 1.9, 1.7, .75, 2.8, .62, 3, .42)
    rasgo(o, 'head', 20.0, 3.2, -.9, 3.2, .7, 3, .42)
    rasgo(o, 'head', 28.0, 3.4, .5, 3.4, .8, 3, .42)
    # três garras no peito e uma cratera com costelas
    for i in range(3):
        rasgo(o, 'body', fr + 1.9 + i * 2.05, 3.0 + i * .30, 1.15, 4.6 - .5 * abs(i - 1), .46, 3, .66)
    buraco(o, 'body', fr + 5.4, 8.0, 3.3, 3, .68, 3)
    rasgo(o, 'body', fr + 1.8, 9.2, -.35, 2.8, .7, 3, .55)
    buraco(o, 'body', 18.0, 4.2, 3.0, 3, .68, 2)
    rasgo(o, 'body', 21.2, 8.0, .9, 3.6, .8, 3, .62)
    rasgo(o, 'left_arm', ef - .2, 4.4, 1.2, 3.4, .8, 3, .66)
    rasgo(o, 'right_arm', fr + B / 2, 1.8, .4, 2.4, .7, 3, .60)
    rasgo(o, 'right_arm', fr + B + 4 + B / 2 - .2, 7.2, 1.2, 3.4, .7, 3, .60)
    rasgo(o, 'right_arm', fr + B / 2 + .3, 6.4, 1.9, 2.8, .6, 3, .56)
    for m, s, v in (('right_leg', 5.8, 3.0), ('left_leg', 6.4, 5.2)):
        rasgo(o, m, s, v, .9, 3.0, .7, 3, .5)
    for m, s in (('right_leg', 3.0), ('right_leg', 6.4), ('left_leg', 5.4), ('left_leg', 9.4)):
        o.veia(m, s, .5, 1.55, 6.5, .56, .32, 3, 1)
    for m, s, v, q in (('body', fr + 4.4, 4.2, 3.0), ('body', fr + 5.6, 10.2, 2.4), ('body', 18.2, 6.4, 2.6), ('right_leg', 6, 1.2, 2.0), ('left_leg', 6.6, 7.6, 1.8)):
        o.mancha(m, s, v, q, C(66, 16, 14), .55, 3, cresce=.25)
    # ---- fase 4: pele podre, pústulas, osso à mostra, olhos brilhando
    r = o.r
    for m, n, v0, v1 in (('head', 15, 0, 8), ('body', 13, 0, 12), ('right_arm', 9, 0, 12), ('left_arm', 9, 0, 12),
                         ('right_leg', 6, 1, 11), ('left_leg', 6, 1, 11)):
        for i in range(n):
            s, v = r.random() * o.m[m].volta, v0 + r.random() * (v1 - v0)
            if m == 'head' and 9 < s < 15.5 and 3 < v < 6:
                continue
            o.mancha(m, s, v, .9 + r.random() * 1.5, (VERDE2, C(58, 54, 34), C(46, 30, 34), NEGRO)[i % 4], .80, 4, irregular=.9)
    for m, s, v, w, h, a in (('head', 9.2, .9, 2.4, 1.0, .2), ('head', 14.4, 2.2, 1.6, 1.0, -.3), ('head', 11.8, 7.5, 1.7, .6, .1), ('head', 4.4, 4.4, 2.4, 1.6, .3),
                             ('head', 22.6, 6.0, 2.0, 1.4, -.2), ('head', 25.6, 5.0, 2.4, 1.8, .2),
                             ('body', fr + 1.4, 6.3, 2.0, 1.3, .3), ('body', 22.6, 2.0, 2.2, 1.6, -.3), ('left_arm', fr + 1.4, 2.0, 1.8, 1.4, .3),
                             ('right_arm', 2.0, 1.4, 2.2, 1.5, -.2), ('right_arm', fr + 1.8, 9.6, 1.8, 1.2, .2), ('left_arm', ef, 9.4, 2.0, 1.4, -.3)):
        o.peca(m, s, v, w, h, .30, 'podre', a, 4)                       # placas de pele morta soltas
        o.peca(m, s + w * .2, v - h * .2, w * .5, h * .55, .40, 'morta', a + .5, 4)
    for x, z, w, d, a in ((2.0, 2.4, 3.0, 2.2, .3), (5.6, 5.2, 2.6, 3.0, -.4), (6.2, 1.8, 1.8, 1.6, .2)):
        o.peca('head', x, z, w, d, .30, 'podre', a, 4, face=4)
    buraco(o, 'left_arm', fr + B / 2 + .1, 6.6, 2.5, 4, .66, 1)         # osso do antebraço
    o.peca('left_arm', fr + B / 2 + .1, 6.6, .7, 2.6, .50, 'osso', .08, 4)
    # pústulas em cachos: uma grande e as menores em volta
    for m, s, v, t in (('head', rosto + 1.0, 6.5, 1.2), ('head', rosto + 6.7, 1.4, 1.1), ('head', 5.4, 5.9, 1.3), ('head', 18.8, 5.0, 1.4),
                       ('head', 29.6, 5.6, 1.6), ('body', fr + 6.8, 1.6, 1.7), ('body', fr + 1.2, 7.0, 1.2), ('body', 17.6, 1.8, 1.4),
                       ('body', 22.0, 5.4, 1.8), ('body', 18.6, 9.6, 1.3), ('right_arm', 1.4, 2.4, 1.6), ('right_arm', 3.1, 10.2, 1.0),
                       ('right_arm', fr + B + 4 + 1.5, 3.0, 1.4), ('right_arm', fr + B + 2, 8.2, 1.2), ('left_arm', ef + .5, 1.4, 1.7),
                       ('left_arm', ef - .6, 8.4, 1.3), ('left_arm', fr + B + 4 + 1.5, 5.0, 1.4), ('right_leg', 6.8, 7.6, 1.2), ('left_leg', 9.6, 6.6, 1.4)):
        o.pustula(m, s, v, t)
        g = r.random() * 6.28
        for i in range(1 + int(r.integers(3))):
            g += 1.5 + r.random()
            q = t * (.95 + .35 * r.random())
            o.pustula(m, s + math.cos(g) * q, min(max(v + math.sin(g) * q, .7), o.m[m].h - .7), t * (.38 + .22 * r.random()))
    o.pustula('head', 3.4, 5.2, 1.3, face=4)
    o.pustula('right_arm', B / 2, 2.2, 1.2, face=4)
    o.pustula('left_arm', B / 2 + .3, 1.6, 1.3, face=4)
    # face de dentro do braço esquerdo: é a que aparece na primeira pessoa com as armas do TaCZ
    o.veia('left_arm', 1.2, 11.2, -1.5, 8.5, .62, .34, 2, 2)
    o.veia('left_arm', 3.1, 10.6, -1.7, 6.5, .52, .30, 2, 1)
    rasgo(o, 'left_arm', 2.3, 8.2, 1.25, 3.0, .6, 3, .45)
    o.pustula('left_arm', 1.0, 6.2, 1.0)
    o.pustula('left_arm', 3.0, 10.4, .8)
    return o


def pele(o, fase):
    im = np.zeros((64 * K, 64 * K, 4))
    for m in o.m.values():
        t = Tela(m)
        for fmin, fmax, nome, f in sorted((p for p in o.pinta if p[2] == m.nome), key=lambda p: 0):
            if fmin <= fase <= fmax:
                f(t, fase)
        u, v = m.uv[0] * K, m.uv[1] * K
        d, w = m.d * K, m.w * K
        im[v:v + d, u + d:u + d + w] = t.cima
        im[v:v + d, u + d + w:u + d + 2 * w] = t.baixo
        im[v + d:v + d + t.h, u:u + t.w] = t.tira
    im = clareia(im)
    im[..., 3] *= 255
    im[im[..., 3] < 10] = 0
    return im


# ------------------------------------------------------------------ ícone e borda
ICONE_MAPA = """
......kkkkkk......
....kkggggggkk....
...kgGGGGGGGGgk...
..kgGGGGGGvGGGgk..
..kGGGGvGGvvGGGk..
.kgGGvvvGGGvvGGgk.
.kGGGGGvGGGGvGGGk.
.kGGkkkGGGGkkkGGk.
.kGkyYkkGGkkYykGk.
.kGkyykkGGkkyykGk.
.kgGkkkGkkGkkkGgk.
..kgvGGGkkGGvrgk..
...kvgGGGGGGrRk...
...kvkokokokrRk...
...kgkokokokrrk...
....kggggggGrk....
.....kkkkkkkRk....
...........kk.....
"""
ICONE_COR = {'k': (24, 16, 16), 'g': (74, 90, 44), 'G': (118, 138, 70), 'v': (62, 22, 46), 'y': (236, 176, 36), 'Y': (255, 238, 140),
             'o': (222, 212, 176), 'r': (122, 18, 18), 'R': (190, 34, 28)}


# imunidade: escudo de aço com uma cruz (o mesmo escudo dos outros efeitos do pack Interface)
IMUNE_MAPA = """
..................
..kkkkk...kkkkkk..
..kLLLLkkkLLLLdk..
..kLSSSSSSSSSSdk..
..kLSSSkkkkSSSdk..
..kLSSSkcckSSSdk..
..kLSkkkcckkkSdk..
..kLSkccCCccaSdk..
..kLSkccCCccaSdk..
..kLSkaaccaaaSdk..
...kLSSkcckSSdk...
...kLSSkcckSSdk...
...kLSSkaakSSdk...
....kLSSSSSSdk....
.....kLSSSSdk.....
......kdSSdk......
.......kddk.......
........kk........
"""


def mapa(m, cores):
    ls = m.strip('\n').split('\n')
    assert len(ls) == 18 and all(len(l) == 18 for l in ls), [len(l) for l in ls]
    im = np.zeros((18, 18, 4))
    for y, l in enumerate(ls):
        for x, c in enumerate(l):
            if c != '.':
                im[y, x] = cores[c] + (255,)
    return im


def icone():
    return mapa(ICONE_MAPA, ICONE_COR)


def imune():
    return mapa(IMUNE_MAPA, {'k': (24, 18, 18), 'L': (150, 144, 134), 'S': (98, 92, 86), 'd': (62, 56, 52), 'c': (116, 186, 92),
                             'C': (176, 226, 140), 'a': (74, 130, 60)})


def painel_curas():
    """Fundo da página de curas do JEI (167 x 113) nas cores dos espaços do pack Interface; a aba usa o ícone em (0, 113)."""
    im = np.zeros((256, 256, 4))
    r = rng('curas')
    n = r.random((113, 167, 1))
    im[:113, :167, :3] = C(30, 21, 17) + (n > .8) * C(4, 2, 2)
    im[:113, :167, 3] = 255
    for i, c in enumerate((C(108, 52, 26), C(79, 43, 27), C(13, 7, 6))):
        for y0, y1, x0, x1 in ((i, i + 1, i, 167 - i), (112 - i, 113 - i, i, 167 - i), (i, 113 - i, i, i + 1), (i, 113 - i, 166 - i, 167 - i)):
            im[y0:y1, x0:x1, :3] = c + (r.random((y1 - y0, x1 - x0, 1)) > .86) * C(62, 34, 10) * (i < 2)
    im[113:131, 0:18] = imune()
    return im


def borda():
    """Moldura esverdeada: transparente no centro, irregular nas bordas (esticada na tela inteira)."""
    n = 256
    y, x = np.mgrid[0:n, 0:n] / (n - 1) * 2 - 1
    r = rng('borda')
    d = np.maximum(np.abs(x), np.abs(y)) * .55 + np.hypot(x, y) / math.sqrt(2) * .45
    d = d + (ruido(n, n, 34, r) - .5) * .13 + (ruido(n, n, 11, r) - .5) * .05
    a = np.clip((d - .66) / .36, 0, 1) ** 1.7
    im = np.zeros((n, n, 4))
    t = np.clip((d - .80) / .25, 0, 1)[..., None]
    im[..., :3] = C(96, 122, 48) * (1 - t) + C(34, 44, 18) * t
    im[..., 3] = a * 255
    return im


# ------------------------------------------------------------------ gravação
def salva(p, im):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    Image.fromarray(np.clip(im, 0, 255).astype('uint8'), 'RGBA').save(p, optimize=True)


def num(v):
    v = round(float(v), 3)
    return int(v) if v == int(v) else v


def linha_js(q):
    return [q['membro'], q['fmin'], q['fmax'], q['g'], 1 if q['luz'] else 0, [num(v) for v in q['p']], [num(v) for v in q['rot']],
            list(q['n']), list(q['uv']), [num(v) for v in q['cx']]]


def grava_js(largo, slim):
    # cabeça, tronco e pernas são iguais nas duas skins; só os braços mudam
    com = [linha_js(q) for q in largo.pecas if not q['membro'].endswith('arm')]
    ls = ['// GERADO por scripts/gen_infeccao.py: não editar à mão. Peças em relevo da infecção no jogador.',
          '// Peça: [membro, fase inicial, fase final, grupo, brilha, [pivô], [rotação], [normal], [u, v], [x, y, z, w, h, d]].',
          '// grupo: 0 = cabe debaixo da armadura; 1 = some com a armadura do membro; 2 = some com peitoral ou calça.',
          'global.INFECCAO_MODELO = {', '  atlas: %d,' % ATLAS]
    for nome, l in (('comum', com), ('largo', [linha_js(q) for q in largo.pecas if q['membro'].endswith('arm')]),
                    ('slim', [linha_js(q) for q in slim.pecas if q['membro'].endswith('arm')])):
        ls.append('  %s: [' % nome)
        ls.append(',\n'.join('    ' + json.dumps(p, separators=(',', ':')) for p in l))
        ls.append('  ],')
    ls[-1] = '  ]'
    ls += ['}', '']
    with open(os.path.join(KJS, 'startup_scripts', 'infeccao_modelo.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(ls))


# ------------------------------------------------------------------ prévia (rasterizador simples)
def rot_mat(rx, ry, rz):             # ModelPart: Z * Y * X
    cx, sx, cy, sy, cz, sz = (f(a) for a in (rx, ry, rz) for f in (math.cos, math.sin))
    return np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ \
        np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])


def faces_caixa(x, y, z, w, h, d, u, v, W, H, D, esc):
    """6 quadriláteros (4 cantos com UV) na ordem e no UV do ModelPart. W, H, D = tamanho usado no UV."""
    X, Y, Z = x + w, y + h, z + d
    q = [([(X, y, Z), (x, y, Z), (x, y, z), (X, y, z)], (u + D, v, u + D + W, v + D)),
         ([(X, Y, z), (x, Y, z), (x, Y, Z), (X, Y, Z)], (u + D + W, v + D, u + D + 2 * W, v)),
         ([(x, y, z), (x, y, Z), (x, Y, Z), (x, Y, z)], (u, v + D, u + D, v + D + H)),
         ([(X, y, z), (x, y, z), (x, Y, z), (X, Y, z)], (u + D, v + D, u + D + W, v + D + H)),
         ([(X, y, Z), (X, y, z), (X, Y, z), (X, Y, Z)], (u + D + W, v + D, u + D + W + D, v + D + H)),
         ([(x, y, Z), (X, y, Z), (X, Y, Z), (x, Y, Z)], (u + 2 * D + W, v + D, u + 2 * D + 2 * W, v + D + H))]
    for p, (u0, v0, u1, v1) in q:
        yield np.array(p, float), np.array([(u1, v0), (u0, v0), (u0, v1), (u1, v1)], float) * esc


class Quadro:
    def __init__(self, w, h, fundo=(58, 54, 52)):
        self.im = np.zeros((h, w, 3)) + np.array(fundo, float)
        self.z = np.full((h, w), 1e9)

    def quad(self, p, uv, n, tex):
        """p: 4x3 já em tela (x, y, profundidade)."""
        luz = .62 + .38 * max(0, float(np.dot(n, (-.35, -.75, -.56))))
        for tri in ((0, 1, 2), (0, 2, 3)):
            a, b, c = p[list(tri)]
            x0, x1 = int(max(0, math.floor(min(a[0], b[0], c[0])))), int(min(self.im.shape[1] - 1, math.ceil(max(a[0], b[0], c[0]))))
            y0, y1 = int(max(0, math.floor(min(a[1], b[1], c[1])))), int(min(self.im.shape[0] - 1, math.ceil(max(a[1], b[1], c[1]))))
            det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
            if x1 < x0 or y1 < y0 or abs(det) < 1e-9:
                continue
            Y, X = np.mgrid[y0:y1 + 1, x0:x1 + 1]
            l0 = ((b[1] - c[1]) * (X + .5 - c[0]) + (c[0] - b[0]) * (Y + .5 - c[1])) / det
            l1 = ((c[1] - a[1]) * (X + .5 - c[0]) + (a[0] - c[0]) * (Y + .5 - c[1])) / det
            l2 = 1 - l0 - l1
            z = l0 * a[2] + l1 * b[2] + l2 * c[2]
            ok = (l0 >= -1e-6) & (l1 >= -1e-6) & (l2 >= -1e-6) & (z < self.z[y0:y1 + 1, x0:x1 + 1])
            if not ok.any():
                continue
            t = uv[list(tri)]
            U = np.clip((l0 * t[0, 0] + l1 * t[1, 0] + l2 * t[2, 0]).astype(int), 0, tex.shape[1] - 1)
            V = np.clip((l0 * t[0, 1] + l1 * t[1, 1] + l2 * t[2, 1]).astype(int), 0, tex.shape[0] - 1)
            cor = tex[V, U]
            al = cor[..., 3:] / 255 * ok[..., None]
            sub = self.im[y0:y1 + 1, x0:x1 + 1]
            sub[:] = sub * (1 - al) + cor[..., :3] * luz * al
            zz = self.z[y0:y1 + 1, x0:x1 + 1]
            zz[ok & (cor[..., 3] > 25)] = z[ok & (cor[..., 3] > 25)]


PIVO = {'head': (0, 0, 0), 'body': (0, 0, 0), 'right_arm': (-5, 2, 0), 'left_arm': (5, 2, 0), 'right_leg': (-1.9, 12, 0), 'left_leg': (1.9, 12, 0)}


def camera(yaw, pitch, esc, w, h, cy=12):
    R = rot_mat(math.radians(pitch), 0, 0) @ rot_mat(0, math.radians(yaw), 0)

    def proj(p):
        q = (p - np.array([0, cy, 0])) @ R.T
        return np.stack([q[:, 0] * esc + w / 2, q[:, 1] * esc + h / 2, q[:, 2]], 1), R
    return proj


def desenha(o, skin, tex, peles, fase, proj, w, h, pose, so=None, extra=0.):
    qd = Quadro(w, h)
    ordem = []
    for nome, m in o.m.items():
        if so and nome not in so:
            continue
        R, t = pose(nome)
        def manda(cx, uv, tam, te, e, r2=np.eye(3), t2=np.zeros(3)):
            for p, u in faces_caixa(*cx, *uv, *tam, e):
                p = (p @ r2.T + t2) @ R.T + t
                n = np.cross(p[1] - p[0], p[2] - p[0])
                n = n / (np.linalg.norm(n) + 1e-9)
                ps, RR = proj(p)
                ordem.append((ps, u, RR @ -n if RR is not None else n, te))
        g = lambda i: (m.x0 - i, m.y0 - i, m.z0 - i, m.w + 2 * i, m.h + 2 * i, m.d + 2 * i)
        manda(g(0), m.uv, (m.w, m.h, m.d), skin, skin.shape[1] / 64)
        if fase:
            manda(g(.02 + extra), m.uv, (m.w, m.h, m.d), peles[fase], K)
            for q in o.pecas:
                if q['membro'] == nome and q['fmin'] <= fase <= q['fmax']:
                    t2 = np.array(q['p'], float) + np.array(q['n'], float) * extra
                    manda(q['cx'], q['uv'], q['cx'][3:], tex, K, rot_mat(*q['rot']), t2)
    for ps, u, n, te in ordem:
        qd.quad(ps, u, n, te)
    return qd.im


def previas(pasta, largo, slim, skin_arq):
    os.makedirs(pasta, exist_ok=True)
    skin = np.array(Image.open(skin_arq).convert('RGBA'), float) if skin_arq else np.dstack([np.full((64, 64, 3), 170.), np.full((64, 64), 255.)])
    tex = atlas_relevo()
    for nome, o in (('largo', largo), ('slim', slim)):
        peles = {f: pele(o, f) for f in (1, 2, 3, 4)}
        linhas = []
        for yaw in (-28, 152) if nome == 'largo' else (-28,):
            qs = []
            for fase in (1, 2, 3, 4):
                def pose(m):
                    rx = {'right_arm': -.25, 'left_arm': .12, 'right_leg': .12, 'left_leg': -.12}.get(m, 0)
                    rz = {'right_arm': .10, 'left_arm': -.10}.get(m, 0)
                    return rot_mat(rx, 0, rz), np.array(PIVO[m], float)
                qs.append(desenha(o, skin, tex, peles, fase, camera(yaw, 12, 17, 400, 640), 400, 640, pose))
            linhas.append(np.hstack(qs))
        Image.fromarray(np.clip(np.vstack(linhas), 0, 255).astype('uint8')).save(os.path.join(pasta, 'corpo_%s.png' % nome))
    o = largo
    peles = {f: pele(o, f) for f in (1, 2, 3, 4)}
    parado = lambda m: (np.eye(3), np.array(PIVO[m], float))
    qs = [desenha(o, skin, tex, peles, f, camera(24, 6, 44, 480, 480, -3), 480, 480, parado, ('head',)) for f in (2, 3, 4)]
    Image.fromarray(np.clip(np.hstack(qs), 0, 255).astype('uint8')).save(os.path.join(pasta, 'rosto.png'))
    # primeira pessoa: as mesmas transformações do ItemInHandRenderer.renderPlayerArm (braço direito, parado)
    g = math.radians
    M = np.eye(4)

    def tr(x, y, z):
        q = np.eye(4)
        q[:3, 3] = (x, y, z)
        return q

    def ro(ax, a):
        q = np.eye(4)
        q[:3, :3] = rot_mat(*((g(a),) + (0, 0) if ax == 'x' else (0, g(a), 0) if ax == 'y' else (0, 0, g(a))))
        return q
    for q in (tr(.64000005, -.6, -.71999997), ro('y', 45), tr(-1, 3.6, 3.5), ro('z', 120), ro('x', 200), ro('y', -135), tr(5.6, 0, 0)):
        M = M @ q
    w, h = 640, 400
    foco = h / 2 / math.tan(g(35))

    def proj1(p):
        q = np.hstack([p / 16, np.ones((len(p), 1))]) @ M.T
        z = np.minimum(q[:, 2], -.05)
        return np.stack([w / 2 + q[:, 0] / -z * foco, h / 2 - q[:, 1] / -z * foco, -z], 1), None
    qs = [desenha(o, skin, tex, peles, f, proj1, w, h, lambda m: (rot_mat(0, 0, .1), np.array(PIVO[m], float)), ('right_arm',)) for f in (1, 2, 3, 4)]
    Image.fromarray(np.clip(np.vstack([np.hstack(qs[:2]), np.hstack(qs[2:])]), 0, 255).astype('uint8')).save(os.path.join(pasta, 'primeira_pessoa.png'))
    ic = Image.fromarray(icone().astype('uint8'), 'RGBA').resize((288, 288), 0)
    f = Image.new('RGBA', (330, 330), (40, 30, 28, 255))
    f.alpha_composite(ic, (21, 21))
    f.save(os.path.join(pasta, 'icone.png'))


def main():
    a = argparse.ArgumentParser()
    a.add_argument('--previa')
    a.add_argument('--skin')
    a = a.parse_args()
    largo, slim = constroi(False), constroi(True)
    if a.previa:
        previas(a.previa, largo, slim, a.skin)
    grava_js(largo, slim)
    d = os.path.join(TEX, 'entity', 'infeccao')
    salva(os.path.join(d, 'relevo.png'), atlas_relevo())
    salva(os.path.join(d, 'olhos.png'), atlas_olhos())
    for nome, o in (('largo', largo), ('slim', slim)):
        for fase in (1, 2, 3, 4):
            salva(os.path.join(d, 'pele_%d_%s.png' % (fase, nome)), pele(o, fase))
    salva(os.path.join(TEX, 'gui', 'infeccao_borda.png'), borda())
    salva(os.path.join(HORDES, 'mob_effect', 'infected.png'), icone())
    salva(os.path.join(HORDES, 'mob_effect', 'immunity.png'), imune())
    salva(os.path.join(HORDES, 'gui', 'jei', 'cure_list.png'), painel_curas())
    for f in (1, 2, 3, 4):
        print('fase %d: %d peças em relevo' % (f, sum(q['fmin'] <= f <= q['fmax'] for q in largo.pecas)))


if __name__ == '__main__':
    main()
