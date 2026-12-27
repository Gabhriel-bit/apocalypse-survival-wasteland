"""Gera o resource pack "Apocalypse Survival - Interface": GUI na paleta da capa (ferrugem, brasa, metal escuro).

Uso:  python -I scripts/gen_interface.py --vanilla CLIENTE_1.20.1.jar --mods PASTA_DOS_JARS
      python -I scripts/gen_interface.py --medir --mods PASTA_DOS_JARS     # refaz interface_layouts.json
(precisa de Pillow e numpy)

Três jeitos de fazer cada tela, conforme a licença:
  1. RECOLORIR (vanilla e mods de licença aberta: Mekanism, SecurityCraft, Apotheosis, Apothic Attributes e JEI, MIT;
     Curios, LGPL; Legendary Survival Overhaul, Immersive Aircraft e Iron Furnaces, GPL): os cinzas da GUI viram a
     nossa paleta.
     Licenças e créditos: CREDITS.txt dentro do pack.
  2. REDESENHAR (Sophisticated, Corpse, Ultimate Car Mod, inventário do Create, CoroUtil, Weather2, Mutant Monsters):
     a licença não deixa recolorir. Nenhum pixel desses mods é usado: scripts/interface_layouts.json guarda só
     posições e tamanhos (onde o mod põe os slots) e o desenho todo sai daqui.
  3. NÃO TOCAR: Immersive Engineering, AE2, TFMG, TaCZ, FTB e as telas próprias do Create.
Os títulos das telas são 0x404040 no código do jogo e sumiriam no painel escuro: o shader rendertype_text troca só essa
cor por osso, só na GUI. O AE2 (painel claro, sem licença para recolorir) recebe outra cor de texto pela paleta dele.
O JEI escreve em preto e em cinza 0x505050 / 0x808080. Clarear o preto no shader estragaria os livros e o contorno do
nível de XP, então as cores dele vão pelo mapa do próprio JEI (assets/jei/gui/colors.json, CORES_JEI abaixo).
"""
import argparse
import glob
import io
import json
import os
import shutil
import site
import sys
import zipfile

sys.path.append(site.getusersitepackages())
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RP = os.path.join(ROOT, 'pack', 'resourcepacks', 'Apocalypse Survival - Interface')
LAYOUTS = os.path.join(ROOT, 'scripts', 'interface_layouts.json')
K = 2     # pixels de textura por pixel de GUI nas telas grandes


def C(*a):
    return np.array(a, float)


SOOT, DARK, STEEL = C(16, 9, 7), C(38, 28, 24), C(66, 53, 47)
RUST0, RUST1, RUST2 = C(74, 30, 15), C(134, 60, 24), C(192, 96, 36)
FIRE, EMBER, BLOOD, BONE = C(240, 130, 34), C(255, 196, 84), C(122, 20, 14), C(232, 218, 190)
POCO, SOMBRA, BORDA, CINZA_BOTAO = C(38, 27, 22), C(17, 10, 8), C(138, 82, 46), C(150, 108, 78)
APAGADO = C(168, 146, 118)      # setas e desenhos vazios


# ---------------------------------------------------------------- ferramentas

def semente(s):
    h = 2166136261
    for c in str(s):
        h = ((h ^ ord(c)) * 16777619) & 0xffffffff
    return np.random.default_rng(h)


def noise(h, w, cell, r):
    """Ruído de valor periódico (emenda sem costura)."""
    gy, gx = max(1, round(h / cell)), max(1, round(w / cell))
    g = r.random((gy, gx))
    y, x = np.arange(h) / h * gy, np.arange(w) / w * gx
    y0, x0 = y.astype(int), x.astype(int)
    fy, fx = (y - y0)[:, None], (x - x0)[None]
    fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
    a, b = g[y0 % gy][:, x0 % gx], g[y0 % gy][:, (x0 + 1) % gx]
    c, d = g[(y0 + 1) % gy][:, x0 % gx], g[(y0 + 1) % gy][:, (x0 + 1) % gx]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


def fbm(h, w, cell, r, o=3):
    s = t = 0
    k = 1
    for i in range(o):
        s = s + k * noise(h, w, max(1, cell / 2 ** i), r)
        t += k
        k *= .55
    return s / t


