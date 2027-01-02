"""Nenhuma prova fica debaixo de unittest.main(): ali ela não roda nunca, e nada avisa. Aconteceu ao juntar dois ramos em test_botin.py."""
import ast
import glob
import os
import unittest

TESTES = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def perdidas(texto):
    """linhas com código depois do `if __name__ == '__main__'`, dentro ou fora dele"""
    r, passou = [], False
    for n in ast.parse(texto).body:
        if passou:
            r.append(n.lineno)
        elif isinstance(n, ast.If) and '__name__' in ast.dump(n.test):
            passou = True
            r += [m.lineno for m in n.body if isinstance(m, (ast.FunctionDef, ast.ClassDef))]
    return r


class ProvasAlcancadas(unittest.TestCase):
    def test_nada_depois_do_main(self):
        for f in glob.glob(os.path.join(TESTES, '**', '*.py'), recursive=True):
            with open(f, encoding='utf-8-sig') as a:
                self.assertEqual(perdidas(a.read()), [], os.path.relpath(f, TESTES))

    def test_acha_a_que_ficou_embaixo(self):
        main = "if __name__ == '__main__':\n    unittest.main()\n"
        self.assertEqual(perdidas('x = 1\n' + main), [])
        self.assertEqual(perdidas(main + '\n    def test_a(self):\n        pass\n'), [4])
        self.assertEqual(perdidas(main + '\nclass B:\n    pass\n'), [4])


if __name__ == '__main__':
    unittest.main()
