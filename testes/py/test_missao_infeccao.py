"""A quest "A infecção" do capítulo 0 (sem o jogo): o lugar dela no livro e os números do texto contra os arquivos que mandam neles.

Se um destes números mudar na config, o texto dos três idiomas tem de mudar junto. No jogo: suíte `missao_infeccao`.
"""
import csv
import json
import os
import re
import tomllib
import unittest

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PACK = os.path.join(RAIZ, 'pack')
HORDES = 'config/hordes/data/hordes/'
CHAVE = 'apocalypse.quest.dia_zero.infeccao.'


def le(p):
    with open(os.path.join(PACK, p), encoding='utf-8') as f:
        return f.read()


def quests():
    """título -> bloco SNBT de cada quest do capítulo 0"""
    return {re.search(r'(?m)^\t\t\ttitle: "\{apocalypse\.quest\.dia_zero\.(\w+)\.title\}"', b).group(1): b
            for b in re.split(r'\n\t\t\{\n', le('config/ftbquests/quests/chapters/dia_zero.snbt'))[1:]}


class MissaoInfeccao(unittest.TestCase):
    def setUp(self):
        self.q = quests()['infeccao']

    def test_so_marcar_opcional_e_aberta_desde_o_comeco(self):
        self.assertIn('\n\t\t\toptional: true\n', self.q)
        self.assertNotIn('dependencies', self.q)
        self.assertEqual(re.findall(r'(?m)^\t\t\t\ttype: "(\w+)"', self.q), ['checkmark'])

    def test_o_premio_e_uma_maca_dourada_e_nao_a_vacina(self):
        """usar a vacina dá o stage vacina_usada, que completa a quest "Primeira dose" do capítulo 9"""
        self.assertEqual(re.findall(r'\{ id: "\w+", (.*), type: "(\w+)" \}', self.q), [('item: { Count: 1b, id: "minecraft:golden_apple" }', 'item')])

    def test_nao_cobre_outra_quest(self):
        lugar = {k: [float(re.search(r'(?m)^\t\t\t%s: ([\d.-]+)d' % e, b).group(1)) for e in 'xy'] for k, b in quests().items()}
        x, y = lugar.pop('infeccao')
        self.assertEqual([k for k, (a, b) in lugar.items() if abs(a - x) < 1.5 and abs(b - y) < 1.5], [])

    def test_os_numeros_do_texto_sao_os_da_config(self):
        inf = tomllib.loads(le('config/hordes-common.toml'))['Infection']
        fase, menos = inf['ticksForEffectStage'] // 1200, round(100 * (1 - inf['effectStageTickReduction']))
        imune = {i['item']: i['duration'] for i in json.loads(le(HORDES + 'infection/immunity_items.json'))}['minecraft:enchanted_golden_apple'] / 60
        self.assertTrue(inf['infectHunger'] and inf['infectSlowness'] and inf['infectPlayers'])
        quer = {'desc': ['%d' % round(100 * inf['playerInfectionResistance'])], 'desc2': ['4', '%d' % fase, '%d' % (4 * fase)],
                'desc3': ['8', '%g' % imune, '9', '10'], 'desc4': ['%d' % menos]}
        for idioma in ('en_us', 'pt_br', 'es_es'):
            t = json.loads(le('kubejs/assets/apocalypse/lang/%s.json' % idioma))
            for k, n in quer.items():
                self.assertEqual([x.replace(',', '.') for x in re.findall(r'\d+(?:[.,]\d+)?', t[CHAVE + k])], n, idioma + ' ' + k)

    def test_as_curas_do_texto_sao_as_do_mod(self):
        self.assertEqual(sorted(json.loads(le(HORDES + 'tags/items/infection_cures.json'))['values']), ['minecraft:enchanted_golden_apple', 'minecraft:golden_apple'])

    def test_a_fome_comeca_na_primeira_fase_no_guia_e_na_wiki(self):
        """o mod gasta fome desde a fase 1 (medido na suíte missao_infeccao) e só tira velocidade a partir da 2"""
        wiki = {l[0]: l[2:5] for l in csv.reader(open(os.path.join(RAIZ, 'wiki', 'textos', 'infeccion.csv'), encoding='utf-8')) if len(l) > 4}
        for n, (idioma, um, dois, fome, lento) in enumerate((('en_us', 'First', 'Second', 'hungr', 'slower'), ('es_es', 'Primera', 'Segunda', 'hambre', 'más lento'), ('pt_br', 'Primeira', 'Segunda', 'fome', 'mais devagar'))):
            guia = le('patchouli_books/guia_de_campo/%s/entries/sobrevivir/infeccion.json' % idioma)
            fases = [re.search(r'\$\(l\)%s:\$\(\)([^"$]*)' % f, guia).group(1) for f in (um, dois)]
            for a, b in (fases, [wiki['wiki.infeccion.sientes.' + f][n] for f in ('uno', 'dos')]):
                self.assertEqual([fome in a, lento in a, fome in b, lento in b], [True, False, False, True], idioma)

    def test_so_a_maca_comum_encurta_a_proxima_no_guia_e_na_wiki(self):
        """a encantada, a vacina e a cura definitiva não encurtam (medido na suíte missao_infeccao)"""
        menos = '%d' % round(100 * (1 - tomllib.loads(le('config/hordes-common.toml'))['Infection']['effectStageTickReduction']))
        wiki = {l[0]: l[2:5] for l in csv.reader(open(os.path.join(RAIZ, 'wiki', 'textos', 'infeccion.csv'), encoding='utf-8')) if len(l) > 4}
        for n, (idioma, cura, comum) in enumerate((('en_us', 'Each cure', 'with a plain Golden Apple'), ('es_es', 'Cada cura', 'con una Manzana dorada común'), ('pt_br', 'Cada cura', 'com uma Maçã Dourada comum'))):
            guia = re.findall(r'%s [^.]*' % cura, le('patchouli_books/guia_de_campo/%s/entries/sobrevivir/infeccion.json' % idioma))
            self.assertEqual(len(guia), 1, idioma)
            self.assertRegex(guia[0], r'%s .*\b%s\s?%%%%' % (comum, menos))
            nome = re.search('Golden Apple|Manzana dorada|Maçã Dourada', comum).group(0)
            self.assertIn(cura + ' ' + comum.replace(nome, '{item:minecraft:golden_apple}') + ' ', wiki['wiki.infeccion.cura.otra'][n])


if __name__ == '__main__':
    unittest.main()
