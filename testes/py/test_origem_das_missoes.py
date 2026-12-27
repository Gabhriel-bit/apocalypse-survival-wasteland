"""Toda quest obrigatória pede algo que se consegue (sem o jogo).

testes/integracao/kubejs/provas/origem_das_missoes.json diz de onde sai cada item pedido:
  receita  item -> id da receita final. A suíte de servidor `missoes` confere que ela existe e dá esse item;
  fonte    item -> de onde sai quando não é receita (criatura, saque, fluido, montagem no mundo);
  trocado  item -> o que o Almost Unified entrega no lugar dele. O FTB Quests compara o item exato: pedir um destes trava a quest.
Quest nova com item novo: ache a receita no JEI (ou a fonte) e acrescente a linha.
"""
import glob
import json
import os
import re
import unittest

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LIVRO = os.path.join(RAIZ, 'pack', 'config', 'ftbquests', 'quests')
with open(os.path.join(RAIZ, 'testes', 'integracao', 'kubejs', 'provas', 'origem_das_missoes.json'), encoding='utf-8') as f:
    ORIGEM = json.load(f)


def le(pasta):
    for p in sorted(glob.glob(os.path.join(LIVRO, pasta, '*.snbt'))):
        with open(p, encoding='utf-8') as f:
            yield os.path.basename(p)[:-5], f.read()


def tarefas():
    """(capítulo, quest, tarefa, item, opcional) de cada tarefa de item"""
    for cap, t in le('chapters'):
        for b in re.split(r'\n\t\t\{\n', t)[1:]:
            quest = re.search(r'(?m)^\t\t\tid: "(\w+)"', b).group(1)
            opcional = re.search(r'(?m)^\t\t\toptional: true', b) is not None
            bloco = re.search(r'(?ms)^\t\t\ttasks: \[(.*?)^\t\t\t(?:\}\]|\])|^\t\t\ttasks: \[(.*?)\]$', b)
            corpo = (bloco.group(1) or bloco.group(2) or '') if bloco else ''
            for q in re.split(r'\},\s*\n\t\t\t\{', corpo):
                item = re.search(r'\bitem: (?:\{.*?\bid: )?"([a-z0-9_.-]+:[^"]+)"', q)
                if item:
                    yield cap, quest, re.search(r'(?m)\bid: "([0-9A-F]{16})"', q).group(1), item.group(1), opcional


class Origem(unittest.TestCase):
    def test_le_todas_as_tarefas_de_item(self):
        total = sum(len(re.findall(r'(?m)^\t\t\t\ttype: "item"$|\{[^\n]*type: "item"[^\n]*\}', re.sub(r'(?ms)^\t\t\trewards: \[.*?^\t\t\t\]', '', t))) for _, t in le('chapters'))
        self.assertGreater(total, 250)
        self.assertEqual(len(list(tarefas())), total)

    def test_toda_quest_pede_algo_que_se_consegue(self):
        ruins = [f'{c} {q}: {i}' for c, q, _, i, op in tarefas() if not op and i not in ORIGEM['receita'] and not ORIGEM['fonte'].get(i)]
        self.assertEqual(ruins, [], 'sem origem conhecida em testes/integracao/kubejs/provas/origem_das_missoes.json')

    def test_nenhuma_quest_pede_item_trocado_pelo_almost_unified(self):
        ruins = [f'{c} {q}: {i} -> {ORIGEM["trocado"][i]}' for c, q, _, i, _ in tarefas() if i in ORIGEM['trocado']]
        self.assertEqual(ruins, [])

    def test_premio_do_livro_nao_da_item_trocado(self):
        ruins = [f'{n}: {i}' for p in ('chapters', 'reward_tables') for n, t in le(p) for i in re.findall(r'\bid: "([a-z0-9_.-]+:[^"]+)"', t) if i in ORIGEM['trocado']]
        self.assertEqual(ruins, [])

    def test_equivalentes_apontam_para_tarefas_do_livro(self):
        with open(os.path.join(RAIZ, 'pack', 'kubejs', 'server_scripts', 'quests_equivalentes.js'), encoding='utf-8') as f:
            pedidas = set(re.findall(r"'([0-9A-F]{16})': '", f.read()))
        self.assertTrue(pedidas)
        self.assertEqual(pedidas, {t for _, _, t, i, _ in tarefas() if i == 'tfmg:heavy_plate'})


if __name__ == '__main__':
    unittest.main()
