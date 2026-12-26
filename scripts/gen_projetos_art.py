"""Desenha as texturas dos Projetos (blueprints) e dos Kits de Armeiro em PNG 16x16, sem dependências.

Uso:  python -I scripts/gen_projetos_art.py

Saídas em pack/kubejs/assets/kubejs/textures/item/:
  projeto_<nome>.png   folha azul de planta com linhas brancas e um selo colorido no canto (cor do Projeto)
  kit_armeiro_t<N>.png caixa de ferramentas; a cor da tampa é a do tier (T2 verde, T3 azul, T4 roxo)
  peças-chave de veículo (fase B do item 231): bloco de motor, módulo de injeção, kit de rotor, painéis, pneu
  itens do Projeto Lázaro (26.12.5.0, capítulos 9-10): kit de coleta, amostras, soro, antígeno, vacina,
  Amostra-Mãe, cultura, Cura Definitiva, sinalizador, troféu e Protocolo Tier 6 (startup_scripts/lazaro_itens.js)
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
    'escavadeira': ((230, 200, 60), 'roda'),
    'torre': ((220, 60, 60), 'arma'),
    'oficina': ((200, 120, 60), 'chave'),
    'reforcador': ((160, 160, 175), 'escudo'),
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
    'roda': [(7, 4), (8, 4), (5, 5), (10, 5), (4, 6), (11, 6), (4, 7), (7, 7), (8, 7), (11, 7), (4, 8), (7, 8), (8, 8),
             (11, 8), (4, 9), (11, 9), (5, 10), (10, 10), (7, 11), (8, 11), (6, 6), (9, 9), (9, 6), (6, 9)],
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
    'chave': [(9, 4), (11, 4), (9, 5), (10, 5), (11, 5), (9, 6), (8, 7), (7, 8), (6, 9), (5, 10), (4, 11), (5, 11),
              (4, 10)],
    'escudo': [(5, 4), (6, 4), (7, 4), (8, 4), (9, 4), (10, 4), (5, 5), (10, 5), (5, 6), (7, 6), (8, 6), (10, 6),
               (5, 7), (7, 7), (8, 7), (10, 7), (5, 8), (10, 8), (6, 9), (9, 9), (6, 10), (9, 10), (7, 11), (8, 11)],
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


# ------------------------------------------------------------------ Projeto Lázaro
AMOSTRAS = {
    'rastejante': (120, 140, 60), 'cuspidor': (150, 230, 60), 'bolhoso': (235, 170, 50),
    'cabeca_partida': (170, 30, 40), 'brutamontes': (130, 70, 170), 'gigante': (60, 20, 25),
}
VIDRO, VIDRO_E, ROLHA = (205, 225, 235), (120, 140, 150), (140, 95, 55)


def tubo(cv, x, cor, topo=4):
    """tubo de ensaio vertical de 3 px de largura, de y=topo até y=13"""
    cv.rect(x, topo - 1, 3, 1, ROLHA)
    for y in range(topo, 13):
        cv.set(x, y, VIDRO_E)
        cv.set(x + 2, y, VIDRO_E)
        cv.set(x + 1, y, VIDRO if y < topo + 3 else cor)
    cv.set(x + 1, 13, VIDRO_E)


def amostra(nome, cor):
    cv = Canvas()
    tubo(cv, 6, cor, 3)
    cv.set(7, 5, (255, 255, 255, 140))
    cv.rect(5, 9, 1, 2, (235, 235, 220))  # etiqueta
    cv.rect(9, 9, 1, 2, (235, 235, 220))
    cv.save('amostra_' + nome)


def seringa(nome, cor, embolo=(200, 200, 205)):
    cv = Canvas()
    for i in range(7):                    # corpo na diagonal
        x, y = 4 + i, 11 - i
        cv.set(x, y, VIDRO_E)
        cv.set(x + 1, y, cor)
        cv.set(x + 1, y + 1, VIDRO_E)
    cv.set(12, 3, (230, 230, 235))        # agulha
    cv.set(13, 2, (230, 230, 235))
    cv.set(14, 1, (180, 180, 190))
    cv.rect(2, 12, 2, 2, embolo)          # êmbolo
    cv.set(3, 11, embolo)
    cv.set(4, 13, embolo)
    cv.save(nome)


def frasco(nome, cor, brilho=None):
    cv = Canvas()
    cv.rect(6, 2, 4, 1, ROLHA)
    cv.rect(7, 3, 2, 3, VIDRO_E)
    for y in range(6, 14):
        w = 3 if y in (6, 13) else 4
        cv.rect(8 - w, y, w * 2, 1, VIDRO_E)
        if y not in (6, 13):
            cv.rect(9 - w, y, w * 2 - 2, 1, cor if y > 7 else VIDRO)
    if brilho:
        cv.set(6, 9, brilho)
        cv.set(9, 11, brilho)
        cv.set(7, 12, brilho)
    cv.save(nome)


def lazaro():
    for n, c in AMOSTRAS.items():
        amostra(n, c)
    # kit de coleta: maleta branca com cruz vermelha
    cv = Canvas()
    cv.rect(6, 3, 4, 1, (90, 90, 95))
    cv.rect(2, 4, 12, 10, (90, 90, 95))
    cv.rect(3, 5, 10, 8, (235, 235, 235))
    cv.rect(7, 6, 2, 6, (200, 40, 40))
    cv.rect(5, 8, 6, 2, (200, 40, 40))
    cv.save('kit_coleta')
    # painel: suporte com 6 tubos
    cv = Canvas()
    for i, c in enumerate(AMOSTRAS.values()):
        x = 1 + i * 2 + (1 if i >= 3 else 0)
        cv.rect(x, 4, 1, 8, VIDRO_E)
        cv.rect(x, 7, 1, 5, c)
        cv.set(x, 3, ROLHA)
    cv.rect(0, 10, 16, 1, (110, 80, 50))
    cv.rect(0, 12, 16, 2, (110, 80, 50))
    cv.save('painel_amostras')
    frasco('soro_bruto', (110, 130, 70))
    frasco('antigeno_lazaro', (60, 210, 230), (220, 255, 255))
    frasco('amostra_mae', (150, 10, 30), (255, 90, 90))
    seringa('vacina_prototipo', (60, 210, 230))
    seringa('cura_definitiva', (250, 210, 60), (240, 240, 245))
    # cultura viral: placa de Petri
    cv = Canvas()
    cv.rect(3, 6, 10, 6, VIDRO_E)
    cv.rect(4, 7, 8, 4, (150, 200, 110))
    for (x, y) in [(5, 8), (8, 9), (10, 8), (6, 10), (9, 7)]:
        cv.set(x, y, (60, 120, 40))
    cv.rect(2, 11, 12, 1, VIDRO_E)
    cv.save('cultura_viral')
    # sinalizador: bastão vermelho com chama
    cv = Canvas()
    for i in range(8):
        cv.set(4 + i, 13 - i, (190, 30, 30))
        cv.set(5 + i, 13 - i, (140, 20, 20))
    cv.rect(12, 3, 2, 2, (255, 200, 60))
    cv.set(13, 2, (255, 120, 40))
    cv.set(14, 3, (255, 120, 40))
    cv.set(12, 2, (255, 240, 150))
    cv.save('sinalizador_amanhecer')
    # troféu
    cv = Canvas()
    ouro, ouro_e = (245, 200, 50), (170, 120, 20)
    cv.rect(4, 2, 8, 1, ouro_e)
    cv.rect(4, 3, 8, 4, ouro)
    cv.rect(5, 7, 6, 1, ouro)
    cv.rect(6, 8, 4, 1, ouro_e)
    cv.rect(7, 9, 2, 2, ouro)
    cv.rect(5, 11, 6, 1, ouro_e)
    cv.rect(4, 12, 8, 2, (90, 60, 40))
    cv.set(2, 3, ouro); cv.set(2, 4, ouro); cv.set(3, 5, ouro)
    cv.set(13, 3, ouro); cv.set(13, 4, ouro); cv.set(12, 5, ouro)
    cv.set(6, 4, (255, 245, 180))
    cv.save('trofeu_lazaro')
    # protocolo tier 6: dossiê vermelho com "6"
    cv = Canvas()
    cv.rect(3, 2, 10, 12, (90, 15, 15))
    cv.rect(4, 3, 8, 10, (170, 30, 30))
    for (x, y) in [(7, 5), (8, 5), (9, 5), (6, 6), (6, 7), (7, 7), (8, 7), (9, 8), (6, 8), (6, 9), (9, 9), (7, 10), (8, 10)]:
        cv.set(x, y, (240, 230, 220))
    cv.save('protocolo_tier6')
    return len(AMOSTRAS) + 12


# ------------------------------------------------------------------ peças-chave de veículo (fase B do item 231)
def veiculos():
    n = 0
    # Bloco de Motor Sucateado: bloco cinza com cilindros e ferrugem
    cv = Canvas()
    aco, esc, ferr = (120, 120, 125), (60, 60, 65), (150, 80, 40)
    cv.rect(2, 6, 12, 8, esc)
    cv.rect(3, 7, 10, 6, aco)
    for x in (4, 7, 10):
        cv.rect(x, 3, 2, 4, esc)
        cv.rect(x, 4, 2, 2, (165, 165, 170))
    for (x, y) in [(4, 9), (5, 10), (9, 11), (11, 8), (6, 12), (12, 11)]:
        cv.set(x, y, ferr)
    cv.rect(7, 9, 2, 2, (40, 40, 45))
    cv.save('bloco_motor_sucateado'); n += 1
    # Módulo de Injeção Eletrônica: placa verde com chip e conector
    cv = Canvas()
    cv.rect(2, 4, 12, 9, (25, 90, 45))
    cv.rect(3, 5, 10, 7, (40, 130, 60))
    cv.rect(6, 6, 4, 4, (30, 30, 35))
    for x in range(6, 10):
        cv.set(x, 5, (200, 200, 205)); cv.set(x, 10, (200, 200, 205))
    cv.rect(2, 13, 12, 1, (200, 170, 60))
    for (x, y) in [(4, 7), (4, 9), (11, 7), (11, 9)]:
        cv.set(x, y, (220, 180, 60))
    cv.save('modulo_injecao'); n += 1
    # Kit de Rotor Militar: caixa verde-oliva com a cruz do rotor
    cv = Canvas()
    oliva = (85, 95, 50)
    cv.rect(2, 4, 12, 10, dark(oliva))
    cv.rect(3, 5, 10, 8, oliva)
    cv.rect(3, 8, 10, 1, (170, 170, 175))
    cv.rect(7, 5, 2, 8, (170, 170, 175))
    cv.rect(7, 8, 2, 1, (60, 60, 65))
    cv.rect(2, 3, 3, 1, (230, 200, 60)); cv.rect(11, 3, 3, 1, (230, 200, 60))
    cv.save('kit_rotor_militar'); n += 1
    # Painel de Aviônica e Painel Danificado
    for nome, quebrado in (('painel_avionica', False), ('painel_danificado', True)):
        cv = Canvas()
        cv.rect(1, 3, 14, 10, (35, 35, 40))
        cv.rect(2, 4, 12, 8, (55, 55, 60))
        telas = [(3, 5, (60, 200, 110)), (8, 5, (70, 160, 230)), (3, 9, (230, 180, 60)), (8, 9, (60, 200, 110))]
        for (x, y, c) in telas:
            cv.rect(x, y, 4, 2, dark(c, 0.35) if quebrado else c)
        if quebrado:
            for (x, y) in [(5, 4), (6, 5), (6, 6), (7, 7), (8, 8), (9, 9), (10, 10), (10, 11)]:
                cv.set(x, y, (15, 15, 15))
            cv.set(4, 10, (200, 60, 40)); cv.set(11, 6, (200, 60, 40))
        cv.rect(4, 13, 2, 1, (35, 35, 40)); cv.rect(10, 13, 2, 1, (35, 35, 40))
        cv.save(nome); n += 1
    # Pneu Usado
    cv = Canvas()
    borr, gasto = (35, 35, 38), (60, 60, 62)
    for y in range(16):
        for x in range(16):
            d = ((x - 7.5) ** 2 + (y - 7.5) ** 2) ** 0.5
            if 3.2 <= d <= 6.8:
                cv.set(x, y, gasto if (x + y) % 4 == 0 else borr)
            elif d < 3.2:
                cv.set(x, y, (150, 150, 155) if d < 2.2 else (100, 100, 105))
    cv.set(7, 7, (50, 50, 55)); cv.set(8, 8, (50, 50, 55))
    cv.save('pneu_usado'); n += 1
    return n


def main():
    for nome, (cor, icone) in PROJETOS.items():
        projeto(nome, cor, icone)
    for tier, cor in KITS.items():
        kit(tier, cor)
    n = lazaro()
    v = veiculos()
    print('ok:', len(PROJETOS), 'projetos,', len(KITS), 'kits,', n, 'itens do Projeto Lázaro,', v, 'peças de veículo ->', OUT)


if __name__ == '__main__':
    main()
