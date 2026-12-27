"""Treze folhas de telas do Create desenhadas do zero com a chapa do pack: filtros, esquemas, canhão, varinha, controle, planta, correio, pedidos, caixa de ferramentas e sequenciador.
O código do Create é MIT, mas a arte é "todos os direitos reservados": aqui não se abre nenhuma textura dele. Os números são os lugares que o código usa.
Os títulos vêm do mod em marrom ou cinza muito escuro: ficam sobre fita de papel. O da planta é branco e fica sobre chapa.
Ficam como vêm as folhas de latão, papel e madeira escura (programa de trens, almoxarife, link de tela, prancheta).
Quem chama é scripts/gen_telas_mods.py."""
from gen_telas_mods import G, salva
from gen_telas_tacz import AMBAR, C, HUESO, PAPEL, boton, cinta, pano
NEGRO = C(9, 5, 4); TILDE = ['.........o', '........oo', '.......oo.', 'o.....oo..', 'oo...oo...', '.oo.oo....', '..ooo.....', '...o......']
SIGNOS = dict(si=TILDE, mas=['...oo...'] * 3 + ['oooooooo'] * 2 + ['...oo...'] * 3, no=['...oo..o'] * 2 + ['...oo..o', 'ooooo..o', 'ooooo...', '...oo..o', '...oo...', '........'],
              giro=['..oooo..', '.o....o.', 'o......o', 'o.......', 'o....ooo', '.o....o.', '..oooo..'], lugar=['..oooo..', '.oo..oo.', '.oo..oo.', '..oooo..', '...oo...', '...oo...', '.oooooo.'], espejo=['..o..o..', '.oo..oo.', 'ooo..ooo', '.oo..oo.', '..o..o..'],
              carpeta=['ooo......', 'o..oooooo', 'o.......o', 'o.......o', 'o.......o', 'ooooooooo'], lista=['oo.ooooo', '........', 'oo.ooooo', '........', 'oo.ooooo'], cambia=['.....oo.', 'oooooooo', '.....oo.', '........', '.oo.....', 'oooooooo', '.oo.....'], lapiz=['.....oo', '....ooo', '...ooo.', '..ooo..', 'ooo....', 'oo.....'], reloj=['.ooooo.', 'o..o..o', 'o..o..o', 'o..oo.o', 'o.....o', '.ooooo.'])


