# Mockup antes/depois do ambiente (texturas + shader), sem abrir o cliente.
# Monta uma cena 2D de perfil com as texturas reais (vanilla do jar 1.20.1 + packs extraídos) e
# aproxima o shader com gradação de cor/neblina. NÃO é captura do jogo.
# Uso: PYTHONPATH=/tmp/pylib python scripts/preview_ambiente.py <vanilla_dir> <packs_dir> <saida>
#   vanilla_dir: pasta com assets/minecraft/textures (extraída do 1.20.1.jar)
#   packs_dir:   pasta com uma subpasta por pack extraído (Ashen_16x, Realistic Woods - 1.1, ...)
import os, random, sys
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageFont

VAN, PACKS, OUT = sys.argv[1:4]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AMB = os.path.join(ROOT, "pack", "resourcepacks", "Apocalypse Survival - Ambiente")
# ordem de cima para baixo (o primeiro que tiver a textura ganha)
DEPOIS = [os.path.join(PACKS, "TZP_1.20.1_2.7"), AMB, os.path.join(PACKS, "Better-Leaves-9.6"),
          os.path.join(PACKS, "Realistic Woods - 1.1"), os.path.join(PACKS, "Ashen_16x"), VAN]
ANTES = [os.path.join(PACKS, "TZP_1.20.1_2.7"), VAN]
S = 3  # 16 px -> 48 px por bloco no plano da frente
W, H = 1200, 675
FONT = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 26)
FONT_S = ImageFont.truetype("C:/Windows/Fonts/arial.ttf", 18)


def tex(chain, rel):
    for base in chain:
        p = os.path.join(base, "assets", "minecraft", "textures", rel)
        if os.path.exists(p):
            im = Image.open(p).convert("RGBA")
            w = im.width
            return im.crop((0, 0, w, w)) if im.height > w else im  # animadas: 1º quadro
    raise FileNotFoundError(rel)


