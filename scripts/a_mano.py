"""Arquivos feitos à mão dentro dos packs gerados: gen_mundo.py e gen_interface.py apagam e refazem a pasta, e estes ficam como estão.

Cada tema lista os seus em scripts/a_mano/<tema>.txt, um caminho por linha a partir da raiz do repositório; `*` vale para qualquer
trecho e `#` começa um comentário.
"""
import glob
import os
import sys
from contextlib import contextmanager
from fnmatch import fnmatchcase

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LISTAS = os.path.join(ROOT, 'scripts', 'a_mano')


def padroes(listas=LISTAS):
    r = []
    for f in sorted(glob.glob(os.path.join(glob.escape(listas), '*.txt'))):
        with open(f, encoding='utf-8') as s:
            r += [x for x in (l.split('#')[0].strip() for l in s) if x]
    return r


def arquivos(rp, listas=LISTAS, raiz=ROOT):
    """{caminho: bytes} dos arquivos de `rp` que alguma lista cita"""
    ps, r = padroes(listas), {}
    for a, _, fs in os.walk(rp) if ps else ():
        for f in fs:
            p = os.path.join(a, f)
            if any(fnmatchcase(os.path.relpath(p, raiz).replace(os.sep, '/'), q) for q in ps):
                with open(p, 'rb') as s:
                    r[p] = s.read()
    return r


@contextmanager
def guarda(rp, listas=LISTAS, raiz=ROOT):
    """o que é feito à mão volta no fim, mesmo se o gerador parar no meio"""
    feito = arquivos(rp, listas, raiz)
    try:
        yield feito
    finally:
        for p, b in feito.items():
            os.makedirs(os.path.dirname(p), exist_ok=True)
            with open(p, 'wb') as s:
                s.write(b)
        if feito:
            print('feitos à mão, mantidos:', len(feito), file=sys.stderr)
