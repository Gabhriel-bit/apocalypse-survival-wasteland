"""Desenha a textura 16x16 do Amuleto de Alerta (26.12.6.0), sem dependências.

Uso:  python -I scripts/gen_amuleto_art.py

Saída: pack/kubejs/assets/kubejs/textures/item/amuleto_alerta.png
Medalhão de cobre num cordão, com uma lente vermelha acesa no meio (a válvula eletrônica do Create que vai na
receita): o "olho" que mede ruído e luz. Item em startup_scripts/amuleto_alerta.js.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_projetos_art import OUT, write_png  # noqa: E402

PAL = {
    '.': (0, 0, 0, 0),
    'k': (38, 26, 22, 255),      # contorno
    's': (196, 182, 152, 255),   # cordão
    'S': (140, 126, 100, 255),   # cordão na sombra
    'C': (240, 160, 100, 255),   # cobre claro
    'c': (198, 110, 62, 255),    # cobre
    'd': (136, 68, 40, 255),     # cobre escuro
    'g': (70, 30, 30, 255),      # vidro escuro da lente
    'r': (214, 44, 36, 255),     # brilho vermelho
    'R': (255, 120, 92, 255),    # brilho forte
    'y': (255, 236, 196, 255),   # reflexo
}

ARTE = [
    '..s..........S..',
    '...s........S...',
    '....s......S....',
    '.....s....S.....',
    '......s..S......',
    '......kddk......',
    '.....kCddck.....',
    '....kkkkkkkk....',
    '...kCCcccccdk...',
    '..kCckkkkkkcdk..',
    '..kCkgrRRrgkdk..',
    '..kCkrRyRrrkdk..',
    '..kckgrrrrgkdk..',
    '..kcckkkkkkddk..',
    '...kcccdddddk...',
    '....kkkkkkkk....',
]


def main():
    assert len(ARTE) == 16 and all(len(l) == 16 for l in ARTE), [len(l) for l in ARTE]
    px = [PAL[ch] for linha in ARTE for ch in linha]
    caminho = os.path.join(OUT, 'amuleto_alerta.png')
    write_png(caminho, 16, 16, px)
    print('ok', caminho)


if __name__ == '__main__':
    main()