def tint(im, rgb):
    r, g, b, a = im.split()
    col = Image.merge("RGB", [x.point(lambda v, k=k: v * k // 255) for x, k in zip((r, g, b), rgb)])
    return Image.merge("RGBA", (*col.split(), a))


def colormap(chain, name, temp, hum):
    cm = tex(chain, f"colormap/{name}.png").convert("RGB")
    x = int((1 - temp) * 255)
    y = int((1 - hum * temp) * 255)
    return cm.getpixel((x, y))


class Blocks:
    def __init__(self, chain, temp, hum):
        self.chain = chain
        self.grass = colormap(chain, "grass", temp, hum)
        self.fol = colormap(chain, "foliage", temp, hum)
        self.cache = {}

    def get(self, name, px):
        key = (name, px)
        if key in self.cache:
            return self.cache[key]
        c = self.chain
        if name == "grass_side":
            im = tex(c, "block/grass_block_side.png").copy()
            ov = tint(tex(c, "block/grass_block_side_overlay.png"), self.grass)
            im.alpha_composite(ov)
        elif name == "leaves":
            # o Better Leaves desenha tufos para o modelo 3D; em 2D fica como discos, então o mockup usa a
            # folha do pack de baixo (Ashen) e o volume 3D não aparece aqui
            im = tint(tex([b for b in c if "Better-Leaves" not in b], "block/oak_leaves.png"), self.fol)
        elif name == "short_grass":
            im = tint(tex(c, "block/grass.png"), self.grass)
        else:
            im = tex(c, f"block/{name}.png")
        im = im.resize((px, px), Image.NEAREST)
        self.cache[key] = im
        return im


def terreno(seed, n, base, amp):
    rnd = random.Random(seed)
    h, alts = base, []
    for _ in range(n):
        h += rnd.choice((-1, 0, 0, 0, 1))
        h = max(base - amp, min(base + amp, h))
        alts.append(h)
    return alts


def camada(bl, seed, px, base, amp, ruinas, arvores, mato):
    """Desenha uma faixa de terreno (perfil) com ruínas e árvores numa imagem RGBA transparente."""
    cols = W // px + 2
    rows = H // px + 2
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    rnd = random.Random(seed * 7)
    alts = terreno(seed, cols, base, amp)
    chao = {}
    for x, h in enumerate(alts):
        top = rows - h
        chao[x] = top
        for y in range(top, rows):
            nm = "grass_side" if y == top else ("dirt" if y < top + 3 else "stone")
            if y >= top + 3 and rnd.random() < 0.15:
                nm = "andesite"
            im.alpha_composite(bl.get(nm, px), (x * px, y * px))
        if mato and rnd.random() < 0.35:
            im.alpha_composite(bl.get("short_grass", px), (x * px, (top - 1) * px))
    for (x0, larg, alt) in ruinas:
        top = min(chao[x] for x in range(x0, x0 + larg))
        for dx in range(larg):
            alt_col = alt - (rnd.randint(0, alt // 2) if dx in (larg - 1, larg - 2) else 0)
            for dy in range(1, alt_col + 1):
                y = top - dy
                parede = dx in (0, larg - 1) or dy in (1, alt)
                if not parede and dy % 3 == 2 and dx % 2 == 1:
                    nm = "iron_bars" if rnd.random() < 0.5 else None
                else:
                    nm = rnd.choice(("stone_bricks", "cracked_stone_bricks", "cracked_stone_bricks",
                                     "mossy_cobblestone", "cobblestone"))
                    if rnd.random() < 0.08:
                        nm = None  # buraco
                if nm:
                    im.alpha_composite(bl.get(nm, px), ((x0 + dx) * px, y * px))
    for x in arvores:
        top = chao[x]
        tronco = 4 + rnd.randint(0, 2)
        for dy in range(1, tronco + 1):
            im.alpha_composite(bl.get("oak_log", px), (x * px, (top - dy) * px))
        cy = top - tronco
        for dx in range(-2, 3):
            for dy in range(-2, 2):
                if abs(dx) + abs(dy) <= 3 and rnd.random() < 0.85:
                    im.alpha_composite(bl.get("leaves", px), ((x + dx) * px, (cy + dy) * px))
    return im, chao


def zumbi(chain, px_pix):
    skin = tex(chain, "entity/zombie/zombie.png")
    z = Image.new("RGBA", (16, 32), (0, 0, 0, 0))
    z.alpha_composite(skin.crop((8, 8, 16, 16)), (4, 0))     # cabeça
    z.alpha_composite(skin.crop((20, 20, 28, 32)), (4, 8))   # tronco
    z.alpha_composite(skin.crop((44, 20, 48, 32)), (0, 8))   # braço
    z.alpha_composite(skin.crop((44, 20, 48, 32)).transpose(Image.FLIP_LEFT_RIGHT), (12, 8))
    z.alpha_composite(skin.crop((4, 20, 8, 32)), (4, 20))    # pernas
    z.alpha_composite(skin.crop((4, 20, 8, 32)).transpose(Image.FLIP_LEFT_RIGHT), (8, 20))
    return z.resize((16 * px_pix, 32 * px_pix), Image.NEAREST)


def ceu(top, bot):
    g = Image.new("RGB", (1, H))
    for y in range(H):
        t = y / (H - 1)
        g.putpixel((0, y), tuple(int(top[i] + (bot[i] - top[i]) * t) for i in range(3)))
    return g.resize((W, H)).convert("RGBA")


def nuvens(seed, cor, quant, alpha):
    rnd = random.Random(seed)
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for _ in range(int(14 * quant)):
        x, y = rnd.randint(-100, W), rnd.randint(0, int(H * 0.35))
        w, h = rnd.randint(120, 320), rnd.randint(25, 60)
        d.ellipse((x, y, x + w, y + h), fill=(*cor, alpha))
    return im.filter(ImageFilter.GaussianBlur(18))


def neblina(im, cor, f):
    if f <= 0:
        return im
    a = im.split()[3]
    flat = Image.new("RGBA", im.size, (*cor, 255))
    out = Image.blend(im, flat, f)
    out.putalpha(a)
    return out


def chuva(seed, dens, cor, alpha):
    rnd = random.Random(seed)
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for _ in range(dens):
        x, y = rnd.randint(-50, W), rnd.randint(-40, H)
        L = rnd.randint(18, 34)
        d.line((x, y, x - 4, y + L), fill=(*cor, alpha), width=2)
    return im


def gradua(im, mult, sat, contr, bright, frio=0.0):
    """Aproxima o perfil do shader: cor da luz, saturação, contraste, intensidade e sombras frias
    (TM_DARK_DESATURATION + luz amarelada só nos claros)."""
    rgb = im.convert("RGB")
    if frio:
        escuro = rgb.convert("L").point(lambda v: int(max(0, 255 - v * 2) * frio))
        rgb = Image.composite(Image.new("RGB", rgb.size, (92, 104, 122)), rgb, escuro)
    r, g, b = rgb.split()
    rgb = Image.merge("RGB", [ch.point(lambda v, k=k: min(255, int(v * k))) for ch, k in zip((r, g, b), mult)])
    rgb = ImageEnhance.Color(rgb).enhance(sat)
    rgb = ImageEnhance.Contrast(rgb).enhance(contr)
    rgb = ImageEnhance.Brightness(rgb).enhance(bright)
    return rgb


CENAS = {
    # nome: (bioma temp/umid, céu antes, céu depois, clima)
    "01_planicie_dia": dict(titulo="Planície com ruínas, meio-dia", temp=0.8, hum=0.4, clima="dia"),
    "02_floresta_tarde": dict(titulo="Floresta, fim de tarde", temp=0.7, hum=0.8, clima="tarde"),
    "03_chuva": dict(titulo="Chuva na cidade em ruínas", temp=0.8, hum=0.4, clima="chuva"),
    "04_noite": dict(titulo="Noite (com tocha)", temp=0.7, hum=0.8, clima="noite"),
}

# céu/ambiente vanilla sem shader x Complementary com o perfil do pack (LIGHT_*/ATM_* do .txt)
CLIMA = {
    "dia": dict(antes=dict(ceu=((120, 167, 255), (192, 216, 255)), nuv=((255, 255, 255), 0.6, 230), fog=0.0,
                           grad=((1, 1, 1), 1.0, 1.0, 1.0)),
                depois=dict(ceu=((128, 134, 140), (192, 188, 166)), nuv=((150, 150, 148), 1.4, 210), fog=0.42,
                            fogcor=(176, 172, 152), grad=((1.0, 0.95, 0.85), 0.80, 1.15, 0.92, 0.45))),
    "tarde": dict(antes=dict(ceu=((96, 140, 230), (255, 190, 120)), nuv=((255, 230, 210), 0.6, 220), fog=0.0,
                             grad=((1, 0.97, 0.9), 1.0, 1.0, 0.95)),
                  depois=dict(ceu=((110, 104, 100), (196, 160, 110)), nuv=((140, 128, 116), 1.4, 220), fog=0.42,
                              fogcor=(170, 150, 120), grad=((1.0, 0.90, 0.78), 0.80, 1.15, 0.85, 0.45))),
    "chuva": dict(antes=dict(ceu=((92, 104, 130), (130, 140, 160)), nuv=((170, 175, 185), 0.8, 200), fog=0.15,
                             fogcor=(130, 138, 156), chuva=(260, (130, 150, 220), 120), grad=((1, 1, 1), 0.9, 1.0, 0.8)),
                  depois=dict(ceu=((70, 72, 72), (120, 120, 112)), nuv=((90, 90, 88), 2.0, 235), fog=0.65,
                              fogcor=(112, 112, 104), chuva=(700, (170, 170, 165), 150),
                              grad=((0.90, 0.90, 0.85), 0.70, 1.15, 0.76, 0.35))),
    "noite": dict(antes=dict(ceu=((10, 14, 34), (24, 32, 60)), nuv=((60, 66, 90), 0.5, 120), fog=0.05,
                             fogcor=(20, 26, 48), estrelas=180, grad=((0.75, 0.78, 1.0), 0.8, 1.0, 0.42)),
                  depois=dict(ceu=((6, 8, 14), (18, 22, 30)), nuv=((30, 34, 40), 1.4, 160), fog=0.35,
                              fogcor=(18, 24, 36), estrelas=40, grad=((0.66, 0.76, 1.0), 0.65, 1.15, 0.46))),
}


def render(cena, lado):
    c = CENAS[cena]
    k = CLIMA[c["clima"]][lado]
    chain = DEPOIS if lado == "depois" else ANTES
    bl = Blocks(chain, c["temp"], c["hum"])
    img = ceu(*k["ceu"])
    if "estrelas" in k:
        rnd = random.Random(5)
        d = ImageDraw.Draw(img)
        for _ in range(k["estrelas"]):
            x, y = rnd.randint(0, W), rnd.randint(0, H // 2)
            d.point((x, y), fill=(230, 230, 240, 255))
    img.alpha_composite(nuvens(3, *k["nuv"]))
    fogc = k.get("fogcor", (200, 210, 230))
    seed = {"01_planicie_dia": 11, "02_floresta_tarde": 21, "03_chuva": 31, "04_noite": 41}[cena]
    floresta = cena in ("02_floresta_tarde", "04_noite")
    # três planos: fundo (pequeno, mais neblina), meio, frente
    planos = [
        (16, 9 + 4, 3, [(8, 7, 9), (40, 6, 12), (60, 5, 7)] if not floresta else [],
         list(range(3, 70, 6)) if floresta else [12, 33], 1.0),
        (32, 7, 2, [(5, 6, 6), (26, 7, 8)] if not floresta else [(20, 5, 4)],
         [2, 14, 18, 31] if floresta else [15], 0.55),
        (48, 4, 1, [(16, 5, 4)] if cena != "02_floresta_tarde" else [],
         [3, 9, 22] if floresta else [3], 0.0),
    ]
    for i, (px, base, amp, ruinas, arvores, dist) in enumerate(planos):
        lay, chao = camada(bl, seed + i, px, base, amp, ruinas, arvores, True)
        f = k["fog"] * dist + (0.25 * dist if lado == "antes" and dist == 1.0 else 0)
        img.alpha_composite(neblina(lay, fogc, min(0.9, f)))
        if i == 2:
            z = zumbi(chain, 3)
            for zx in ((11,) if cena != "04_noite" else (6, 13)):
                img.alpha_composite(z, (zx * px, (chao[zx] - 2) * px))
    if "chuva" in k:
        img.alpha_composite(chuva(9, *k["chuva"]))
    out = gradua(img, *k["grad"])
    if c["clima"] == "noite":
        # tocha: luz quente local depois da gradação (tocha não escurece com a noite)
        glow = Image.new("L", (W, H), 0)
        ImageDraw.Draw(glow).ellipse((330, 330, 650, 650), fill=150 if lado == "depois" else 120)
        glow = glow.filter(ImageFilter.GaussianBlur(70))
        quente = Image.new("RGB", (W, H), (255, 170, 80))
        base = img.convert("RGB")
        out = Image.composite(ImageChops.multiply(base, quente), out, glow)
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    for cena, c in CENAS.items():
        a, d = render(cena, "antes"), render(cena, "depois")
        sheet = Image.new("RGB", (W * 2 + 30, H + 110), (24, 22, 20))
        sheet.paste(a, (10, 60))
        sheet.paste(d, (W + 20, 60))
        dr = ImageDraw.Draw(sheet)
        dr.text((10, 16), "ANTES: hoje (sem shader, só Tissou's Zombie Pack)", font=FONT, fill=(230, 230, 230))
        dr.text((W + 20, 16), "DEPOIS: padrão novo (Complementary perfil apocalipse + 8 packs + Ambiente)",
                font=FONT, fill=(240, 200, 120))
        dr.text((10, H + 72), f"{c['titulo']}. MOCKUP 2D com as texturas reais dos packs; céu, neblina e cor do "
                "shader são aproximados (sem abrir o cliente).", font=FONT_S, fill=(170, 170, 170))
        p = os.path.join(OUT, cena + ".png")
        sheet.save(p, optimize=True)
        print(p)


if __name__ == "__main__":
    main()
