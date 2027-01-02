"""Texturas das classes do jogador (26.12.7.0). Uso: python scripts/gen_classes_art.py  (Pillow e numpy)

Grava em pack/kubejs/assets/kubejs/textures/ (GUI em 2 pixels de textura por pixel de GUI):
  gui/atributos_fundo.png    318x226: tela de atributos (ficha, compra do ponto e inventário)
  gui/classes_icones.png     512x256 px de GUI: placas, brasões das classes e ícones dos extras (posições em FOLHA)
  item/crowbar.png, item/retraining_manual.png   16x16
Mesma lona, costura e paleta da tela de estatísticas (gen_estatisticas_art.py). As medidas são as de
global.CLASSES_GUI (startup_scripts/classes_tela.js).
"""
import os

import numpy as np
from PIL import Image, ImageDraw

import gen_estatisticas_art as E
from gen_estatisticas_art import BONE, BORDA, C, CINTA, EMBER, K, SOOT

E.R = np.random.default_rng(26127)
RAIZ = os.path.join(E.ROOT, 'pack', 'kubejs', 'assets', 'kubejs', 'textures')
W, H = 318, 226
CINZA = C(122, 118, 98)


# ---------- painéis ----------
def poco(a, x, y, w, h):
    a[y * K:(y + h) * K, x * K:(x + w) * K] = E.fundo_poco(w, h)
    E.caixa(a, x - 1, y - 1, w + 2, h + 2, SOOT, 'tl')
    E.caixa(a, x - 1, y - 1, w + 2, h + 2, BORDA, 'br')


def espaco(a, x, y):
    """Espaço de item 18x18."""
    a[y * K:(y + 18) * K, x * K:(x + 18) * K] = C(46, 45, 34)
    a[(y + 1) * K:(y + 17) * K, (x + 1) * K:(x + 17) * K] = C(20, 20, 15)
    E.caixa(a, x, y, 18, 18, SOOT, 'tl')
    E.caixa(a, x, y, 18, 18, BORDA, 'br')


def painel(pocos, espacos=(), etiquetas=()):
    a = E.moldura(W, H)
    for e in ((5, 5, W - 10, 13), *etiquetas):
        E.etiqueta(a, *e)
    for p in pocos:
        poco(a, *p)
    for s in espacos:
        espaco(a, *s)
    a = E.opaco(a)
    for cy in (slice(0, K), slice(-K, None)):
        for cx in (slice(0, K), slice(-K, None)):
            a[cy, cx, 3] = 0
    return a


# ---------- pictogramas ----------
class Pic:
    """Desenho vetorial numa grade de n unidades, reduzido para n px de GUI com a borda dura, sem suavizar."""
    F = 8

    def __init__(self, n):
        self.n, self.im = n, Image.new('L', (n * K * self.F,) * 2, 0)
        self.d, self.e = ImageDraw.Draw(self.im), K * self.F

    def _p(self, pts):
        return [(x * self.e, y * self.e) for x, y in pts]

    def pol(self, *pts, v=255):
        self.d.polygon(self._p(pts), fill=v)
        return self

    def ret(self, x0, y0, x1, y1, r=0, v=255):
        self.d.rounded_rectangle(self._p([(x0, y0), (x1, y1)]), radius=r * self.e, fill=v)
        return self

    def bola(self, x, y, r, v=255, ry=None):
        ry = ry or r
        self.d.ellipse(self._p([(x - r, y - ry), (x + r, y + ry)]), fill=v)
        return self

    def linha(self, w, *pts, v=255):
        self.d.line(self._p(pts), fill=v, width=int(w * self.e), joint='curve')
        for x, y in pts:
            self.bola(x, y, w / 2, v)
        return self

    def arco(self, x, y, r, a0, a1, w, v=255):
        self.d.arc(self._p([(x - r, y - r), (x + r, y + r)]), a0, a1, fill=v, width=int(w * self.e))
        return self

    def masc(self):
        m = np.asarray(self.im.resize((self.n,) * 2, Image.BOX), float) / 255
        return E.amplia((m > .5).astype(float))