def sm(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    return a * (1 - t[..., None]) + b * t[..., None]


def cheio(cor, h, w):
    return np.broadcast_to(cor, (h, w, 3)).astype(float)


def up(a, k):
    return a.repeat(k, 0).repeat(k, 1)


def lum(c):
    return c @ C(.299, .587, .114)


def sat(c):
    m = c.max(-1)
    return (m - c.min(-1)) / np.maximum(m, 1)


def metal(h, w, r, rust=.5):
    """Chapa escura com ferrugem: a textura base de tudo."""
    n, risc, g, f = fbm(h, w, 3, r), noise(h, w, 1, r), fbm(h, w, 26, r, 4), fbm(h, w, 7, r)
    b = mix(cheio(DARK, h, w), cheio(STEEL, h, w), n * .55 + risc * .2)
    k = sm(.62 - rust * .28, .80 - rust * .28, g * .6 + f * .4)
    q = mix(cheio(RUST0, h, w), cheio(RUST1, h, w), risc * .6 + f * .4)
    q = mix(q, cheio(RUST2, h, w), sm(.78, .97, risc) * sm(.45, .7, f))
    return mix(b, q, k * .85)


class Saida:
    n = 0

    @classmethod
    def png(cls, a, *rel):
        p = os.path.join(RP, 'assets', *rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        im = Image.fromarray(np.clip(a, 0, 255).round().astype('uint8'), 'RGBA')
        if min(im.size) >= 256:      # telas grandes: 256 cores bastam e o arquivo cai para um terço
            im = im.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
        im.save(p, optimize=True)
        cls.n += 1

    @staticmethod
    def texto(s, *rel):
        p = os.path.join(RP, *rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, 'w', encoding='utf-8', newline='\n') as f:
            f.write(s)


class Jars:
    """Lê as texturas direto dos jars, sem extrair nada."""

    def __init__(self, vanilla, mods):
        self.z = {}
        if vanilla:
            self.z['minecraft'] = self.z['realms'] = [zipfile.ZipFile(vanilla)]
        for j in sorted(glob.glob(os.path.join(glob.escape(mods), '*.jar'))) if mods else []:
            z = zipfile.ZipFile(j)
            for ns in {n.split('/')[1] for n in z.namelist() if n.startswith('assets/') and n.count('/') > 1}:
                if ns != 'minecraft':
                    self.z.setdefault(ns, []).append(z)      # um addon pode ter arquivos no namespace de outro mod

    def nomes(self, ns, prefixo):
        p = f'assets/{ns}/{prefixo}'
        return sorted({n[len(f'assets/{ns}/'):] for z in self.z[ns] for n in z.namelist() if n.startswith(p) and n.endswith('.png')})

    def bruto(self, ns, rel):
        n = f'assets/{ns}/{rel}'
        return next(z for z in self.z[ns] if n in z.namelist()).read(n)

    def tem(self, ns, rel):
        return any(f'assets/{ns}/{rel}' in z.namelist() for z in self.z[ns])

    def le(self, ns, rel):
        return np.asarray(Image.open(io.BytesIO(self.bruto(ns, rel))).convert('RGBA')).astype(float)


# ---------------------------------------------------------------- 1. recolorir

LX = [0, 40, 55, 85, 110, 139, 160, 185, 198, 215, 235, 255]
LC = np.array([(9, 5, 4), (18, 11, 9), SOMBRA, (40, 24, 17), POCO, (33, 23, 19), (52, 40, 34), (62, 49, 43),
               (64, 51, 45), (82, 60, 48), (112, 70, 44), (146, 88, 48)], float)


def simbolos(a):
    """Cinza de slot (139) que não forma um quadrado de slot: seta, contorno de item etc."""
    L = lum(a[..., :3])
    m = (L > 95) & (L < 160) & (sat(a[..., :3]) < .08) & (a[..., 3] > 200)
    im = Image.fromarray((m * 255).astype('uint8'))
    aberto = np.asarray(im.filter(ImageFilter.MinFilter(7)).filter(ImageFilter.MaxFilter(9))) > 0
    return m & ~aberto


def reskin(a, seed, k=K, rebites=True, forca=.34, manter=False, simb=True):
    s = up(simbolos(a), k) if simb else None
    r = semente(seed)
    a = up(a, k)
    h, w = a.shape[:2]
    c, al = a[..., :3], a[..., 3]
    L, S = lum(c), sat(c)
    g = np.stack([np.interp(L, LX, LC[:, i]) for i in range(3)], -1)
    painel = sm(150, 185, L) * (1 - sm(215, 232, L))
    g = mix(g, metal(h, w, r, forca) * 1.12, painel)
    poco = (L > 125) & (L < 150)
    g = np.where(poco[..., None], g * (.86 + .28 * noise(h, w, 2, r))[..., None], g)
    if simb:
        g = np.where(s[..., None], APAGADO, g)
    out = mix(c if manter else c * C(.92, .80, .70), g, 1 - sm(.10, .28, S))
    if rebites:
        poe_rebites(out, al, painel, k)
    return np.dstack([out, al])


def rebite(o, y, x, k):
    o[y:y + 2 * k, x:x + 2 * k, :3] = C(104, 84, 70)
    o[y + 2 * k:y + 3 * k, x:x + 2 * k, :3] = SOOT
    o[y:y + k, x:x + k, :3] = C(170, 132, 100)


def poe_rebites(out, al, painel, k):
    h, w = al.shape
    op = al > 200
    if h < 60 * k or w < 60 * k or not (op[2 * k, 40 * k] and op[8 * k, 8 * k]):
        return
    lin, col = np.where(op[:, 40 * k])[0], np.where(op[20 * k])[0]
    y1 = lin[np.argmax(np.diff(np.r_[lin, 10 ** 6]) > 1)]
    x1 = col[np.argmax(np.diff(np.r_[col, 10 ** 6]) > 1)]
    for y, x in ((4 * k, 4 * k), (4 * k, x1 - 5 * k), (y1 - 5 * k, 4 * k), (y1 - 5 * k, x1 - 5 * k)):
        if 0 < y < h - 3 * k and 0 < x < w - 3 * k and painel[y:y + 2 * k, x:x + 2 * k].mean() > .8:
            rebite(out, y, x, k)


def clareia(a, cor=APAGADO):
    """Desenho escuro feito para fundo claro (slot vazio, ícone preto): vira osso apagado."""
    L = lum(a[..., :3])
    m = (sat(a[..., :3]) < .25)[..., None]
    o = np.where(m, cor * (.74 + .26 * (L / max(L.max(), 1)))[..., None], a[..., :3])
    return np.dstack([o, a[..., 3]])


def tom(a, des=.45, claro=.92, tinta=C(1.08, .92, .76)):
    c = a[..., :3]
    return np.dstack([(c * (1 - des) + lum(c)[..., None] * des) * claro * tinta, a[..., 3]])


# ---------------------------------------------------------------- botões, hotbar e barras (desenho próprio)

def placa(w, h, estado, r, k=K):
    """Chapa parafusada de w x h px de GUI. estado: 0 desligado, 1 normal, 2 mouse em cima (brasa)."""
    W, H = w * k, h * k
    m = metal(H, W, r, [.25, .55, .62][estado]) * (1.28 - .5 * np.linspace(0, 1, H))[:, None, None]
    if estado == 0:
        m = m * .5
    if estado == 2:
        m = m * 1.2 + np.exp(-((1 - np.linspace(0, 1, H)) / .34) ** 2)[:, None, None] * C(130, 52, 6)

    def borda(i, cor, lados):
        i *= k
        if 't' in lados:
            m[i:i + k, i:W - i] = cor
        if 'b' in lados:
            m[H - i - k:H - i, i:W - i] = cor
        if 'l' in lados:
            m[i:H - i, i:i + k] = cor
        if 'r' in lados:
            m[i:H - i, W - i - k:W - i] = cor
    borda(1, [C(20, 13, 11), C(52, 24, 13), FIRE][estado], 'br')
    borda(1, [C(48, 36, 31), C(158, 88, 44), EMBER][estado], 'tl')
    borda(0, [C(8, 5, 4), C(10, 6, 5), C(90, 34, 6)][estado], 'tblr')
    if w >= 40 and h >= 14 and estado:
        for x in (4, w - 6):
            for y in (4, h - 6):
                rebite(m, y * k, x * k, k)
                m[(y + 2) * k:(y + 3) * k, x * k:(x + 2) * k] = SOOT
    return np.dstack([m, np.full((H, W), 255.)])


def icone_em_placa(velho, e, r, k, limiar):
    """Botão 20x20 do vanilla: chapa nova + o desenho claro (ou colorido) dele em osso."""
    b = placa(20, 20, e, r, k)
    c = velho[..., :3]
    L = lum(c)
    m = np.zeros(L.shape, bool)
    d = 3 * k
    m[d:-d, d:-d] = ((L > limiar) | (sat(c) > .25))[d:-d, d:-d]
    b[..., :3] = np.where(m[..., None], mix(cheio(RUST0, *L.shape), cheio(BONE, *L.shape), np.clip(L / 235, 0, 1)), b[..., :3])
    return b


def widgets(j):
    a, r, k = j.le('minecraft', 'textures/gui/widgets.png'), semente('w'), K
    o = up(a, k)
    for e, y in ((0, 46), (1, 66), (2, 86)):
        o[y * k:(y + 20) * k, :200 * k] = placa(200, 20, e, r)

    def barra(w, h, furos):
        m = np.dstack([metal(h * k, w * k, r, .6), np.full((h * k, w * k), 255.)])
        m[:k, :, :3] = m[-k:, :, :3] = m[:, :k, :3] = m[:, -k:, :3] = C(8, 5, 4)
        for x, y in furos:
            q = m[y * k:(y + 18) * k, x * k:(x + 18) * k]
            q[..., :3] = C(28, 18, 15) * (.8 + .5 * noise(18 * k, 18 * k, 2, r))[..., None]
            q[..., 3] = 225
            q[:k, :, :3] = q[:, :k, :3] = C(10, 6, 5)
            q[-k:, :, :3] = q[:, -k:, :3] = RUST1 * .8
        return m
    o[:22 * k, :182 * k] = barra(182, 22, [(2 + 20 * i, 2) for i in range(9)])
    s = np.zeros((24 * k, 24 * k, 4))
    s[..., :3] = mix(cheio(FIRE, 24 * k, 24 * k), cheio(EMBER, 24 * k, 24 * k), noise(24 * k, 24 * k, 6, r))
    s[..., 3] = 255
    s[:k, :, :3] = s[-k:, :, :3] = s[:, :k, :3] = s[:, -k:, :3] = C(40, 12, 4)
    s[3 * k:21 * k, 3 * k:21 * k] = 0
    o[22 * k:46 * k, :24 * k] = s
    # mão secundária: 24,23 (22x22) e 60,23 (22x22), com a mesma borda da hotbar
    for x in (24, 60):
        o[22 * k:46 * k, x * k:(x + 29) * k] = 0
        o[23 * k:45 * k, x * k:(x + 22) * k] = barra(22, 22, [(2, 2)])
    for x, y, e, lim in [(0, 106, 1, 170), (0, 126, 2, 170)] + [(20 * i, 146 + 20 * n, (1, 2, 0)[n], 205) for i in (0, 1) for n in (0, 1, 2)]:
        o[y * k:(y + 20) * k, x * k:(x + 20) * k] = icone_em_placa(up(a[y:y + 20, x:x + 20], k), e, r, k, lim)
    Saida.png(o, 'minecraft/textures/gui/widgets.png')


def rampa(L, *cs):
    xs, cs = np.linspace(0, 255, len(cs)), np.array(cs)
    return np.stack([np.interp(L, xs, cs[:, i]) for i in range(3)], -1)


def icons(j):
    a = j.le('minecraft', 'textures/gui/icons.png')
    c = a[..., :3]
    L, S, o = lum(c), sat(c), a.copy()
    y, x = np.mgrid[:256, :256]

    def R(x0, y0, x1, y1):
        return (x >= x0) & (x < x1) & (y >= y0) & (y < y1)

    def ap(m, v):
        o[..., :3] = np.where(m[..., None], v, o[..., :3])
    vazio = rampa(L * 2, C(8, 5, 4), C(46, 30, 24), C(90, 60, 44))
    verm = (c[..., 0] > c[..., 1] * 1.6) & (S > .4)
    ap((R(52, 0, 70, 9) | R(52, 45, 70, 54)) & verm, rampa(L * 1.5, C(40, 4, 4), C(120, 14, 10), C(196, 34, 20), C(255, 120, 70)))
    ap((R(16, 0, 52, 9) | R(16, 45, 52, 54)) & (S < .3) & (L < 90), rampa(L * 2, C(8, 5, 4), C(52, 30, 22), C(80, 50, 36)))
    ap(R(16, 9, 43, 18) & (L > 30), rampa(L, C(20, 14, 12), C(96, 76, 62), C(206, 176, 142)))
    ap(R(0, 64, 182, 69) | R(0, 84, 182, 89), vazio)
    ap(R(0, 69, 182, 74), rampa(L, C(70, 18, 4), C(214, 92, 20), C(255, 200, 90)))
    ap(R(0, 89, 182, 94), rampa(L, C(60, 8, 6), C(170, 30, 16), C(250, 120, 60)))
    ap(R(0, 176, 44, 224) & (S > .3), rampa(L, C(70, 20, 6), C(220, 100, 24), C(255, 190, 80)))
    Saida.png(o, 'minecraft/textures/gui/icons.png')


# telas vanilla: recolorir; "tom" = só o tom (papel, fotos, ícones coloridos); "igual" = cópia do vanilla, para
# ficar por cima de outro pack que o jogador ligue embaixo
VAN_TOM = ('book.png', 'advancements/backgrounds/', 'presets/', 'stream_indicator', 'spectator_widgets', 'resource_packs',
           'world_selection', 'server_selection', 'realms/')
VAN_FORA = ('title/', 'hanging_signs/', 'widgets.png', 'icons.png', 'options_background', 'light_dirt_background',
            'accessibility.png', 'report_button', 'slider.png', 'chat_tags', 'info_icon', 'footer_separator', 'header_separator', 'checkmark', 'unseen_notification')


def vanilla(j):
    widgets(j)
    icons(j)
    for rel in j.nomes('minecraft', 'textures/gui/'):
        n = rel[len('textures/gui/'):]
        if any(n.startswith(p) for p in VAN_FORA):
            continue
        a = j.le('minecraft', rel)
        if n == 'bars.png':
            o = tom(a, .15, .95)
        elif any(n.startswith(p) for p in VAN_TOM):
            o = tom(a, .30)
        else:
            o = reskin(a, n, K, manter=n in ('toasts.png', 'recipe_button.png'))
        Saida.png(o, 'minecraft', rel)
    fundo = np.dstack([metal(32, 32, semente('opt'), .45) * 1.3, np.full((32, 32), 255.)])
    Saida.png(fundo, 'minecraft/textures/gui/options_background.png')
    Saida.png(np.dstack([fundo[..., :3] * 1.35, fundo[..., 3]]), 'minecraft/textures/gui/light_dirt_background.png')
    for n in ('accessibility', 'report_button'):
        a = j.le('minecraft', f'textures/gui/{n}.png')
        o, r = up(a, K), semente(n)
        for l in range(3):
            v = up(a[l * 20:l * 20 + 20, :20], K)
            if v[..., 3].max():
                o[l * 20 * K:(l + 1) * 20 * K, :20 * K] = icone_em_placa(v, (1, 2, 0)[l], r, K, 190)
        Saida.png(o, f'minecraft/textures/gui/{n}.png')
    # controle deslizante: trilho, trilho em foco, pega, pega em foco
    o, r = up(j.le('minecraft', 'textures/gui/slider.png'), K), semente('slider')
    for i, e in enumerate((0, 0, 1, 2)):
        o[i * 20 * K:(i + 1) * 20 * K, :200 * K] = placa(200, 20, e, r)
    q = o[20 * K:40 * K, :200 * K]
    q[:K, :, :3] = q[-K:, :, :3] = q[:, :K, :3] = q[:, -K:, :3] = EMBER
    Saida.png(o, 'minecraft/textures/gui/slider.png')
    for rel in j.nomes('realms', 'textures/gui/'):
        Saida.png(tom(j.le('realms', rel), .25), 'realms', rel)
    for rel in j.nomes('minecraft', 'textures/item/empty_'):
        Saida.png(clareia(j.le('minecraft', rel), C(112, 90, 74)), 'minecraft', rel)
    for rel in j.nomes('minecraft', 'textures/mob_effect/'):
        Saida.png(tom(j.le('minecraft', rel), .12, .97), 'minecraft', rel)
    # fonte vanilla: o painel de dias (hud_dias.js) mede as linhas por ela
    for f in ('ascii', 'ascii_sga'):
        Saida.png(j.le('minecraft', f'textures/font/{f}.png'), f'minecraft/textures/font/{f}.png')


# ---------------------------------------------------------------- mods de licença aberta

def mods_abertos(j):
    def lote(ns, rels, k=K, **kw):
        for rel in rels:
            Saida.png(reskin(j.le(ns, rel), ns + rel, k, **kw), ns, rel)
    lote('securitycraft', [n for n in j.nomes('securitycraft', 'textures/gui/container/') if 'sentry_icons' not in n], manter=True)
    lote('apotheosis', ['textures/gui/' + n + '.png' for n in ('enchanting_info', 'enchanting_jei', 'enchanting_table', 'fletching_table',
                                                             'gem_cutting_jei', 'salvage_jei', 'smithing_jei', 'spawner_jei')], manter=True)
    lote('attributeslib', ['textures/gui/attributes_gui.png'], manter=True)
    lote('curios', ['textures/gui/inventory.png', 'textures/gui/inventory_revamp.png'], manter=True)
    for rel in j.nomes('curios', 'textures/slot/'):
        Saida.png(clareia(j.le('curios', rel), C(112, 90, 74)), 'curios', rel)
    lote('legendarysurvivaloverhaul', ['textures/gui/' + n + '_screen.png' for n in ('cooler', 'heater', 'sewing_table', 'body_health')], manter=True)
    lote('immersive_aircraft', ['textures/gui/container/inventory.png'], manter=True)
    iron_furnaces(j)
    # JEI: sprites pequenos num atlas próprio, por isso 1x
    pre = 'textures/gui/sprites/'
    r = semente('jei')
    for rel in j.nomes('jei', pre):
        n = rel[len(pre):-4]
        a = j.le('jei', rel)
        est = {'button_disabled': 0, 'button_enabled': 1, 'button_pressed': 1, 'button_highlight': 2, 'button_pressed_highlight': 2}.get(n)
        if est is not None:
            o = placa(20, 20, est, r, 1)
            if 'pressed' in n:
                o[1:-1, 1:-1, :3] *= .75
        elif n.startswith('icons/'):
            if n[6:] in ('info', 'flame', 'config_button_cheat', 'recipe_bookmark', 'list_badge', 'tag_badge'):
                continue
            o = clareia(a)
        elif 'shadow' in n or n in ('completion_overlay_background', 'search_background', 'recipe_arrow_filled', 'brewing_stand_blaze_heat'):
            continue
        elif n == 'recipe_arrow' or n == 'recipe_plus_sign':
            o = clareia(a)
        else:
            o = reskin(a, n, 1, rebites=False, manter=True, simb=min(a.shape[:2]) > 30)
        Saida.png(o, 'jei', rel)
    mekanism(j)


def iron_furnaces(j):
    """Fornos, aquecedor, gerador e página do JEI. As barras de energia e as chamas coloridas ficam (são o sinal do tier)."""
    ns, pre = 'ironfurnaces', 'textures/gui/'
    for rel in j.nomes(ns, pre):
        n = rel[len(pre):]
        a = j.le(ns, rel)
        # folha de botões e fundo do JEI: sem rebites; na folha, o cinza é fundo de botão, menos nas duas engrenagens
        folha = n == 'widgets.png'
        o = reskin(a, ns + rel, K, manter=True, rebites=n not in ('widgets.png', 'jei.png'), simb=not folha)
        if folha:
            claro = reskin(a, ns + rel, K, manter=True, rebites=False)
            for x, y, w, h in ((4, 32, 16, 18), (41, 59, 15, 14)):
                q = a[y:y + h, x:x + w, :3]
                fundo = np.abs(q - q[-1, 0]).max(-1) < 3        # o cinza em volta da engrenagem continua escuro
                m = np.zeros(a.shape[:2], bool)
                m[y:y + h, x:x + w] = ~fundo
                o[up(m, K)] = claro[up(m, K)]
        elif n.startswith('furnace') and 'generator' not in n:      # seta de progresso cheia, à direita do painel
            y0, y1 = (0, 22) if n == 'furnace_factory.png' else (14, 31)
            cheia = lum(a[..., :3]) > 250
            cheia[:, :176] = cheia[:y0] = cheia[y1:] = False
            o[up(cheia, K), :3] = EMBER
        Saida.png(o, ns, rel)


MEK_FORA = ('hud/', 'radial/', 'icons/', 'warning', 'blur', 'color_picker', 'compass', 'transparency_grid', 'shadow', 'digital', 'button_digital', 'slot/digital', 'slot/overlay', 'arrow_selection', 'tabs/energy_info_',
            'tabs/heat_info_', 'tabs/warning', 'slot/output_warning', 'slot/output_large_warning', 'slot/output_wide_warning', 'state_holder', 'bar/')


def mekanism(j):
    r = semente('mek')
    for ns in ('mekanism', 'mekanismgenerators'):
        for rel in j.nomes(ns, 'gui/'):
            n = rel[4:]
            a = j.le(ns, rel)
            op = a[..., 3] > 60
            if n.startswith('holder_'):      # moldura das abas: o mod pinta por cima (vermelho, verde...)
                Saida.png(np.dstack([a[..., :3] * C(.66, .47, .34), a[..., 3]]), ns, rel)
                continue
            if any(n.startswith(p) for p in MEK_FORA) or not op.any():
                continue
            L, S = lum(a[..., :3])[op], sat(a[..., :3])[op]
            if n == 'button.png':
                o = np.vstack([placa(200, 20, e, r, 1) for e in (0, 1, 2)])
            elif L.mean() < 95 and op.mean() < .85 and (max(a.shape[:2]) <= 40 or n.startswith('gauge/') or n.endswith('_arrow.png')):
                o = clareia(a)       # ícones pretos
            elif S.mean() > .35 and n != 'button.png':
                continue             # desenho colorido: fica
            else:
                o = reskin(a, n, 1, rebites=False, manter=True, simb=n.startswith('progress/'))
            Saida.png(o, ns, rel)
    # cores do texto do Mekanism: um mapa de cores do próprio mod (um pixel por cor)
    t = j.le('mekanism', 'textures/colormap/gui_text.png')
    for i, cor in enumerate([(232, 218, 190), (214, 170, 122), (170, 146, 122), (255, 176, 72), (255, 244, 224), (120, 100, 86)]):
        t[0, i, :3] = cor
    Saida.png(t, 'mekanism/textures/colormap/gui_text.png')


# ---------------------------------------------------------------- 2. redesenhar (só coordenadas)

class Tela:
    """Desenha painéis e slots por coordenadas de GUI."""

    def __init__(self, lado, seed, k=K):
        self.k, self.r = k, semente(seed)
        self.a = np.zeros((lado * k, lado * k, 4))
        self.m = metal(lado * k, lado * k, self.r, .34) * 1.12

    def reg(self, x, y, w, h):
        k = self.k
        return self.a[y * k:(y + h) * k, x * k:(x + w) * k]

    def cor(self, x, y, w, h, c, al=255):
        q = self.reg(x, y, w, h)
        q[..., :3], q[..., 3] = c, al

    def painel(self, rects, rebites=True):
        """União de retângulos: contorno de fuligem, bisel de ferrugem e cantos cortados."""
        k = self.k
        n = self.a.shape[0]
        m = np.zeros((n // k + 4, n // k + 4), bool)
        for x, y, w, h in rects:
            q = m[y + 2:y + h + 2, x + 2:x + w + 2]
            q[:] = True
        for x, y, w, h in rects:      # canto cortado só onde é canto externo
            for cy, cx, vy, vx in ((y, x, -1, -1), (y, x + w - 1, -1, 1), (y + h - 1, x, 1, -1), (y + h - 1, x + w - 1, 1, 1)):
                if not m[cy + 2 + vy, cx + 2] and not m[cy + 2, cx + 2 + vx]:
                    m[cy + 2, cx + 2] = False

        def come(b):
            return b & np.roll(b, 1, 0) & np.roll(b, -1, 0) & np.roll(b, 1, 1) & np.roll(b, -1, 1)
        d1 = come(m)
        d2 = come(d1)
        d3 = come(d2)
        luz = d1 & ~(np.roll(d1, 1, 0) & np.roll(d1, 1, 1))
        luz2 = d2 & ~d3 & ~(np.roll(d2, 1, 0) & np.roll(d2, 1, 1))
        som = (d1 & ~d3) & ~(np.roll(np.roll(d1, -2, 0), -2, 1)) & ~luz
        t = lambda b: up(b[2:-2, 2:-2], k)
        P = self.a
        P[t(m)] = (9, 5, 4, 255)
        P[t(d1), :3] = self.m[t(d1)]
        P[t(som), :3] = C(40, 24, 17)
        P[t(luz2), :3] = P[t(luz2), :3] * .5 + C(112, 70, 44) * .5
        P[t(luz), :3] = BORDA
        if rebites:
            x, y, w, h = rects[0]
            x2, y2, w2, h2 = rects[-1]
            for px, py in ((x + 4, y + 4), (x + w - 6, y + 4), (x2 + 4, y2 + h2 - 6), (x2 + w2 - 6, y2 + h2 - 6)):
                rebite(P, py * k, px * k, k)

    def poco(self, x, y, w, h, c=POCO, borda=BORDA):
        """Slot, medidor ou caixa afundada."""
        q = self.reg(x, y, w, h)
        k = self.k
        q[..., :3] = c * (.86 + .28 * noise(q.shape[0], q.shape[1], 2, self.r))[..., None]
        q[..., 3] = 255
        q[-k:, :, :3] = q[:, -k:, :3] = borda
        q[:k, :-k, :3] = q[:-k, :k, :3] = SOMBRA

    def saliente(self, x, y, w, h, c, luz, som, contorno=None):
        q = self.reg(x, y, w, h)
        k = self.k
        q[..., :3] = c * (.88 + .24 * noise(q.shape[0], q.shape[1], 2, self.r))[..., None]
        q[..., 3] = 255
        i = k if contorno is not None else 0
        H, W = q.shape[:2]
        q[H - i - k:H - i, i:W - i, :3] = q[i:H - i, W - i - k:W - i, :3] = som
        q[i:i + k, i:W - i - k, :3] = q[i:H - i - k, i:i + k, :3] = luz
        if contorno is not None:
            q[:k, :, :3] = q[-k:, :, :3] = q[:, :k, :3] = q[:, -k:, :3] = contorno

    def desenho(self, x, y, linhas, cores):
        """Pixel art em texto: uma letra por pixel de GUI."""
        for dy, l in enumerate(linhas):
            for dx, ch in enumerate(l):
                if ch in cores:
                    self.cor(x + dx, y + dy, 1, 1, cores[ch])

    def seta(self, x, y, w, h, c):
        """Seta para a direita que ocupa a caixa w x h."""
        meio = h // 2
        ponta = meio + 1
        self.cor(x, y + meio - 1, w - ponta, 3, c)
        for i in range(ponta):
            alt = meio - i
            self.cor(x + w - ponta + i, y + meio - alt, 1, 2 * alt + 1, c)

    def gradiente(self, x, y, w, h, cs):
        q = self.reg(x, y, w, h)
        xs = np.linspace(0, 1, q.shape[1])
        cs = np.array(cs, float)
        q[..., :3] = np.stack([np.interp(xs, np.linspace(0, 1, len(cs)), cs[:, i]) for i in range(3)], -1)[None]
        q[..., 3] = 255
        q[:self.k, :, :3] *= 1.25
        q[-self.k:, :, :3] *= .6

    def fluido(self, x, y, w, h, c):
        q = self.reg(x, y, w, h)
        q[..., :3] = C(*c) * (.80 + .35 * noise(q.shape[0], q.shape[1], 5, self.r))[..., None]
        q[..., 3] = 255
        q[:, :self.k, :3] *= 1.25


LUZ_BOTAO, SOM_BOTAO = C(198, 150, 108), C(92, 58, 38)
CHAMA_VAZIA = ['.....x........', '..x..x....x...', '..x...x...xx..', '...x..xx...x..', '..xx..xx..xx..', '.xx..xx..xx...', '.xx..xx..xx...',
               '.xx...xx..xx..', '..xx..xx..xx..', '.xxx.xxx.xxx..', '.xxx.xxx.xxx..', '..x...x...x...']
CHAMA = ['.....o........', '..o..o....o...', '..o...o...oo..', '...a..oa...o..', '..oa..ao..ao..', '.oa..oa..oa...', '.ab..ab..ab...',
         '.ab...ab..ab..', '..bb..bb..bb..', '.abb.abb.abb..', '.bbb.bbb.bbb..', '..b...b...b...']


def redesenhados(j, layouts):
    for chave, l in layouts.items():
        ns, rel = chave.split(':')
        t = Tela(l['lado'], chave)
        t.painel(l['painel'])
        for c in l['caixas']:
            t.poco(*c, *((C(6, 4, 4),) if l.get('visor') == c else ()))
        for s in l.get('setas', []):
            t.seta(*s, APAGADO)
        extra = EXTRAS.get(rel.split('/')[-1][:-4])
        if extra:
            extra(t)
        Saida.png(t.a, ns, rel)
    controles_sophisticated()
    # grade de slots do Sophisticated: 12 x 12 slots de 18 px
    t = Tela(256, 'slots')
    for y in range(12):
        for x in range(12):
            t.poco(x * 18, y * 18, 18, 18)
    Saida.png(t.a, 'sophisticatedcore/textures/gui/slots_background.png')


OSSO_FRACO = C(112, 90, 74)
VERMELHO, AMBAR, OLIVA, AZUL = (170, 26, 14), (236, 148, 34), (118, 132, 44), (52, 96, 140)


def carro(t):
    for i, cs in enumerate(([VERMELHO, AMBAR, OLIVA],) * 3 + ([AZUL, OLIVA, AMBAR, VERMELHO],)):
        t.gradiente(176, 10 * i, 72, 10, cs)
    # galão, bateria e peça: contornos dos slots de abastecer, carregar e consertar
    t.desenho(99, 67, ['....xxxxx....', '.x..x...x....', '..x.xxxxxxxx.', '...xx......x.', '....x.x..x.x.', '....x..xx..x.', '....x..xx..x.', '....x.x..x.x.',
                       '....x......x.', '....xxxxxxxx.'], {'x': OSSO_FRACO})
    t.desenho(118, 69, ['.xx......xx.', 'xxxxxxxxxxxx', 'x..........x', 'x.....x..x.x', 'x.xx.xxx...x', 'x.....x....x', 'x..........x', 'xxxxxxxxxxxx'], {'x': OSSO_FRACO})
    t.desenho(138, 69, ['.xxxxxx.', 'x......x', 'xxxxxxxx', 'x......x', 'x.xxxx.x', 'x......x', 'xxxxxxxx', 'x......x', '.xxxxxx.'], {'x': OSSO_FRACO})


def oficina(t):
    t.gradiente(176, 0, 72, 10, [VERMELHO, AMBAR, OLIVA])
    t.desenho(52, 63, ['....xx....', '....xx....', '....xx....', '....xx....', '....xx....', '...xxxx...', '...xxxx...', '...xxxx...', '...xxxx...', '....xx....'], {'x': OSSO_FRACO})
    t.desenho(82, 63, ['.......xx..x', '......xx..xx', '......xx.xxx', '......xxxxx.', '.....xxxxx..', '....xxx.....', '...xxx......', '..xxx.......', '.xxx........', '.xx.........'], {'x': OSSO_FRACO})
    t.desenho(112, 63, ['...xxxxxxx..', '..xxxxxxxxx.', '...xxxxxxx..', '.....xx.....', '.....xx.....', '.....xx.....', '.....xx.....', '.....xx.....', '.....xx.....', '.....xx.....'], {'x': OSSO_FRACO})


def posto(t):
    """Bomba de combustível: caixa de ferrugem com visor, mangueira e base."""
    t.saliente(17, 17, 38, 72, C(110, 44, 24), C(176, 88, 44), C(52, 22, 14), SOOT)
    t.poco(22, 22, 28, 26, C(20, 26, 22))
    t.cor(24, 54, 24, 3, C(214, 150, 40))
    for i in range(0, 24, 6):
        t.cor(24 + i, 54, 3, 3, SOOT)
    t.cor(12, 88, 48, 4, C(46, 34, 29))
    t.cor(12, 88, 48, 1, C(120, 92, 74))
    t.cor(13, 26, 4, 14, SOOT)
    for y in range(40, 78):
        t.cor(10 if y > 52 else 12, y, 2, 1, C(24, 16, 14))
    t.cor(10, 78, 7, 2, C(24, 16, 14))
    t.cor(15, 58, 2, 21, C(24, 16, 14))
    t.saliente(17, 98, 18, 18, CINZA_BOTAO, LUZ_BOTAO, SOM_BOTAO, SOOT)


def fluidos(*cores, seta=True):
    def f(t):
        if seta:
            t.seta(177, 1, 22, 15, EMBER)
        for i, c in enumerate(cores):
            t.fluido(176 + 16 * i, 17, 16, 57, c)
    return f


ENERGIA, OLEO, METANOL, MISTURA, BIO, GLICERINA = (196, 40, 16), (176, 140, 40), (176, 160, 170), (206, 184, 130), (214, 190, 110), (92, 60, 104)


def corpo(t):
    for x, y in ((177, 3), (177, 12)):       # transferir tudo: seta dupla
        t.desenho(x, y, ['...x........x...', '..xx........xx..', '.xxxxxxxxxxxxxx.', '.xxxxxxxxxxxxxx.', '..xx........xx..', '...x........x...'], {'x': BONE if y == 3 else EMBER})


def visor_inventario_create(t):
    # bico do inventário do Create, que aponta para a tela dele
    for i in range(8):
        t.cor(44 + i, 98 + i, 16 - 2 * i, 1, t.m[4, 4])
        t.cor(44 + i, 98 + i, 1, 1, BORDA)
        t.cor(59 - i, 98 + i, 1, 1, C(40, 24, 17))


def creeper(t):
    t.gradiente(0, 166, 146, 10, [BLOOD, FIRE])      # vida do creeper


EXTRAS = {
    'gui_car': carro, 'gui_car_workshop_repair': oficina, 'gui_gas_station': posto, 'gui_corpse': corpo,
    'gui_backmix_reactor': fluidos(ENERGIA, OLEO, METANOL, MISTURA), 'gui_blastfurnace': fluidos(ENERGIA, METANOL),
    'gui_oil_mill': fluidos(ENERGIA, OLEO), 'gui_generator': fluidos(ENERGIA, BIO, seta=False),
    'gui_split_tank': fluidos(MISTURA, GLICERINA, BIO), 'player_inventory': visor_inventario_create,
}


def controles_sophisticated():
    """gui_controls.png do Sophisticated Core: folha de peças, desenhada por coordenadas."""
    t = Tela(256, 'controles')
    k = t.k
    # coluna de upgrades (28 x 198) com o poço dos slots, e a tampa de baixo em 0,198 (25 x 6)
    t.painel([(0, 0, 28, 198)], rebites=False)
    t.poco(5, 5, 18, 188)
    pe = t.reg(0, 192, 25, 6).copy()
    t.reg(0, 198, 25, 6)[:] = pe
    # chave liga/desliga encostada na coluna: 9 x 18
    aux = Tela(64, 'chave')
    aux.painel([(0, 0, 20, 18)], rebites=False)
    aux.poco(4, 4, 4, 10)
    t.reg(0, 204, 9, 18)[:] = aux.reg(0, 0, 9, 18)
    t.painel([(128, 0, 128, 255)], rebites=False)       # painel das configurações
    t.painel([(85, 24, 32, 32)], rebites=False)
    normal = lambda *q, cont=SOOT: t.saliente(*q, CINZA_BOTAO, LUZ_BOTAO, SOM_BOTAO, cont)
    mouse = lambda *q: t.saliente(*q, CINZA_BOTAO * 1.15, C(224, 176, 124), SOM_BOTAO, EMBER)
    normal(29, 0, 18, 18)
    mouse(47, 0, 18, 18)
    t.poco(65, 0, 6, 12)
    t.poco(71, 0, 6, 12, CINZA_BOTAO)
    t.cor(77, 0, 16, 16, C(255, 190, 110), 64)
    t.saliente(93, 0, 24, 24, C(96, 98, 58), C(156, 156, 98), C(48, 48, 30), SOOT)   # moldura do slot com memória
    t.reg(97, 4, 16, 16)[:] = 0
    normal(30, 19, 10, 10, cont=None)
    mouse(41, 18, 12, 12)
    normal(53, 18, 8, 12, cont=None)
    mouse(61, 18, 8, 12)
    normal(69, 18, 16, 12, cont=None)
    mouse(63, 30, 16, 12)
    t.poco(29, 30, 18, 54)                       # tanque
    for i, y in enumerate(range(30, 48, 3)):     # escala do tanque
        n = 4 if i % 3 == 0 else 2
        t.cor(47, y, n, 1, APAGADO)
        t.cor(63 - n, y, n, 1, APAGADO)
    t.cor(47, 48, 16, 7, C(46, 34, 29))          # bornes da bateria
    t.reg(51, 50, 8, 4)[:] = 0
    t.cor(48, 50, 4, 4, FIRE)
    t.cor(58, 50, 4, 4, FIRE)
    for i in range(3):
        t.cor(47, 56 + 6 * i, 16, 6, C(22, 14, 12))
        t.cor(48, 57 + 6 * i, 14, 3, C(40, 27, 22))
    t.cor(47, 74, 16, 6, C(150, 150, 150))       # carga: fica cinza porque o mod pinta por cima
    t.cor(47, 74, 16, 4, C(214, 214, 214))
    t.cor(48, 75, 14, 1, C(255, 255, 255))
    q = t.reg(63, 42, 18, 18)                    # moldura do slot escolhido
    q[..., :3], q[..., 3] = EMBER, 255
    t.reg(64, 43, 16, 16)[:] = 0
    t.saliente(63, 60, 16, 18, C(176, 150, 124), C(220, 196, 164), C(110, 84, 64))
    t.poco(28, 99, 100, 16, C(92, 62, 44))       # campo de texto ligado e desligado
    t.poco(28, 115, 100, 16, C(40, 28, 23))
    for x, c in ((29, CINZA_BOTAO), (41, C(70, 52, 43))):
        t.saliente(x, 131, 12, 15, c, c * 1.35, c * .5)
        for y in range(133, 144, 2):
            t.cor(x + 2, y, 8, 1, c * .62)
    t.poco(29, 146, 66, 56, C(48, 33, 27))       # lista de receitas e trilho da rolagem
    t.cor(95, 146, 1, 56, C(64, 51, 45))
    t.poco(96, 146, 14, 56)
    t.saliente(110, 148, 16, 18, CINZA_BOTAO, LUZ_BOTAO, SOM_BOTAO)
    t.poco(110, 166, 16, 18, C(60, 40, 31))
    t.saliente(110, 184, 16, 18, C(206, 112, 44), EMBER, C(110, 46, 16))
    t.poco(29, 202, 18, 18)
    t.poco(29, 238, 18, 18)
    t.poco(71, 216, 26, 26)
    t.desenho(30, 223, CHAMA_VAZIA, {'x': APAGADO * .7})
    t.desenho(98, 224, CHAMA, {'o': FIRE, 'a': EMBER, 'b': C(255, 236, 180)})
    t.seta(48, 221, 22, 15, APAGADO)
    t.seta(100, 239, 22, 15, EMBER)
    t.cor(103, 210, 3, 7, APAGADO)               # seta para baixo
    for i in range(8):
        t.cor(97 + i, 216 + i, 15 - 2 * i, 1, APAGADO)
    t.cor(113, 208, 13, 3, APAGADO)              # mais
    t.cor(118, 203, 3, 13, APAGADO)
    for i in range(15):                          # xis
        for d in (0, 1):
            t.cor(min(113 + i + d, 127), 216 + i, 1, 1, C(190, 40, 16))
            t.cor(max(127 - i - d, 113), 216 + i, 1, 1, C(150, 26, 10))
    Saida.png(t.a, 'sophisticatedcore/textures/gui/gui_controls.png')


# ---------------------------------------------------------------- medir (só números)

MEDIR = {
    'corpse': ['gui_corpse', 'gui_death_history', 'inventory_corpse'],
    'car': ['gui_backmix_reactor', 'gui_blastfurnace', 'gui_car', 'gui_car_workshop_crafting', 'gui_car_workshop_repair', 'gui_fluid_extractor',
            'gui_gas_station', 'gui_gas_station_admin', 'gui_generator', 'gui_license_plate', 'gui_oil_mill', 'gui_painter', 'gui_sign', 'gui_split_tank'],
    'sophisticatedcore': ['storage_background_9', 'storage_background_9_wider', 'storage_background_12', 'storage_background_12_wider'],
    'sophisticatedstorage': ['decoration_table'],
    'create': ['player_inventory'],
    'mutantmonsters': ['creeper_minion_tracker'],
    'weather2': ['weatherGui', 'gui512'],
    'coroutil': ['gui512', 'book512'],
}


def medir(j):
    out = {}
    for ns, nomes in MEDIR.items():
        for n in nomes:
            rel = f'textures/gui/{n}.png'
            a = j.le(ns, rel)
            L = a[..., 0]
            gray = (sat(a[..., :3]) < .02) & (a[..., 3] > 200)
            h, w = L.shape
            # painel: linhas com a mesma largura viram um retângulo (só o trecho que sai da coluna do meio do painel)
            linhas = []
            for y in range(h):
                x = 60
                if not a[y, x, 3]:
                    break
                x0 = x1 = x
                while x0 > 0 and a[y, x0 - 1, 3]:
                    x0 -= 1
                while x1 < w - 1 and a[y, x1 + 1, 3] and not (x1 >= 175 and w == 256 and L[y, x1] == 0 and ns in ('car', 'corpse')):
                    x1 += 1
                linhas.append((x0, x1 + 1))
            rects = []
            for y, (x0, x1) in enumerate(linhas):
                if rects and abs(rects[-1][0] - x0) <= 4 and abs(rects[-1][2] - x1) <= 4:
                    q = rects[-1]
                    rects[-1] = [min(q[0], x0), q[1], max(q[2], x1), y + 1]
                else:
                    rects.append([x0, y, x1, y + 1])
            painel = [[x0, y0, x1 - x0, y1 - y0] for x0, y0, x1, y1 in rects]
            if ns == 'corpse' and n == 'gui_death_history':
                painel = [[0, 0, 248, 166]]          # cantos arredondados
            if ns == 'mutantmonsters':
                painel = painel[:1]                  # embaixo do painel está a peça da barra de vida
            if ns == 'create':
                painel = [[0, 0, 176, 99]]           # o bico é desenhado à parte
            # caixas afundadas: canto escuro (55) com linha no topo e na esquerda
            d = gray & (abs(L - 55) < 4)
            caixas = []
            for y, x in zip(*np.where(d)):
                if (x and d[y, x - 1]) or (y and d[y - 1, x]):
                    continue
                W = H = 0
                while x + W < w and d[y, x + W]:
                    W += 1
                while y + H < h and d[y + H, x]:
                    H += 1
                if W >= 6 and H >= 6:
                    caixas.append([int(x), int(y), W + 1, H + 1])
            # setas: cinza 139 fora das caixas, largas
            m = gray & (abs(L - 139) < 3)
            for x, y, W, H in caixas:
                m[y:y + H, x:x + W] = False
            setas = []
            ys, xs = np.where(m[:, :176])
            if len(xs) and 60 < len(xs) < 260 and ns == 'car':
                setas = [[int(xs.min()), int(ys.min()), int(xs.max() - xs.min() + 1), int(ys.max() - ys.min() + 1)]]
            l = {'lado': w, 'painel': painel, 'caixas': caixas}
            if setas:
                l['setas'] = setas
            if n.startswith('gui_car_workshop'):
                l['visor'] = max(caixas, key=lambda c: c[2] * c[3])
            out[f'{ns}:{rel}'] = l
            print(ns, n, 'painel', painel, 'caixas', len(caixas), 'setas', setas)
    with open(LAYOUTS, 'w', encoding='utf-8', newline='\n') as f:
        f.write('{\n' + ',\n'.join(f'  {json.dumps(k)}: {json.dumps(v)}' for k, v in out.items()) + '\n}\n')


# ---------------------------------------------------------------- textos

SHADER = '''#version 150

#moj_import <fog.glsl>

uniform sampler2D Sampler0;

uniform vec4 ColorModulator;
uniform float FogStart;
uniform float FogEnd;
uniform vec4 FogColor;

in float vertexDistance;
in vec4 vertexColor;
in vec4 rawColor;
in vec2 texCoord0;

out vec4 fragColor;

void main() {
    vec4 tint = vertexColor;
    // Screen titles are 0x404040 in the game code and would vanish on the dark rust panels: turn that one color into
    // bone. GUI only (the GUI is drawn far from the camera plane). The tolerance is half a color step, because the
    // drop shadow of white text is 0x3F3F3F and must stay dark.
    if (vertexDistance > 800.0 && all(lessThan(abs(rawColor.rgb - vec3(64.0 / 255.0)), vec3(0.5 / 255.0)))) {
        tint.rgb = vec3(0.910, 0.855, 0.745);
    }
    vec4 color = texture(Sampler0, texCoord0) * tint * ColorModulator;
    if (color.a < 0.1) {
        discard;
    }
    fragColor = linear_fog(color, vertexDistance, FogStart, FogEnd, FogColor);
}
'''

# vértice do vanilla 1.20.1 + a cor original do texto (sem a luz) para o fragmento comparar
VERTICE = '''#version 150

#moj_import <fog.glsl>

in vec3 Position;
in vec4 Color;
in vec2 UV0;
in ivec2 UV2;

uniform sampler2D Sampler2;

uniform mat4 ModelViewMat;
uniform mat4 ProjMat;
uniform mat3 IViewRotMat;
uniform int FogShape;

out float vertexDistance;
out vec4 vertexColor;
out vec4 rawColor;
out vec2 texCoord0;

void main() {
    gl_Position = ProjMat * ModelViewMat * vec4(Position, 1.0);

    vertexDistance = fog_distance(ModelViewMat, IViewRotMat * Position, FogShape);
    vertexColor = Color * texelFetch(Sampler2, UV2 / 16, 0);
    rawColor = Color;
    texCoord0 = UV0;
}
'''

# textos do JEI sobre o nosso painel escuro: osso nos textos, osso apagado nos números secundários
CORES_JEI = {
    'recipeTextWidgetText': '0xFFE8DABE',
    'recipeScrollBoxText': '0xFFE8DABE',
    'tagInformationText': '0xFFE8DABE',
    'recipeBrewingStepsText': '0xFFBFA886',
    'recipeCompostingChanceText': '0xFFBFA886',
    'recipeCookingExperienceText': '0xFFBFA886',
    'recipeCookingTimeText': '0xFFBFA886',
    'recipeFuelSmeltCountText': '0xFFBFA886',
}

CREDITOS = '''Apocalypse Survival - Interface
================================

Made for the Apocalypse Survival modpack by scripts/gen_interface.py.

Recolored from open-licensed projects. The modified files keep the license of the original project:
- Mekanism and Mekanism Generators (assets/mekanism, assets/mekanismgenerators): MIT, Copyright (c) Aidan C. Brady
- SecurityCraft (assets/securitycraft): MIT, Copyright (c) The SecurityCraft development team
- Apotheosis and Apothic Attributes (assets/apotheosis, assets/attributeslib): MIT, Copyright (c) Brennan Ward
- Just Enough Items (assets/jei): MIT, Copyright (c) mezz
- Curios API (assets/curios): LGPL-3.0-or-later, C4 / TheIllusiveC4, https://github.com/TheIllusiveC4/Curios
- Legendary Survival Overhaul (assets/legendarysurvivaloverhaul): GPL-3.0, sfiomn, https://github.com/sfiomn/LegendarySurvivalOverhaul
- Immersive Aircraft (assets/immersive_aircraft): GPL-3.0, Luke100000, https://github.com/Luke100000/ImmersiveAircraft
- Iron Furnaces (assets/ironfurnaces): GPL-3.0, Qelifern (pizzaatime), XenoMustache and BOLT_M4G1C, https://github.com/Qelifern/IronFurnaces
- Applied Energistics 2 (only assets/ae2/screens/common/palette.json, text color changed): LGPL-3.0, AlgorithmX2 et al, https://github.com/AppliedEnergistics/Applied-Energistics-2

Drawn from scratch by scripts/gen_telas_*.py. Only positions (panels, slots, buttons) follow the original screens; no pixel of the mod is used:
- assets/ae2/textures, assets/create/textures/gui (except player_inventory.png), assets/tacz, assets/doomsday_decoration, assets/radiotowers,
  assets/sophisticatedstorage/textures/gui/limited_barrels.png

Drawn from scratch by scripts/gen_hud_detalhes.py (no pixel of the game or of a mod is used):
- assets/minecraft/textures/gui/bars.png, toasts.png and container/inventory.png, assets/ftblibrary, assets/ftbteams

MIT license text (applies to the MIT projects above):
Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation
files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy,
modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the
Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice
shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY
OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR
PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR
THE USE OR OTHER DEALINGS IN THE SOFTWARE.
GPL-3.0 and LGPL-3.0: https://www.gnu.org/licenses/. The PNG files are the preferred form for making modifications.

Original artwork (no pixels from the mods; only slot positions were measured):
Sophisticated Core/Storage, Corpse, Ultimate Car Mod, Create player inventory, CoroUtil, Weather2, Mutant Monsters.

Minecraft textures are based on the originals by Mojang Studios. NOT AN OFFICIAL MINECRAFT PRODUCT.
'''


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--vanilla')
    ap.add_argument('--mods', required=True)
    ap.add_argument('--medir', action='store_true')
    a = ap.parse_args()
    j = Jars(a.vanilla, a.mods)
    if a.medir:
        medir(j)
        return
    if not a.vanilla:
        ap.error('--vanilla é obrigatório para gerar')
    shutil.rmtree(os.path.join(RP, 'assets'), ignore_errors=True)
    vanilla(j)
    mods_abertos(j)
    with open(LAYOUTS, encoding='utf-8') as f:
        redesenhados(j, json.load(f))
    for ext, fonte in (('vsh', VERTICE), ('fsh', SHADER)):
        Saida.texto(fonte, 'assets', 'minecraft', 'shaders', 'core', 'rendertype_text.' + ext)
    # o jogo só lê o .mcmeta do mesmo pack da imagem
    base = os.path.join(RP, 'assets')
    for f in glob.glob(os.path.join(glob.escape(base), '**', '*.png'), recursive=True):
        ns, rel = os.path.relpath(f, base).replace(os.sep, '/').split('/', 1)
        if j.tem(ns, rel + '.mcmeta'):
            Saida.texto(j.bruto(ns, rel + '.mcmeta').decode(), 'assets', ns, rel + '.mcmeta')
    # AE2: o painel agora é escuro (gen_telas_ae2.py); o texto fica em 0x404040, o único cinza que o shader clareia
    pal = json.loads(j.bruto('ae2', 'screens/common/palette.json'))
    pal['palette']['DEFAULT_TEXT_COLOR'] = '#404040'
    Saida.texto(json.dumps(pal, indent=2) + '\n', 'assets', 'ae2', 'screens', 'common', 'palette.json')
    Saida.texto(json.dumps(CORES_JEI, indent=2) + '\n', 'assets', 'jei', 'gui', 'colors.json')
    Saida.texto(CREDITOS, 'CREDITS.txt')
    Saida.texto('{\n  "pack": {\n    "pack_format": 15,\n    "description": "Apocalypse Survival: rusted metal interface"\n  }\n}\n', 'pack.mcmeta')
    capa = Image.open(os.path.join(ROOT, 'art', 'apocalypse-survival-cover.png')).convert('RGB')
    capa.resize((128, 128), Image.LANCZOS).save(os.path.join(RP, 'pack.png'), optimize=True)
    import gen_telas_mods      # aqui e não no alto: ele usa este arquivo
    gen_telas_mods.tudo(a.mods)
    import gen_hud_detalhes      # muda avisos, efeitos e barras de chefe por cima do que saiu daqui
    gen_hud_detalhes.tudo()
    import gen_telas_mochila      # barra, botões, baús, Curios e mochila aberta em lona
    gen_telas_mochila.tudo()
    print('texturas:', Saida.n, '->', RP)


if __name__ == '__main__':
    from a_mano import guarda
    with guarda(RP):     # o que foi desenhado à mão na pasta não se perde
        main()
