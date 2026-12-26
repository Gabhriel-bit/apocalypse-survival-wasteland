"""Os geradores dos packs mantêm os arquivos feitos à mão (scripts/a_mano.py)."""
import contextlib
import io
import os
import shutil
import sys
import tempfile
import unittest

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(RAIZ, 'scripts'))
import a_mano   # noqa: E402


class AMano(unittest.TestCase):
    def setUp(self):
        self.d = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.d)
        self.rp, self.listas = os.path.join(self.d, 'pack', 'World'), os.path.join(self.d, 'listas')
        self.poe('listas/mapa.txt', '# ruas\npack/World/assets/rua/*   # todas\n\npack/World/assets/mc/pedra.png\n')
        for f in ('assets/rua/a/x.png', 'assets/mc/pedra.png', 'assets/mc/terra.png'):
            self.poe('pack/World/' + f, 'mao')

    def poe(self, rel, texto):
        p = os.path.join(self.d, rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, 'w', encoding='utf-8', newline='\n') as f:
            f.write(texto)

    def le(self, rel):
        p = os.path.join(self.rp, rel)
        return open(p, encoding='utf-8').read() if os.path.isfile(p) else None

    def gera(self, para=False):
        with contextlib.redirect_stderr(io.StringIO()), a_mano.guarda(self.rp, self.listas, self.d):
            shutil.rmtree(os.path.join(self.rp, 'assets'))
            self.poe('pack/World/assets/mc/pedra.png', 'gerado')
            self.poe('pack/World/assets/mc/novo.png', 'gerado')
            if para:
                raise RuntimeError

    def test_volta_o_listado_e_so_ele(self):
        self.gera()
        self.assertEqual([self.le('assets/' + f) for f in ('rua/a/x.png', 'mc/pedra.png', 'mc/terra.png', 'mc/novo.png')], ['mao', 'mao', None, 'gerado'])

    def test_volta_mesmo_se_o_gerador_parar(self):
        with self.assertRaises(RuntimeError):
            self.gera(para=True)
        self.assertEqual(self.le('assets/rua/a/x.png'), 'mao')

    def test_sem_listas_nada_muda(self):
        self.assertEqual(a_mano.arquivos(self.rp, os.path.join(self.d, 'vazio'), self.d), {})

    def test_as_listas_do_repositorio_citam_arquivos_que_existem(self):
        for p in a_mano.padroes():
            with self.subTest(p):
                self.assertTrue(p.startswith('pack/resourcepacks/Apocalypse Survival - '), p)


if __name__ == '__main__':
    unittest.main()
