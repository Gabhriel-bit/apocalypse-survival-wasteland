"""O mod próprio dos zumbis (mods-propios/infectados) sem abrir o jogo: o que está no git é só código, os lugares pedem profissões
que existem e os desenhos têm nome único. As regras em Java têm testes próprios, que rodam junto com a compilação.
"""
import glob
import json
import os
import re
import subprocess
import sys
import unittest

RAIZ = os.environ.get('APOC_RAIZ') or os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MOD = os.path.join(RAIZ, 'mods-propios', 'infectados')
JAVA = os.path.join(MOD, 'src', 'main', 'java', 'apocalypse', 'infectados')
LUGARES = os.path.join(MOD, 'src', 'main', 'resources', 'data', 'infectados', 'infectados', 'lugares')


def le(*p):
    with open(os.path.join(*p), encoding='utf-8') as f:
        return f.read()


@unittest.skipUnless(os.path.isdir(MOD), 'mods-propios/infectados não está nesta árvore')
class Infectados(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        try:
            import numpy  # noqa: F401
        except ImportError:
            raise unittest.SkipTest('sem numpy')
        sys.path.insert(0, os.path.join(MOD, 'gerador'))
        sys.dont_write_bytecode = True
        import especiales
        import gente
        cls.comuns = [q[0] for q in gente.TODAS]
        cls.especiais = [especiales.receta(*q)['oficio'] for q in especiales.TODOS]
        cls.todos = [(q[0], q[1]) for q in gente.TODAS] + [(q[0], q[1]) for q in especiales.TODOS]

    def test_nenhum_desenho_repetido(self):
        self.assertEqual(len(self.todos), len(set(self.todos)))

    def test_lugares_pedem_profissoes_que_existem_e_saem(self):
        parados = set(re.findall(r'"(\w+)"', re.search(r'FRENADOS = [^;]*;', le(JAVA, 'Quien.java'))[0]))
        self.assertTrue(parados)
        arquivos = glob.glob(os.path.join(LUGARES, '*.json'))
        self.assertGreater(len(arquivos), 5)
        for a in arquivos:
            d = json.loads(le(a))
            with self.subTest(lugar=os.path.basename(a)):
                self.assertTrue(d.get('estructuras') or d.get('edificios'))
                self.assertTrue(0 <= d.get('resto', .3) < 1)
                for o, peso in d['oficios'].items():
                    self.assertGreater(peso, 0)
                    self.assertNotIn(o, parados)
                    self.assertTrue(any(c == o or c.startswith(o + '_') for c in self.comuns), o + ' não existe')

    def test_cada_especial_do_java_tem_desenho(self):
        pedidos = set(re.findall(r'"(_[a-z_]+)"', le(JAVA, 'Tipos.java')))
        self.assertTrue(pedidos & set(self.especiais))
        self.assertEqual(set(self.especiais) - pedidos - {'_' + n for n in re.findall(r'pon\("[a-z]+:([a-z_]+)"', le(JAVA, 'Tipos.java'))}, set())

    def test_no_git_so_codigo_e_sem_dados_pessoais(self):
        r = subprocess.run(['git', '-C', RAIZ, 'ls-files', '-co', '--exclude-standard', 'mods-propios/infectados'], capture_output=True, text=True)
        if r.returncode:
            self.skipTest('sem git')
        nomes = r.stdout.split('\n')[:-1]
        self.assertTrue(nomes)
        binarios = [n for n in nomes if re.search(r'\.(jar|bin|png|pkl|class)$', n) and not n.endswith('gradle-wrapper.jar')]
        self.assertEqual(binarios, [])
        for n in nomes:
            if not n.endswith('.jar'):
                self.assertIsNone(re.search(r'[A-Za-z]:[/\\]+Users|[\w.]+@[\w-]+\.\w+\b(?<!@Test)', le(RAIZ, n)), n)

    def test_opcoes_do_jogador_em_ingles(self):
        chaves = re.findall(r'\.(?:define|defineEnum|defineInRange)\("(\w+)"', le(JAVA, 'cliente', 'Opciones.java') + le(JAVA, 'Reglas.java'))
        self.assertEqual(set(chaves), {'enabled', 'detail', 'glow', 'blood', 'maxLimbs', 'limbSeconds', 'maxStains', 'mapGrid', 'minimapRange', 'limbLoss', 'headDamage'})


if __name__ == '__main__':
    unittest.main()
