"""Coerência dos arquivos do pack (sem o jogo): índice, JSON, livro de quests e armadilhas conhecidas do Rhino."""
import glob
import hashlib
import json
import os
import re
import tomllib
import unittest

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PACK = os.path.join(os.environ.get('APOC_RAIZ') or RAIZ, 'pack')   # APOC_RAIZ: provar outra cópia do pack


def acha(*pads):
    return sorted(p for pad in pads for p in glob.glob(os.path.join(PACK, pad), recursive=True) if os.path.isfile(p))


def rel(p):
    return os.path.relpath(p, PACK).replace(os.sep, '/')


def toml(p):
    with open(p, 'rb') as f:
        return tomllib.load(f)


def le(p):
    with open(p, encoding='utf-8-sig') as f:
        return f.read()


class Indice(unittest.TestCase):
    @unittest.skipUnless(os.environ.get('APOC_INDICE'), 'só ao fechar a versão, depois do packwiz refresh')
    def test_index_bate_com_os_arquivos(self):
        idx = toml(os.path.join(PACK, 'index.toml'))
        errados, listados = [], set()
        for f in idx['files']:
            listados.add(f['file'])
            p = os.path.join(PACK, f['file'])
            if not os.path.isfile(p):
                errados.append('não existe: ' + f['file'])
                continue
            with open(p, 'rb') as a:
                dados = a.read()
            # no Windows o git pode deixar CRLF no texto; o índice é do arquivo com LF
            if f['hash'] not in (hashlib.sha256(dados).hexdigest(), hashlib.sha256(dados.replace(b'\r\n', b'\n')).hexdigest()):
                errados.append('hash velho (rode packwiz refresh): ' + f['file'])
        fora = [rel(p) for p in acha('kubejs/**/*', 'config/**/*', 'defaultconfigs/**/*', 'mods/*', 'ldlib/**/*', 'patchouli_books/**/*') if rel(p) not in listados]
        self.assertEqual(errados + ['fora do índice: ' + f for f in fora], [])

    def test_pack_toml_aponta_para_o_indice(self):
        p = toml(os.path.join(PACK, 'pack.toml'))
        with open(os.path.join(PACK, 'index.toml'), 'rb') as f:
            dados = f.read().replace(b'\r\n', b'\n')
        self.assertEqual(p['index']['hash'], hashlib.sha256(dados).hexdigest())

    def test_mods_tem_nome_lado_e_arquivo_unicos(self):
        nomes = {}
        for p in acha('mods/*.pw.toml'):
            d = toml(p)
            self.assertIn(d.get('side', 'both'), ('both', 'client', 'server'), rel(p))
            self.assertNotIn(d['filename'], nomes, rel(p))
            nomes[d['filename']] = p


class Dados(unittest.TestCase):
    def test_primeira_abertura_sem_narrador_nem_tela_de_acessibilidade(self):
        """o Default Options só copia este arquivo quando o jogador ainda não tem options.txt"""
        with open(os.path.join(RAIZ, 'pack', 'config', 'defaultoptions', 'options.txt'), encoding='utf-8') as f:
            o = dict(x.split(':', 1) for x in f.read().splitlines())
        self.assertEqual((o.get('narrator'), o.get('onboardAccessibility')), ('0', 'false'))

    def test_json_valido_e_sem_chave_repetida(self):
        ruins = []

        def par(ps):
            ks = [k for k, _ in ps]
            for k in set(k for k in ks if ks.count(k) > 1):
                ruins.append(f'{rel(p)}: chave repetida {k}')
            return dict(ps)
        for p in acha('kubejs/data/**/*.json', 'kubejs/assets/**/*.json', 'resourcepacks/*/**/*.json', 'config/incontrol/*.json'):
            try:
                json.loads(re.sub(r'(?m)^\s*//.*$', '', le(p)), object_pairs_hook=par)
            except ValueError as e:
                ruins.append(f'{rel(p)}: {e}')
        self.assertEqual(ruins, [])

    def test_loot_tables_do_pack_tem_pesos_e_contagens_validos(self):
        ruins = []

        def anda(v, p):
            if isinstance(v, dict):
                if 'weight' in v and not (isinstance(v['weight'], int) and v['weight'] >= 0):
                    ruins.append((rel(p), 'weight', v['weight']))
                if v.get('condition') == 'minecraft:random_chance' and not 0 <= v['chance'] <= 1:
                    ruins.append((rel(p), 'chance', v['chance']))
                if {'min', 'max'} <= set(v) and all(isinstance(v[k], (int, float)) for k in ('min', 'max')) and v['min'] > v['max']:
                    ruins.append((rel(p), 'min > max', v))
                for b in v.values():
                    anda(b, p)
            elif isinstance(v, list):
                for b in v:
                    anda(b, p)
        for p in acha('kubejs/data/*/loot_tables/**/*.json'):
            anda(json.loads(le(p)), p)
        self.assertEqual(ruins, [])


