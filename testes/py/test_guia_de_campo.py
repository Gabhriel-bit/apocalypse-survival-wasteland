"""Guia de campo (Patchouli): os três idiomas têm as mesmas páginas, nada aponta para o vazio e a primeira quest entrega o livro."""
import glob
import json
import os
import re
import unittest

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PACK = os.path.join(RAIZ, 'pack')
LIVRO = os.path.join(PACK, 'patchouli_books', 'guia_de_campo')
IDIOMAS = ('en_us', 'es_es', 'pt_br')


def le(*p):
    with open(os.path.join(*p), encoding='utf-8') as f:
        return json.load(f)


def arquivos(idioma, tipo):
    d = os.path.join(LIVRO, idioma, tipo)
    return {os.path.relpath(p, d).replace(os.sep, '/')[:-5]: le(p)
            for p in glob.glob(os.path.join(d, '**', '*.json'), recursive=True)}


class GuiaDeCampo(unittest.TestCase):
    def test_nome_e_capa_nos_tres_idiomas(self):
        livro = le(LIVRO, 'book.json')
        for i in IDIOMAS:
            lang = le(PACK, 'kubejs', 'assets', 'apocalypse_guia', 'lang', i + '.json')
            self.assertTrue(lang[livro['name']] and lang[livro['landing_text']], i)

    def test_mesmas_entradas_nos_tres_idiomas(self):
        for tipo in ('categories', 'entries'):
            nomes = [set(arquivos(i, tipo)) for i in IDIOMAS]
            self.assertTrue(nomes[0])
            self.assertEqual(nomes[0], nomes[1])
            self.assertEqual(nomes[0], nomes[2])

    def test_categorias_e_links_existem(self):
        for i in IDIOMAS:
            cats, ents = arquivos(i, 'categories'), arquivos(i, 'entries')
            for nome, e in ents.items():
                self.assertIn(e['category'].split(':')[1], cats, nome)
                self.assertTrue(e['name'] and e['pages'], nome)
                for p in e['pages']:
                    for alvo in re.findall(r'\$\(l:patchouli:([^)#]+)', p.get('text', '')):
                        self.assertIn(alvo, ents, '%s %s' % (i, nome))

    def test_texto_sem_marca_por_trocar(self):
        for i in IDIOMAS:
            for nome, e in arquivos(i, 'entries').items():
                for p in e['pages']:
                    self.assertNotRegex(p.get('text', ''), r'[{}]|\*\*|\]\(', '%s %s' % (i, nome))

    def test_primeira_quest_entrega_o_livro(self):
        with open(os.path.join(PACK, 'config', 'ftbquests', 'quests', 'chapters', 'dia_zero.snbt'), encoding='utf-8') as f:
            t = f.read()
        self.assertEqual(t.count('"patchouli:book": "patchouli:guia_de_campo"'), 1)


if __name__ == '__main__':
    unittest.main()
