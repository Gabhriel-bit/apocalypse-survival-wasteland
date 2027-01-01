"""Barra de latão do Create em amarelo, com as cores do jogo de estojos de nível 3 (Casing Set).

O CMG: Parade Protocol (CMGPP, de BlackeagleYT, licença MIT) pinta a barra de cinza. O desenho abaixo é o dele, pixel a pixel; aqui só muda
a cor de cada tom. O arquivo fica no pacote Ambiente, que carrega depois do CMGPP. A licença dele vai junto, em LICENCA-CMGPP.txt.

  python -X utf8 -I scripts/gen_barra_latao.py
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_ammo_matrix_art as arte  # noqa: E402

AMBIENTE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'pack', 'resourcepacks', 'Apocalypse Survival - Ambiente')
SAIDA = os.path.join(AMBIENTE, 'assets', 'create', 'textures', 'item', 'brass_ingot.png')
# os 13 cinzas do CMGPP, do mais escuro ao mais claro
CINZAS = dict(zip('abcdefghijklm', ('0a0a0a', '1b1b1b', '2e2e2e', '444444', '616161', '828282', '8c8c8c', '979797', 'b0b0b0', 'b1b1b1', 'c4c4c4', 'cfcfcf', 'd5d5d5')))
BARRA = """
................
................
..........cc....
.......cccffb...
....cccffhhffb..
..ccffhhhhhhffb.
.cjhhhhhhkjhfda.
.cfmhhllkfcccda.
.cffmlfccbbbcda.
.cefkdbbbbbbcda.
.ceeicbbbbcdaa..
.acegcbcdaaa....
..acccaaa.......
...aaa..........
................
................"""
_E = arte.ESTOJOS_COR[3]      # a = brilho, b e c = amarelos, d e e = sombras, o = contorno
CORES = {'a': '3f1f18', 'b': _E['o'], 'c': '76462d', 'd': _E['e'], 'e': _E['d'], 'f': _E['c'], 'g': _E['c'], 'h': _E['b'], 'i': _E['b'], 'j': _E['b'], 'k': _E['a'], 'l': _E['a'], 'm': _E['a']}


def main(saida=SAIDA):
    cv = arte.Canvas(16, 16)
    for y, linha in enumerate(BARRA.strip().split('\n')):
        for x, c in enumerate(linha):
            if c != '.':
                cv.set(x, y, tuple(int(CORES[c][i:i + 2], 16) for i in (0, 2, 4)))
    cv.save(saida)


if __name__ == '__main__':
    main()
