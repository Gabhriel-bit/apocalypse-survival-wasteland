"""Desenha as texturas dos Projetos (blueprints) e dos Kits de Armeiro em PNG 16x16, sem dependências.

Uso:  python -I scripts/gen_projetos_art.py

Saídas em pack/kubejs/assets/kubejs/textures/item/:
  projeto_<nome>.png   folha azul de planta com linhas brancas e um selo colorido no canto (cor do Projeto)
  kit_armeiro_t<N>.png caixa de ferramentas; a cor da tampa é a do tier (T2 verde, T3 azul, T4 roxo)
As cores precisam bater com PROJETOS/KITS em pack/kubejs/startup_scripts/progressao_itens.js (só visual).
"""
import os
import struct
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'pack', 'kubejs', 'assets', 'kubejs', 'textures', 'item')

# nome -> (cor do selo, desenho do ícone central)
PROJETOS = {
    'armas_t2': ((80, 200, 90), 'arma'),
    'armas_t3': ((70, 140, 240), 'arma'),
    'armas_t4': ((190, 90, 230), 'arma'),
    'refinaria': ((235, 160, 40), 'torre'),
    'alto_forno': ((220, 70, 50), 'forno'),
    'mekanism': ((60, 200, 210), 'engrenagem'),
    'rede_me': ((140, 110, 240), 'rede'),
}
KITS = {2: (80, 200, 90), 3: (70, 140, 240), 4: (190, 90, 230)}


def write_png(path, w, h, px):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    raw = bytearray()
    for y in range(h):
        raw.append(0)
        for x in range(w):
            raw.extend(px[y * w + x])

    def chunk(t, d):
        c = struct.pack('>I', len(d)) + t + d
        return c + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    data = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0))
    data += chunk(b'IDAT', zlib.compress(bytes(raw), 9)) + chunk(b'IEND', b'')
    open(path, 'wb').write(data)


class Canvas:
    def __init__(self):
        self.px = [(0, 0, 0, 0)] * 256

    def set(self, x, y, c):
        if 0 <= x < 16 and 0 <= y < 16:
            self.px[y * 16 + x] = c if len(c) == 4 else (c[0], c[1], c[2], 255)

    def rect(self, x, y, w, h, c):
        for j in range(y, y + h):
            for i in range(x, x + w):
                self.set(i, j, c)

    def save(self, name):
        write_png(os.path.join(OUT, name + '.png'), 16, 16, self.px)


def dark(c, k=0.6):
    return tuple(int(v * k) for v in c)


ICONES = {
    # coordenadas relativas ao centro da folha (x 4..11, y 4..11)
    'arma': [(4, 7), (5, 7), (6, 7), (7, 7), (8, 7), (9, 7), (10, 7), (11, 7), (4, 8), (5, 8), (6, 8), (7, 8), (8, 8),
             (6, 9), (6, 10), (9, 8)],
    'torre': [(7, 4), (8, 4), (7, 5), (8, 5), (6, 6), (9, 6), (6, 7), (9, 7), (6, 8), (9, 8), (5, 9), (10, 9), (5, 10),
              (10, 10), (5, 11), (6, 11), (7, 11), (8, 11), (9, 11), (10, 11), (7, 8), (8, 8)],
    'forno': [(5, 5), (6, 5), (7, 5), (8, 5), (9, 5), (10, 5), (5, 6), (10, 6), (5, 7), (10, 7), (5, 8), (10, 8),
              (5, 9), (10, 9), (5, 10), (6, 10), (7, 10), (8, 10), (9, 10), (10, 10), (7, 8), (8, 8), (7, 7), (8, 9)],
    'engrenagem': [(7, 4), (8, 4), (5, 5), (10, 5), (6, 6), (7, 6), (8, 6), (9, 6), (4, 7), (6, 7), (9, 7), (11, 7),
                   (4, 8), (6, 8), (9, 8), (11, 8), (6, 9), (7, 9), (8, 9), (9, 9), (5, 10), (10, 10), (7, 11), (8, 11)],
    'rede': [(5, 5), (6, 5), (9, 5), (10, 5), (5, 6), (6, 6), (9, 6), (10, 6), (7, 7), (8, 7), (7, 8), (8, 8),
             (5, 9), (6, 9), (9, 9), (10, 9), (5, 10), (6, 10), (9, 10), (10, 10)],
}


def projeto(nome, cor, icone):
    cv = Canvas()
    azul, borda, linha = (40, 90, 170), (20, 45, 95), (150, 190, 240)
    cv.rect(2, 2, 12, 13, borda)        # folha com borda escura
    cv.rect(3, 3, 10, 11, azul)
    for y in (5, 8, 11):                 # grade de planta
        for x in range(3, 13):
            cv.set(x, y, (55, 110, 190))
    for x in (5, 8, 11):
        for y in range(3, 14):
            cv.set(x, y, (55, 110, 190))
    for (x, y) in ICONES[icone]:
        cv.set(x, y, (235, 245, 255))
    cv.rect(1, 1, 4, 4, dark(cor))       # selo do Projeto (canto)
    cv.rect(2, 2, 2, 2, cor)
    cv.set(13, 14, linha)                # dobra da folha
    cv.set(12, 14, linha)
    cv.save('projeto_' + nome)


def kit(tier, cor):
    cv = Canvas()
    metal, escuro = (150, 150, 155), (70, 70, 75)
    cv.rect(6, 3, 4, 1, escuro)          # alça
    cv.set(6, 4, escuro)
    cv.set(9, 4, escuro)
    cv.rect(2, 5, 12, 3, dark(cor, 0.8))  # tampa na cor do tier
    cv.rect(2, 5, 12, 1, cor)
    cv.rect(2, 8, 12, 6, metal)          # corpo
    cv.rect(2, 13, 12, 1, escuro)
    cv.rect(7, 8, 2, 2, (230, 200, 60))  # trinco
    for i in range(tier):                # um traço por tier no corpo
        cv.rect(4 + i * 3, 11, 2, 1, cor)
    cv.save('kit_armeiro_t%d' % tier)


def main():
    for nome, (cor, icone) in PROJETOS.items():
        projeto(nome, cor, icone)
    for tier, cor in KITS.items():
        kit(tier, cor)
    print('ok:', len(PROJETOS), 'projetos,', len(KITS), 'kits ->', OUT)


if __name__ == '__main__':
    main()