class Hoja:
    def __init__(s, n): s.n = n; s.t = G.Tela(256, 'create/' + n)

    def panel(s, x, y, w, h, pie, titulo=True, fondo='pozo', muesca=True, raya=36):
        """moldura inteira, título de papel, centro afundado e pé de chapa com a ponta que mostra o bloco"""
        t = s.t; t.painel([[x, y, w, h]], rebites=False)
        if muesca: m = pie + (y + h - pie) // 2; [t.cor(x + w - 1 + i, m - 8 + i, 1, 17 - 2 * i, G.POCO * 1.8 if i < 7 else NEGRO) for i in range(8)]
        if titulo == 'chapa': t.saliente(x + 3, y + 2, w - 6, 11, G.POCO * 2.2, G.BORDA, G.SOMBRA)
        elif titulo: cinta(t, x + 3, y + 2, w - 6, 11)
        a = y + (14 if titulo else 3); s.fondo(x + 3, a, w - 6, pie - a, fondo)
        if raya: t.cor(x + w - raya, pie + 2, 1, y + h - pie - 5, NEGRO); t.cor(x + w - raya + 1, pie + 2, 1, y + h - pie - 5, G.BORDA * .7)

    def fondo(s, x, y, w, h, f): pano(s.t, x, y, w, h) if f == 'plano' else s.t.poco(x, y, w, h, {'pozo': G.POCO * 1.15, 'carton': C(74, 54, 38), 'hondo': G.POCO * .8}[f], G.BORDA * .8)
    def casilla(s, *P): [s.t.poco(x, y, 18, 18, G.POCO * .62) for x, y in P]
    def reja(s, x, y, a, b, p=18): s.casilla(*((x + i * p, y + j * p) for j in range(b) for i in range(a)))

    def campo(s, x, y, w, h=17):
        """linha que muda com a roda do mouse"""
        s.t.poco(x, y, w, h, G.POCO * .75); s.t.cor(x + 1, y + 1, 2, h - 2, AMBAR * .7)

    def signo(s, n, x, y, w=18, h=18, c=HUESO): g = SIGNOS[n]; s.t.desenho(x + (w - len(g[0])) // 2, y + (h - len(g) + 1) // 2, g, {'o': c})
    def boton(s, x, y, n=None, l=18): boton(s.t, x, y, l, l); s.signo(n, x, y, l, l) if n else None
    def flecha(s, x, y, w, h, c=None): s.t.seta(x, y, w, h | 1, G.APAGADO * .6 if c is None else c)
    def etiqueta(s, x, y, w, h=17): cinta(s.t, x, y, w, h); s.t.cor(x + 4, y + h // 2 - 1, 2, 2, NEGRO); [s.t.cor(x - 1 - i, y + h // 2 - 1 - (i % 2), 1, 1, C(150, 128, 92)) for i in range(6)]

    def bulto(s, x, y, w, h):
        """caixa de papelão vista de cima: abas e fita"""
        t = s.t; t.saliente(x, y, w, h, C(118, 88, 58), C(156, 122, 84), C(70, 48, 32), contorno=NEGRO); t.cor(x + 1, y + h - 5, w - 2, 1, C(70, 48, 32)); t.cor(x + w // 2 - 6, y + h - 4, 12, 3, C(150, 134, 100))


def filtros():
    s = Hoja('filters'); s.panel(0, 0, 206, 98, 70); s.reja(22, 24, 9, 2); s.boton(181, 75, 'si')
    s.panel(0, 99, 233, 84, 155); s.casilla((15, 125), (15, 160)); s.campo(37, 126, 138); s.boton(182, 125, 'mas'); s.boton(200, 125, 'no'); [s.boton(38 + 18 * i, 160) for i in range(3)]; s.boton(208, 160, 'si'); return s


def filtros_2(): s = Hoja('filters_2'); s.panel(0, 0, 210, 78, 49); s.casilla((15, 23)); s.campo(37, 24, 158); s.boton(185, 55, 'si'); return s


def esquemas():
    s = Hoja('schematics'); s.panel(10, 8, 184, 122, 102, fondo='plano')
    for y, n in ((32, 'lugar'), (54, 'giro'), (76, 'espejo')): s.boton(31, y - 1, n)
    [s.campo(x, 32, w) for x, w in ((53, 39), (94, 38), (134, 38))]; s.campo(53, 54, 119); s.campo(53, 76, 119); s.boton(169, 107, 'si')
    s.panel(10, 139, 206, 84, 189, fondo='plano', raya=0); s.boton(30, 162, 'carpeta'); s.campo(53, 163, 142); s.casilla((30, 197)); s.boton(54, 197, 'si'); s.flecha(80, 199, 84, 14); s.t.poco(172, 194, 24, 24, G.POCO * .62)
    s.flecha(10, 225, 84, 14, AMBAR); return s


def canon():
    s = Hoja('schematics_2'); s.panel(0, 80, 205, 131, 183, False, 'plano'); s.t.a[79 * s.t.k:89 * s.t.k] = 0
    s.t.poco(3, 89, 94, 30, G.POCO * .8); s.t.poco(97, 89, 105, 30, G.POCO * 1.4); s.casilla((14, 95), (133, 95), (173, 95)); s.t.poco(36, 96, 47, 16, NEGRO); s.boton(111, 95, 'lista'); s.flecha(153, 98, 18, 11)
    s.casilla((14, 141)); s.flecha(44, 141, 114, 15); s.t.poco(167, 138, 24, 24, G.POCO * .62)
    for i in range(3): s.t.saliente(75 + 18 * i, 155, 18, 6, AMBAR if i == 1 else G.POCO, AMBAR * 1.3 if i == 1 else G.BORDA * .6, NEGRO, contorno=NEGRO); s.boton(75 + 18 * i, 162)
    s.boton(8, 188); s.boton(180, 188, 'si')
    s.panel(0, 0, 205, 78, 49, fondo='plano', raya=53); s.casilla((21, 23)); s.campo(43, 23, 141, 18); [s.boton(x, 55) for x in (7, 158, 180)]
    s.t.fluido(28, 222, 47, 16, (112, 104, 92)); s.t.fluido(28, 239, 47, 16, (118, 74, 112)); s.flecha(76, 239, 114, 15, AMBAR); s.flecha(191, 240, 16, 13, AMBAR)      # o que enche: pólvora, carga infinita e avanço
    for i in range(26):
        for x, y in ((i, 0), (i, 25), (0, i), (25, i)): s.t.cor(1 + x, 229 + y, 1, 1, AMBAR if (x + y) // 3 % 2 else NEGRO)
    return s


def varita():
    s = Hoja('curiosities'); s.panel(0, 0, 226, 102, 64); s.t.cor(145, 15, 1, 48, G.BORDA * .8); s.t.poco(15, 22, 34, 34, G.POCO * .62); s.campo(54, 20, 79, 18); [s.campo(x, 41, w) for x, w in ((54, 19), (76, 17), (96, 17))]
    [s.boton(158 + 18 * i, 21 + 18 * j) for i in range(3) for j in range(2)]; s.boton(201, 79, 'si'); s.t.poco(238, 0, 18, 18, G.POCO * 1.15, G.POCO)
    s.panel(0, 131, 180, 100, 203); s.boton(21, 154, 'lugar'); s.boton(21, 176, 'giro'); s.campo(43, 155, 110); s.campo(43, 177, 110); s.boton(155, 208, 'si'); return s


def mando():
    s = Hoja('curiosities_2'); s.panel(0, 0, 171, 108, 80); s.t.cor(109, 15, 1, 64, G.BORDA * .8); T = (['...o...', '..ooo..', '.ooooo.'], ['.ooooo.', '..ooo..', '...o...'], ['..o', '.oo', 'ooo', '.oo', '..o'], ['o..', 'oo.', 'ooo', 'oo.', 'o..'], ['..o..', '.ooo.', 'ooooo', '.....', 'ooooo'], ['ooooo', '.....', 'ooooo', '.ooo.', '..o..'])
    for x, g in zip((11, 35, 59, 83, 118, 142), T): s.t.desenho(x + (19 - len(g[0])) // 2, 22 + (9 - len(g)) // 2, g, {'o': AMBAR}); s.casilla((x, 33), (x, 51))
    s.boton(146, 85, 'si'); s.panel(0, 109, 171, 108, 189, 'chapa', 'plano'); s.reja(28, 129, 3, 3); s.flecha(89, 150, 22, 13); s.t.poco(118, 144, 26, 26, G.POCO * .62); s.casilla((134, 166)); s.boton(146, 194, 'si'); return s


def buzon():
    s = Hoja('frogport_and_mailbox'); t = s.t; t.painel([[1, 1, 212, 16]], rebites=False); cinta(t, 12, 3, 190, 12); [G.rebite(t.a, y * t.k, x * t.k, t.k) for x in (5, 206) for y in (4, 11)]
    boton(t, 230, 3, 13, 13); s.signo('lapiz', 230, 3, 13, 13); s.panel(2, 31, 210, 97, 99); s.reja(26, 55, 9, 2); s.boton(187, 105, 'si'); t.cor(209, 27, 2, 18, NEGRO); t.cor(201, 28, 8, 6, C(150, 44, 26)); t.cor(201, 33, 8, 1, C(92, 24, 16)); return s


def pedidos():
    s = Hoja('requester'); s.panel(16, 16, 224, 119, 104, fondo='carton'); s.bulto(28, 40, 200, 31); s.reja(39, 44, 9, 1, 20); s.etiqueta(56, 79, 145); s.boton(215, 111, 'si')
    s.panel(16, 160, 174, 88, 216, fondo='carton'); s.casilla((94, 187)); s.flecha(71, 190, 17, 12); f = Hoja('x'); f.flecha(0, 0, 17, 12); k = s.t.k; s.t.a[190 * k:203 * k, 118 * k:135 * k] = f.t.a[:13 * k, :17 * k][:, ::-1]; m = s.t.a[190 * k:203 * k, 118 * k:135 * k]; m[m[..., 3] == 0] = (*C(74, 54, 38), 255); s.boton(165, 223, 'si'); return s


def medidor():
    s = Hoja('factory_gauge'); k = s.t.k; s.panel(33, 0, 190, 239, 207, fondo='carton', muesca=False, raya=0); base = s.t.a.copy(); s.t.a[96 * k:112 * k] = 0; s.t.a[152 * k:176 * k] = 0
    s.bulto(88, 24, 80, 71); s.reja(99, 27, 3, 3, 20); s.flecha(171, 49, 17, 13); s.casilla((191, 47)); s.boton(63, 67, 'mas'); s.bulto(108, 120, 40, 31); s.casilla((119, 127)); s.etiqueta(56, 184, 145)
    s.t.cor(172, 210, 1, 26, NEGRO); s.t.cor(173, 210, 1, 26, G.BORDA * .7); s.signo('reloj', 88, 216, 9, 9); s.casilla((99, 215)); s.campo(122, 215, 35, 18); s.boton(177, 215, 'si'); s.boton(199, 215, 'si'); return s


def caja():
    s = Hoja('toolbox'); s.panel(0, 0, 180, 170, 142); [s.t.poco(x, y, 24, 24, G.POCO * .62) for x, y in ((78, 27), (45, 33), (111, 33), (39, 66), (117, 66), (45, 99), (111, 99), (78, 105))]; s.boton(81, 69); s.boton(155, 147, 'si'); return s


def secuencia():
    s = Hoja('sequencer'); s.panel(0, 0, 165, 160, 132); t = s.t; k = t.k; cs = ((28, 57), (88, 28), (118, 28)); t.cor(14, 15, 3, 116, C(92, 88, 82)); t.cor(15, 15, 1, 116, C(140, 134, 124))
    for i, (n, m) in enumerate(((3, 0), (3, 0), (2, 1), (1, 2), (0, 3))):
        y = 21 + 22 * i
        for j, (x, w) in enumerate(cs): s.campo(x, y, w) if j < n else t.poco(x, y, w, 17, G.POCO, G.POCO * 1.5)
        if m == 2: t.a[162 * k:184 * k] = t.a[82 * k:104 * k]
        if n: t.saliente(12, y + 5, 7, 7, G.POCO * 2.2 if m != 1 else AMBAR, G.BORDA, G.SOMBRA, contorno=NEGRO)
        else: t.poco(3, y - 5, 24, 22, G.POCO * 1.15, G.POCO * 1.15)
    t.saliente(12, 172, 7, 7, C(150, 44, 26), C(206, 92, 60), C(80, 20, 14), contorno=NEGRO); t.cor(14, 162, 3, 10, C(92, 88, 82)); s.boton(140, 137, 'si'); return s


def umbral():
    s = Hoja('threshold_switch'); s.panel(0, 0, 174, 102, 74); s.casilla((23, 23), (23, 47), (12, 79)); s.boton(120, 79, 'cambia'); s.boton(149, 79, 'si'); s.campo(1, 107, 51, 18); s.campo(56, 107, 54, 18); s.campo(1, 131, 109, 18)
    t = s.t; [(t.cor(1, 154 + a, 22, 1, AMBAR), t.cor(1 + a, 154, 1, 22, AMBAR)) for a in (0, 21)]; s.casilla((3, 156)); t.desenho(0, 162, ['o..', 'oo.', 'ooo', 'oo.', 'o..'], {'o': AMBAR}); return s


def equipo(): s = Hoja('computer'); s.panel(0, 0, 192, 101, 73); s.t.poco(21, 26, 148, 38, G.POCO * .8); s.casilla((32, 37)); s.boton(167, 78, 'si'); return s


def gera():
    for f in (filtros, filtros_2, esquemas, canon, varita, mando, buzon, pedidos, medidor, caja, secuencia, umbral, equipo): s = f(); salva(s.t.a, 'create/textures/gui/' + s.n + '.png')