class Quests(unittest.TestCase):
    def test_ids_unicos_e_dependencias_existem(self):
        ids, deps, ruins = {}, [], []
        for p in acha('config/ftbquests/quests/**/*.snbt'):
            t = le(p)
            for m in re.finditer(r'(?m)^\s*id: "([0-9A-F]{16})"', t):
                if m.group(1) in ids:
                    ruins.append(f'{m.group(1)} em {rel(p)} e {ids[m.group(1)]}')
                ids[m.group(1)] = rel(p)
            for m in re.finditer(r'dependencies: \[(.*?)\]', t, re.S):
                deps += [(d, rel(p)) for d in re.findall(r'"([0-9A-F]{16})"', m.group(1))]
        self.assertGreater(len(ids), 100)
        ruins += [f'dependência {d} de {p} não existe' for d, p in deps if d not in ids]
        self.assertEqual(ruins, [])

    def test_todo_id_e_legivel_pelo_mod(self):
        """O FTB Quests lê o id com Long.parseLong(id, 16): de 8000000000000000 em diante ele sorteia outro a cada livro
        novo, as dependências somem e o progresso daquela quest se perde em toda atualização."""
        ruins = []
        for p in acha('config/ftbquests/quests/**/*.snbt'):
            ruins += [f'{i} em {rel(p)}' for i in re.findall(r'"([89A-F][0-9A-F]{15})"', le(p))]
        self.assertEqual(ruins, [])

    def test_opcional_nao_trava_quest_obrigatoria(self):
        deps, opc, nome = {}, set(), {}
        for p in acha('config/ftbquests/quests/chapters/*.snbt'):
            for b in re.split(r'\n\t\t\{\n', le(p))[1:]:
                i = re.search(r'(?m)^\t\t\tid: "(\w+)"', b).group(1)
                nome[i] = rel(p).split('/')[-1] + ': ' + re.search(r'(?m)^\t\t\ttitle: "(.*)"', b).group(1)
                m = re.search(r'(?m)^\t\t\tdependencies: \[(.*)\]', b)
                deps[i] = re.findall(r'"(\w+)"', m.group(1)) if m else []
                if re.search(r'(?m)^\t\t\toptional: true', b):
                    opc.add(i)
        self.assertGreater(len(opc), 20)
        self.assertEqual([f'{nome[i]} <- {nome[d]}' for i in deps if i not in opc for d in deps[i] if d in opc], [])

    def test_stages_pedidos_pelas_quests_sao_dados_por_alguem(self):
        """Todo gamestage pedido por uma quest é dado por um script ou por uma recompensa (senão a quest trava)."""
        scripts = ''.join(le(p) for p in acha('kubejs/*_scripts/*.js'))
        pedidos, dados = set(), set()
        for p in acha('config/ftbquests/quests/**/*.snbt'):
            lista = None
            for l in le(p).split('\n'):
                m = re.search(r'\b(rewards|tasks): \[', l)
                lista = m.group(1) if m else lista
                if 'type: "gamestage"' in l or re.search(r'^\s*stage: "', l):
                    for st in re.findall(r'stage: "([^"]+)"', l):
                        (dados if lista == 'rewards' else pedidos).add(st)
        self.assertGreater(len(pedidos), 20)
        self.assertGreater(len(dados), 5)
        # 'elite_t' + t, 'dia_' + d, 'cap' + n + '_ok'...
        base = [re.escape(m) for m in re.findall(r"'([a-z][a-z0-9_]+)' ?\+ ?\w", scripts)]
        faltam = [s for s in pedidos if s not in dados and f"'{s}'" not in scripts
                  and not any(re.fullmatch(b + '[a-z0-9_]+', s) for b in base)]
        self.assertEqual(sorted(faltam), [])


class Rhino(unittest.TestCase):
    """Armadilhas do Rhino deste KubeJS que só aparecem em jogo (o Node não acusa)."""

    def linhas(self):
        for p in acha('kubejs/*_scripts/**/*.js'):
            for n, l in enumerate(le(p).split('\n'), 1):
                yield p, n, re.sub(r"//.*$|'(?:\\.|[^'\\])*'|\"(?:\\.|[^\"\\])*\"", '', l)

    def test_math_pi_nao_existe(self):
        self.assertEqual([f'{rel(p)}:{n}' for p, n, l in self.linhas() if 'Math.PI' in l], [])

    def test_const_dentro_de_laco_fica_com_o_valor_da_primeira_volta(self):
        ruins, pilha, atual = [], [], None
        for p, n, l in self.linhas():
            if p != atual:
                pilha, atual = [], p
            if re.search(r'\bconst\b', l) and pilha and pilha[-1] == 'laço' and not re.match(r'\s*(for|while)\b', l):
                ruins.append(f'{rel(p)}:{n}')
            laco = bool(re.match(r'\s*(\}\s*)?(for|while)\s*\(', l))
            for c in l:
                if c == '{':
                    pilha.append('laço' if laco else 'função' if '=>' in l or 'function' in l else (pilha[-1] if pilha else 'topo'))
                elif c == '}' and pilha:
                    pilha.pop()
        self.assertEqual(ruins, [])


if __name__ == '__main__':
    unittest.main()
