# Gera o resource pack próprio "Apocalypse Survival - Ambiente": colormaps de grama e folhagem
# secas e dessaturadas (vanilla não deixa o resource pack mudar céu/água; isso fica com o shader).
# Uso: PYTHONPATH=/tmp/pylib python scripts/gen_ambiente_colormaps.py
#
# O colormap vanilla é um triângulo indexado por temperatura (t) e umidade (h):
#   x = (1 - t) * 255, y = (1 - h * t) * 255
# Cantos: (0,255) quente e seco, (0,0) quente e úmido, (255,255) frio. Interpolamos três cores
# "de fim de mundo" nesses cantos (baricêntrico), em vez do verde vivo vanilla.
import json, os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "pack", "resourcepacks", "Apocalypse Survival - Ambiente")

# (quente-seco, quente-úmido, frio). Grama: palha/ocre, oliva sujo, sálvia acinzentada.
GRASS = ((176, 160, 92), (122, 130, 74), (138, 144, 120))
# Folhagem um pouco mais escura e marrom (árvores morrendo).
FOLIAGE = ((150, 128, 72), (100, 108, 62), (116, 122, 102))


def colormap(c):
    hd, hw, cold = c
    img = Image.new("RGB", (256, 256))
    px = img.load()
    for y in range(256):
        for x in range(256):
            t = 1 - x / 255  # temperatura
            ht = 1 - y / 255  # umidade * temperatura
            h = min(1.0, ht / t) if t > 0 else 0.0
            # pesos: frio = 1-t; quente-úmido = t*h; quente-seco = t*(1-h)
            w = (t * (1 - h), t * h, 1 - t)
            px[x, y] = tuple(round(sum(w[i] * (hd, hw, cold)[i][k] for i in range(3))) for k in range(3))
    return img


def main():
    d = os.path.join(OUT, "assets", "minecraft", "textures", "colormap")
    os.makedirs(d, exist_ok=True)
    colormap(GRASS).save(os.path.join(d, "grass.png"), optimize=True)
    colormap(FOLIAGE).save(os.path.join(d, "foliage.png"), optimize=True)
    meta = {"pack": {"pack_format": 15,
                     "description": "Apocalypse Survival: grama e folhas secas, sem o verde vivo"}}
    with open(os.path.join(OUT, "pack.mcmeta"), "w", encoding="utf-8", newline="\n") as f:
        json.dump(meta, f, indent=2, ensure_ascii=False)
        f.write("\n")
    # ícone simples: amostra dos três tons de grama
    icon = Image.new("RGB", (64, 64), (60, 56, 48))
    for i, c in enumerate(GRASS):
        for yy in range(8 + i * 16, 8 + i * 16 + 14):
            for xx in range(8, 56):
                icon.putpixel((xx, yy), c)
    icon.save(os.path.join(OUT, "pack.png"), optimize=True)
    print("ok", OUT)


if __name__ == "__main__":
    main()
