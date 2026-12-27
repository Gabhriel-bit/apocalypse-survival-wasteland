"""Toda imagem, estrutura e som do pack está inteiro. Um arquivo binário copiado como texto perde bytes e o jogo mostra xadrez roxo ou silêncio."""
import gzip
import os
import unittest
import zlib

PACK = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'pack')


def png(d):
    if d[:8] != b'\x89PNG\r\n\x1a\n':
        return False
    i = 8
    while i + 12 <= len(d):
        n = int.from_bytes(d[i:i + 4], 'big')
        if zlib.crc32(d[i + 4:i + 8 + n]) != int.from_bytes(d[i + 8 + n:i + 12 + n], 'big'):
            return False
        if d[i + 4:i + 8] == b'IEND':
            return True
        i += 12 + n
    return False


def nbt(d):
    try:
        return len(gzip.decompress(d)) > 0
    except (OSError, EOFError, zlib.error):
        return False


def ogg(d):
    i = 0
    while i + 27 <= len(d) and d[i:i + 4] == b'OggS':
        n = d[i + 26]
        i += 27 + n + sum(d[i + 27:i + 27 + n])
    return i == len(d) and i > 0


OLHA = {'.png': png, '.nbt': nbt, '.ogg': ogg}


class Binarios(unittest.TestCase):
    def test_todos_inteiros(self):
        n, ruins = 0, []
        for pasta, _, nomes in os.walk(PACK):
            for nome in nomes:
                f = OLHA.get(os.path.splitext(nome)[1].lower())
                if not f:
                    continue
                n += 1
                with open(os.path.join(pasta, nome), 'rb') as a:
                    if not f(a.read()):
                        ruins.append(os.path.relpath(os.path.join(pasta, nome), PACK))
        self.assertGreater(n, 1000)
        self.assertEqual(ruins, [])

    def test_percebe_o_estrago(self):
        d = b'\x89PNG\r\n\x1a\n' + b'\0\0\0\0IEND' + zlib.crc32(b'IEND').to_bytes(4, 'big')
        self.assertTrue(png(d))
        self.assertFalse(png(d.replace(b'\r\n', b'\n')))
        self.assertFalse(nbt(gzip.compress(b'casa')[:-9]))
        self.assertFalse(ogg(b'OggS' + b'\0' * 10))


if __name__ == '__main__':
    unittest.main()
