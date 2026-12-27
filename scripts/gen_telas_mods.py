"""Telas de mods que ficavam no cinza de fábrica, desenhadas de novo com a chapa do pack Interface (scripts/gen_interface.py).
Da textura do mod só se medem posições: que caixa vai onde. Nenhum pixel alheio passa para o resultado.
Saem no pack Interface. O gen_interface.py apaga a pasta dele a cada vez e por isso chama este no fim.

  python scripts/gen_telas_mods.py <pasta com os jars>      gera tudo: caixas de loot, barris, AE2, TaCZ e Create
"""
import glob, io, os, sys, zipfile
import numpy as np
from PIL import Image
import gen_interface as G
SAL = os.path.join(G.RP, 'assets')
LISTA = [('doomsday_decoration-*.jar', 'doomsday_decoration/textures/screens/acrategui.png'), ('radiotowers-*.jar', 'radiotowers/textures/screens/airdrop_crategui.png')]


def mide(a):
    """painel e caixas afundadas: o canto de cima à esquerda de cada uma é uma linha escura sobre cinza médio"""
    L = a[..., 0].astype(int); op = a[..., 3] > 200; h, w = L.shape; d = op & (abs(L - 55) < 6); f = op & (abs(L - 139) < 6); c = []
    for y in range(h - 6):
        for x in range(w - 6):
            if not (d[y, x] and d[y, x + 1] and d[y + 1, x] and f[y + 1, x + 1]): continue
            W = 1; H = 1
            while x + W < w and f[y + 1, x + W]: W += 1
            while y + H < h and f[y + H, x + 1]: H += 1
            if W > 5 and H > 5: c.append([x, y, W + 1, H + 1])
    ys, xs = np.where(op); return dict(panel=[int(xs.min()), int(ys.min()), int(xs.max() - xs.min() + 1), int(ys.max() - ys.min() + 1)], cajas=c)


def dibuja(m, w, h, nombre):
    t = G.Tela(max(w, h), nombre); t.painel([m['panel']]); [t.poco(*c) for c in m['cajas']]; return t.a[:h * t.k, :w * t.k]


def barriles():
    """barris de 1 a 4 espaços do Sophisticated Storage (direitos reservados: só se usam os lugares), com o medidor de cheio"""
    t = G.Tela(256, 'barriles'); C = G.C
    def hueco(x, y, w, h): t.saliente(x, y, w, h, G.POCO * 1.7, G.BORDA * .8, G.SOMBRA); t.poco(x + 4, y + 4, w - 8, h - 8, G.POCO * .7)
    def medidor(x, y, h): t.poco(x, y, 5, h, C(12, 9, 8))
    for x, y, w, h in ((0, 0, 78, 82), (84, 0, 78, 41), (84, 41, 78, 41), (0, 82, 78, 41), (5, 123, 36, 41), (41, 123, 37, 41), (89, 82, 36, 41), (125, 82, 37, 41), (89, 123, 36, 41), (125, 123, 37, 41)): hueco(x, y, w, h)
    for x, y, h in ((79, 3, 73), (163, 5, 32), (163, 45, 32), (79, 87, 32), (0, 127, 32), (79, 127, 32), (84, 87, 32), (84, 127, 32), (163, 87, 32), (163, 127, 32)): medidor(x, y, h)
    for y in range(68):      # o cheio: vermelho em cima, depois âmbar e verde apagado
        w, f = (6, y / 14) if y < 28 else (3, 2); f = min(f, 2); a, b, c = C(156, 48, 28), C(206, 142, 44), C(122, 140, 62); t.cor(168, y, w, 1, a * (1 - f) + b * f if f < 1 else b * (2 - f) + c * (f - 1))
    return t.a


def salva(a, rel):
    p = os.path.join(SAL, rel); os.makedirs(os.path.dirname(p), exist_ok=True); Image.fromarray(a.clip(0, 255).round().astype('uint8')).save(p, optimize=True)


def gera(jars):
    for j, rel in LISTA:
        a = np.asarray(Image.open(io.BytesIO(zipfile.ZipFile(glob.glob(os.path.join(jars, j))[0]).read('assets/' + rel))).convert('RGBA')); h, w = a.shape[:2]; salva(dibuja(mide(a), w, h, rel), rel)
    salva(barriles(), 'sophisticatedstorage/textures/gui/limited_barrels.png')


def tudo(jars):
    import gen_telas_ae2, gen_telas_create, gen_telas_tacz
    gera(jars); gen_telas_ae2.gera(jars); gen_telas_tacz.gera(); gen_telas_create.gera()


if __name__ == '__main__':
    tudo(sys.argv[1])