def pinta(masc, cor, alto=1.12, baixo=.74, sombra=True):
    """Máscara -> RGBA com luz de cima e sombra embaixo à direita."""
    h, w = masc.shape
    cor = np.broadcast_to(cor, (h, w, 3)) * np.repeat(np.linspace(alto, baixo, h // K), K)[:, None, None]
    al = masc[..., None]
    if not sombra:
        return np.dstack([cor, masc * 255])
    s = np.zeros_like(masc)
    s[K:, K:] = masc[:-K, :-K]
    s = s * .85
    fim = al[..., 0] + s * (1 - al[..., 0])
    rgb = (cor * al + SOOT * (s * (1 - al[..., 0]))[..., None]) / np.maximum(fim, 1e-6)[..., None]
    return np.dstack([rgb, fim * 255])


def brasoes():
    """24x24: um por classe, na ordem de global.CLASSES.CLASSES."""
    corre = Pic(24)
    corre.bola(15.5, 4.2, 2.6).linha(3.4, (13.6, 8.2), (11.2, 14)).linha(2.2, (13.2, 8.6), (17, 11.4), (20, 9.6))
    corre.linha(2.2, (12.6, 8.4), (8, 9), (6.4, 12.4)).linha(2.6, (11.4, 14), (15.6, 16.6), (14.6, 21.4))
    corre.linha(2.6, (11, 14), (8.4, 18), (3.6, 18.6))
    mira = Pic(24)
    mira.bola(12, 12, 9.4).bola(12, 12, 7.3, 0)
    for a, b in (((12, 1), (12, 8.4)), ((12, 15.6), (12, 23)), ((1, 12), (8.4, 12)), ((15.6, 12), (23, 12))):
        mira.linha(1.7, a, b)
    mira.bola(12, 12, 1.5)
    pic = Pic(24)
    pic.linha(2.7, (5, 20.6), (15.6, 8.6)).pol((5.4, 5), (11, 3.2), (17, 5.2), (20.8, 10), (21.4, 16.6), (18.4, 11.8), (14, 8.2), (9, 6.2))
    cruz = Pic(24)
    cruz.ret(2, 5, 22, 21.5, 2.6).ret(8, 2, 16, 7, 1.6).ret(9.8, 3.7, 14.2, 5.2, 0, 0)
    cruz.ret(10.2, 8, 13.8, 19, 0, 0).ret(6.5, 11.7, 17.5, 15.3, 0, 0)
    moch = Pic(24)
    moch.ret(5, 5.5, 19, 21.5, 3.4).ret(9.2, 1.8, 14.8, 7, 2).ret(10.8, 3.4, 13.2, 6, 1, 0)
    moch.ret(7.4, 12.6, 16.6, 13.8, 0, 0).ret(7.4, 12.6, 8.6, 19.4, 0, 0).ret(15.4, 12.6, 16.6, 19.4, 0, 0).ret(7.4, 18.2, 16.6, 19.4, 0, 0)
    moch.ret(10.9, 11.4, 13.1, 15.4, .5).ret(2.4, 11, 4.2, 19, .8).ret(19.8, 11, 21.6, 19, .8)
    # Ex-Con: punho fechado visto de frente, com a faixa do pulso
    punho = Pic(24)
    for i in range(4):
        punho.ret(4.2 + 3.7 * i, 4.6 - (.7 if i in (1, 2) else 0), 7.5 + 3.7 * i, 12, 1.5)
    punho.ret(4.2, 9.4, 18.6, 16.4, 2).ret(9.4, 10.6, 20.4, 14, 1.7).ret(9.4, 13.9, 17.6, 14.7, 0, 0)
    punho.ret(6.4, 17.6, 16.8, 22, 1)
    # Carpenter: serrote na diagonal
    serra = Pic(24)
    serra.pol((2, 18.6), (15.4, 5.2), (19.2, 9), (5.2, 21.4))
    for i in range(6):
        x, y = 7.2 + 2 * i, 19.8 - 2 * i
        serra.pol((x - 1.3, y + 1.1), (x + 1.3, y - 1.5), (x + 1.7, y + 1.5))
    serra.ret(14.2, 1.8, 22.4, 10, 2.6).ret(17, 4.4, 20, 7.4, 1.2, 0)
    # Electrician: raio
    raio = Pic(24)
    raio.pol((14.6, 1.4), (4.6, 13.4), (10.8, 13.4), (8.6, 22.8), (19.6, 9.6), (13, 9.6), (17.4, 1.4))
    # Diner Cook: frigideira com ovo
    ovo = Pic(24)
    ovo.bola(9.6, 13.6, 8.2).bola(9.6, 13.6, 6.6, 0).bola(9.2, 13.8, 4.6, ry=3.9).bola(10.2, 13.2, 1.9, 0).bola(10.2, 13.2, 1.1)
    ovo.linha(2.8, (16, 7.6), (21.6, 2.4))
    return [corre, mira, pic, cruz, moch, punho, serra, raio, ovo]


def extras():
    """14x14: na ordem de global.CLASSES.EXTRAS."""
    o = []

    def novo():
        o.append(Pic(14))
        return o[-1]
    # Critical Eye: olho com mira
    novo().pol((.6, 7), (4, 3.4), (7, 2.5), (10, 3.4), (13.4, 7), (10, 10.6), (7, 11.5), (4, 10.6)).bola(7, 7, 3.1, 0).bola(7, 7, 1.7)
    # Armor Breaker: escudo rachado
    novo().pol((1.6, 2), (7, .6), (12.4, 2), (12, 8), (7, 13.4), (2, 8)).linha(1.3, (8, 0), (5.8, 4.6), (8.6, 7), (6.4, 10), (7.4, 14), v=0)
    # Evasive: setas para o lado
    novo().linha(1.9, (2, 2.6), (6, 7), (2, 11.4)).linha(1.9, (7.4, 2.6), (11.4, 7), (7.4, 11.4))
    # Bloodthirst: gota
    novo().pol((7, .4), (10.4, 6), (11, 9), (3, 9), (3.6, 6)).bola(7, 9, 4.1).arco(7, 9, 2.6, 80, 170, 1.1, 0)
    # Lucky: dado
    novo().ret(1.4, 1.4, 12.6, 12.6, 2)
    for x, y in ((4.3, 4.3), (9.7, 4.3), (7, 7), (4.3, 9.7), (9.7, 9.7)):
        o[-1].bola(x, y, 1.15, 0)
    # Brawler: punho
    novo().ret(1.6, 3, 12.4, 9.6, 1.8).ret(3.4, 8, 10.8, 13, .8)
    for x in (4.3, 7, 9.7):
        o[-1].linha(.7, (x, 3), (x, 6.6), v=0)
    o[-1].linha(.7, (3, 7.6), (8.4, 7.6), v=0)
    # Quick Hands: raio
    novo().pol((8.6, .4), (2.6, 7.8), (6.4, 7.8), (5, 13.6), (11.6, 5.6), (7.6, 5.6))
    # Thick Skin: colete
    novo().pol((2, 1.4), (4.6, 1), (5.2, 3.8), (8.8, 3.8), (9.4, 1), (12, 1.4), (12.6, 5.6), (11.6, 13), (2.4, 13), (1.4, 5.6))
    o[-1].linha(.8, (7, 4), (7, 13), v=0).linha(.8, (3, 8.4), (11, 8.4), v=0)
    # Heavy Footed: peso
    novo().pol((3, 5), (11, 5), (13.2, 13), (.8, 13)).arco(7, 3.4, 2.7, 0, 360, 1.3)
    # Weatherproof: termômetro
    novo().ret(4.2, .6, 8.2, 9, 2).bola(6.2, 10.4, 3.1).ret(5.6, 3, 6.8, 9.6, .4, 0).bola(6.2, 10.4, 1.5, 0)
    o[-1].linha(1, (10, 2.4), (12.4, 2.4)).linha(1, (10, 5), (11.8, 5)).linha(1, (10, 7.6), (12.4, 7.6))
    # Light Eater: garfo e faca
    novo().linha(1.6, (4, 1.4), (4, 12.6)).linha(.9, (2, 1), (2, 4.6), (6, 4.6), (6, 1)).pol((9.2, 1), (11.8, 2.6), (11.8, 8), (9.2, 8)).linha(1.6, (10, 7), (10, 12.6))
    # Camel: cantil
    novo().bola(7, 8.4, 5.2).ret(5.4, .8, 8.6, 4, .5).arco(7, 8.4, 3.2, 100, 200, 1, 0)
    # Quiet Steps: bota com ondas cortadas
    novo().pol((1.4, 2), (5.6, 2), (5.8, 7.6), (9.8, 9), (10.2, 11.8), (1.4, 11.8)).arco(8.6, 5, 2, 280, 70, 1).arco(8.6, 5, 4.2, 285, 60, 1).linha(1.2, (7.4, 1), (13, 8.6), v=0)
    # Surefooted: degraus
    novo().pol((1, 13), (1, 10), (5, 10), (5, 6.6), (9, 6.6), (9, 3.2), (13, 3.2), (13, 13)).linha(1.2, (1.6, 6), (5, 2.4)).pol((3.2, 1), (6.6, .8), (6.2, 4.2))
    # Caretaker: chave inglesa
    novo().linha(2.5, (3, 11), (9.4, 4.6)).bola(9.8, 4.2, 3.5).pol((9.6, 4.4), (10.4, -.6), (14.6, 3.6), v=0).bola(2.9, 11.1, 1.9).bola(2.9, 11.1, .8, 0)
    return o


def divisas():
    """Três divisas: botão da tela de atributos no inventário."""
    p = Pic(12)
    for y in (1.6, 4.8, 8):
        p.linha(1.5, (1.4, y + 2.6), (6, y), (10.6, y + 2.6))
    return p


# ---------- folha de ícones ----------
FOLHA = (512, 256)
#            nome: (x, y, w, h, estados na vertical): 0 normal, 1 mouse em cima, 2 escolhido, 3 apagado
PLACAS = {'nav': (0, 0, 100, 34, 3), 'carta': (100, 0, 98, 34, 4), 'acao': (198, 0, 90, 16, 4), 'comprar': (288, 0, 158, 16, 4),
          'dep': (198, 64, 58, 14, 4), 'tir': (256, 64, 62, 14, 4), 'enc': (318, 64, 36, 14, 4), 'inv': (446, 0, 20, 18, 2),
          'mais': (466, 0, 11, 11, 4), 'volta': (477, 0, 11, 11, 2)}
BRASAO = (0, 140)   # 24x24, passo 24: linha 0 osso, linha 1 âmbar
EXTRA = (0, 190)    # 14x14, passo 14: linha 0 osso, 1 âmbar, 2 apagado
SELO = (354, 64)    # 9x9 do custo: ponto cheio, vazio


def placa(w, h, estado):
    if estado < 3:
        return E.placa(w, h, estado)
    a = E.tecido(w, h, CINTA * .5, .08)
    E.caixa(a, 1, 1, w - 2, h - 2, CINTA * .36)
    E.caixa(a, 0, 0, w, h, SOOT)
    return a


def icones():
    f = np.zeros((FOLHA[1] * K, FOLHA[0] * K, 4))

    def poe(a, x, y):
        a = a if a.shape[2] == 4 else E.opaco(a)
        h, w = a.shape[:2]
        x, y = x * K, y * K
        fundo = f[y:y + h, x:x + w]
        t = a[..., 3:4] / 255
        fim = t + fundo[..., 3:4] / 255 * (1 - t)
        fundo[..., :3] = (a[..., :3] * t + fundo[..., :3] * (fundo[..., 3:4] / 255) * (1 - t)) / np.maximum(fim, 1e-6)
        fundo[..., 3:4] = fim * 255
    for nome, (x, y, w, h, n) in PLACAS.items():
        for e in range(n):
            poe(placa(w, h, e), x, y + h * e)
    d = divisas()
    for e in (0, 1):
        x, y, w, h, _ = PLACAS['inv']
        E.emblema(f[(y + h * e) * K:(y + h * e + h) * K, x * K:(x + w) * K, :3], e)
        poe(pinta(d.masc(), EMBER if e else BONE), x + 4, y + h * e + 3)
        x, y, w, h, _ = PLACAS['volta']
        b = np.zeros((h * K, w * K, 3))
        E.desenho(b, 3, 3, E.SETA, EMBER if e else BONE)
        m = b.sum(2) > SOOT.sum() + 1
        alvo = f[(y + h * e) * K:(y + h * e + h) * K, x * K:(x + w) * K]
        alvo[m, :3] = b[m]
    mais = ['..#..', '..#..', '#####', '..#..', '..#..']
    visto = ['....#', '...##', '#.##.', '###..', '.#...']
    x, y, w, h, _ = PLACAS['mais']
    for e, (des, cor) in enumerate(((mais, BONE), (mais, EMBER), (visto, C(143, 212, 104)), (mais, CINZA * .7))):
        for i, l in enumerate(des):
            for j, c in enumerate(l):
                if c == '#':
                    py, px = (y + h * e + 3 + i) * K, (x + 3 + j) * K
                    f[py:py + K, px:px + K, :3] = cor
    for i, p in enumerate(brasoes()):
        for l, cor in enumerate((BONE, EMBER)):
            poe(pinta(p.masc(), cor), BRASAO[0] + 24 * i, BRASAO[1] + 24 * l)
    for i, p in enumerate(extras()):
        for l, cor in enumerate((BONE, EMBER, CINZA * .72)):
            poe(pinta(p.masc(), cor), EXTRA[0] + 14 * i, EXTRA[1] + 14 * l)
    for i, cor in enumerate((EMBER, C(84, 80, 58))):
        p = Pic(7)
        p.pol((3.5, .3), (6.7, 3.5), (3.5, 6.7), (.3, 3.5))
        poe(pinta(p.masc(), cor), SELO[0] + 9 * i, SELO[1])
    return f


# ---------- itens 16x16, pixel a pixel ----------
def pixels(linhas, cores):
    a = np.zeros((16, 16, 4))
    for y, l in enumerate(linhas):
        for x, c in enumerate(l):
            if c != '.':
                a[y, x] = (*cores[c], 255)
    return a


PE_DE_CABRA = ['............kk..',
               '...........kabk.',
               '..........kabkbk',
               '..........kakkbk',
               '..........kck.kk',
               '.........kabk...',
               '........kabk....',
               '.......kabk.....',
               '......kabk......',
               '.....kcbk.......',
               '....kabk........',
               '...kabk.........',
               '..kabk..........',
               '.kaab k.........'.replace(' ', ''),
               'kabkbk..........',
               'kkk.kk..........']
CORES_PE = {'k': (30, 12, 10), 'a': (206, 74, 48), 'b': (134, 34, 26), 'c': (150, 146, 140)}

# manual de campo: capa verde-oliva com divisas, fita vermelha e páginas gastas
MANUAL = ['................',
          '..kkkkkkkkkkk...',
          '.koggggggggggk..',
          '.kogggggggggdk..',
          '.koggggyyggggdk.',
          '.kogggyggyggddk.',
          '.koggyggggygddk.',
          '.koggggyyggggdk.',
          '.kogggyggyggddk.',
          '.koggyggggygddk.',
          '.kogggggggggddk.',
          '.kogwwwwwwwgddk.',
          '.kogggggggggddk.',
          '.kkpppppppppprk.',
          '..kpqpqpqpqpprk.',
          '...kkkkkkkkkkrk.']
CORES_MANUAL = {'k': (22, 20, 14), 'o': (58, 62, 36), 'g': (96, 104, 60), 'd': (74, 80, 46), 'y': (226, 178, 74), 'w': (186, 178, 142),
                'p': (222, 208, 172), 'q': (176, 158, 120), 'r': (156, 44, 32)}


def grava(a, *nome):
    p = os.path.join(RAIZ, *nome)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    Image.fromarray(np.clip(a, 0, 255).round().astype('uint8'), 'RGBA').save(p, optimize=True)
    print('/'.join(nome), a.shape[1], 'x', a.shape[0], os.path.getsize(p), 'bytes')


if __name__ == '__main__':
    inv = [(150 + 18 * c, 142 + 18 * l + (3 if l == 3 else 0)) for l in range(4) for c in range(9)]
    dep = [(167 + 52 * i, 74) for i in range(3)]
    grava(painel([(9, 21, 137, 196), (150, 21, 161, 116)], inv + dep), 'gui', 'atributos_fundo.png')
    grava(icones(), 'gui', 'classes_icones.png')
    grava(pixels(PE_DE_CABRA, CORES_PE), 'item', 'crowbar.png')
    grava(pixels(MANUAL, CORES_MANUAL), 'item', 'retraining_manual.png')
