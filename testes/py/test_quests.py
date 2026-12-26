"""Livro de quests do pack e ferramenta que migra o progresso (sem o jogo).

  python -m unittest discover -s testes/py
"""
import glob
import os
import re
import subprocess
import sys
import tempfile
import unittest

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LIVRO = os.path.join(RAIZ, 'pack', 'config', 'ftbquests', 'quests')


def arquivos():
    """nome curto -> texto de cada arquivo do livro"""
    r = {}
    for p in sorted(glob.glob(os.path.join(LIVRO, '**', '*.snbt'), recursive=True)):
        with open(p, encoding='utf-8') as f:
            r[os.path.relpath(p, LIVRO).replace(os.sep, '/')] = f.read()
    return r


class Livro(unittest.TestCase):
    def test_ids_unicos_e_dependencias_existem(self):
        ids, deps, ruins = {}, [], []
        for nome, t in arquivos().items():
            for m in re.finditer(r'\bid: "([0-9A-F]{16})"', t):
                if m.group(1) in ids:
                    ruins.append(f'{m.group(1)} em {nome} e {ids[m.group(1)]}')
                ids[m.group(1)] = nome
            for m in re.finditer(r'dependencies: \[(.*?)\]', t, re.S):
                deps += [(d, nome) for d in re.findall(r'"([0-9A-F]{16})"', m.group(1))]
        self.assertGreater(len(ids), 500)
        self.assertGreater(len(deps), 200)
        ruins += [f'dependência {d} de {nome} não existe' for d, nome in deps if d not in ids]
        self.assertEqual(ruins, [])

    def test_todo_id_e_legivel_pelo_mod(self):
        """O FTB Quests lê o id com Long.parseLong(id, 16): de 8000000000000000 em diante ele sorteia outro a cada livro
        novo, as dependências somem e o progresso daquela quest se perde em toda atualização."""
        ruins = []
        for nome, t in arquivos().items():
            ruins += [f'{i} em {nome}' for i in re.findall(r'"([89A-F][0-9A-F]{15})"', t)]
        self.assertEqual(ruins, [])

    def test_opcional_nao_trava_quest_obrigatoria(self):
        deps, opcionais, titulo = {}, set(), {}
        for nome, t in arquivos().items():
            if not nome.startswith('chapters/'):
                continue
            for b in re.split(r'\n\t\t\{\n', t)[1:]:
                i = re.search(r'(?m)^\t\t\tid: "(\w+)"', b).group(1)
                titulo[i] = nome + ': ' + re.search(r'(?m)^\t\t\ttitle: "(.*)"', b).group(1)
                m = re.search(r'(?m)^\t\t\tdependencies: \[(.*)\]', b)
                deps[i] = re.findall(r'"(\w+)"', m.group(1)) if m else []
                if re.search(r'(?m)^\t\t\toptional: true', b):
                    opcionais.add(i)
        self.assertGreater(len(opcionais), 20)
        self.assertEqual([f'{titulo[i]} <- {titulo[d]}' for i in deps if i not in opcionais for d in deps[i] if d in opcionais], [])


class Migracao(unittest.TestCase):
    """scripts/migra_quests.py: progresso levado do id sorteado pelo mod para o id do livro corrigido."""

    def livro(self, d, quest, tarefa, premio):
        os.makedirs(os.path.join(d, 'chapters'))
        with open(os.path.join(d, 'chapters', 'cap.snbt'), 'w', encoding='utf-8') as f:
            f.write('{\n\tid: "00000000000000C1"\n\tquests: [\n\t\t{\n\t\t\tdescription: ["a: {b}, \\"c\\""]\n\t\t\tid: "%s"\n'
                    '\t\t\trewards: [{ id: "%s", type: "xp" }]\n\t\t\ttasks: [{\n\t\t\t\tid: "%s"\n\t\t\t}]\n\t\t\ttitle: "Stone"\n\t\t}\n\t]\n}\n'
                    % (quest, premio, tarefa))

    def le(self, *p):
        with open(os.path.join(*p), encoding='utf-8', newline='') as f:
            return f.read()

    def test_troca_so_as_chaves_e_guarda_o_original(self):
        with tempfile.TemporaryDirectory() as d:
            velho, novo, mundo = (os.path.join(d, x) for x in ('velho', 'novo', 'mundo'))
            self.livro(velho, '1111111111111111', '2222222222222222', '3333333333333333')
            self.livro(novo, '4444444444444444', '5555555555555555', '3333333333333333')
            os.makedirs(os.path.join(mundo, 'ftbquests'))
            antes = ('{\n\ttask_progress: {\n\t\t2222222222222222: 7L\n\t}\n\tcompleted: {\n\t\t1111111111111111: 9L\n\t\t7777777777777777: 1L\n\t}\n'
                     '\tclaimed_rewards: {\n\t\t"%s:3333333333333333": 5L\n\t}\n}\n' % ('a' * 32))
            with open(os.path.join(mundo, 'ftbquests', 'time.snbt'), 'w', encoding='utf-8', newline='') as f:
                f.write(antes)
            cmd = [sys.executable, '-I', os.path.join(RAIZ, 'scripts', 'migra_quests.py'),
                   '--livro-velho', velho, '--livro-novo', novo, '--mundo', mundo]
            subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL)
            self.assertEqual(self.le(mundo, 'ftbquests', 'time.snbt'), antes, 'sem --grava não mexe')
            subprocess.run(cmd + ['--grava'], check=True, stdout=subprocess.DEVNULL)
            self.assertEqual(self.le(mundo, 'ftbquests', 'time.snbt'),
                             antes.replace('2222222222222222', '5555555555555555').replace('1111111111111111', '4444444444444444'))
            self.assertEqual(self.le(mundo, 'ftbquests-antes', 'time.snbt'), antes)
            self.assertNotEqual(subprocess.run(cmd + ['--grava'], capture_output=True).returncode, 0, 'segunda vez recusa')


if __name__ == '__main__':
    unittest.main()
