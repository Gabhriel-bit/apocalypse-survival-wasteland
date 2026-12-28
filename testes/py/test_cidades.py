"""Prédios do Lost Cities: tudo o que o plano e o sorteio pedem existe. Um bloco que falta numa paleta para o jogo com erro ao gerar o chunk."""
import collections
import glob
import json
import os
import re
import unittest

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
KJ = os.path.join(RAIZ, 'pack', 'kubejs')
LC = os.path.join(KJ, 'data', 'apocalypse', 'lostcities')


def le(*p):
    with open(os.path.join(*p), encoding='utf-8') as f:
        return f.read()


def pasta(tipo):
    return {'apocalypse:' + os.path.relpath(p, os.path.join(LC, tipo))[:-5].replace(os.sep, '/'): json.loads(le(p))
            for p in glob.glob(os.path.join(LC, tipo, '**', '*.json'), recursive=True)}


def plano():
    t = le(KJ, 'server_scripts', 'ciudad_datos.js')
    return json.loads(re.search(r'global\.CIUDAD = (\[.*?\n\])', t, re.S)[1]) + json.loads(re.search(r'global\.CIUDAD_SUELTAS = (\[.*?\n\])', t, re.S)[1])


class Cidades(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.multi, cls.predio, cls.parte, cls.paleta = (pasta(t) for t in ('multibuildings', 'buildings', 'parts', 'palettes'))
        cls.estilo = pasta('citystyles')

    def test_todo_predio_pedido_existe_e_tem_o_tamanho_do_plano(self):
        p = plano()
        self.assertGreater(len(p), 60)
        for m in p:
            self.assertEqual((m['w'], m['d']), (self.multi[m['id']]['dimx'], self.multi[m['id']]['dimz']), m['id'])
        for n in ('larkin_center', 'larkin_suburb'):
            for q in self.estilo['apocalypse:' + n]['selectors']['multibuildings']:
                if q['value'].startswith('apocalypse:'):
                    self.assertIn(q['value'], self.multi)
        # os que o vale coloca pelo nome
        for n in ('puesto', 'escuela', 'tienda', 'comisaria', 'hospital', 'aceria', 'estacion_tren', 'mina', 'museo', 'prision', 'stonebrook_comercios', 'funeraria', 'vandermark_comercios', 'subestacion', *(f'vandermark_{t}_2' for t in ('fundicion', 'chatarra', 'tornillos', 'gas', 'escoria')), *(f'aerodromo_{i}_{j}' for i in range(2) for j in range(4)), 'puerto_n', 'puerto_e', 'puerto_s', 'puerto_o', 'barcaza_isla_e', 'barcaza_isla_s', 'barcaza_isla_o', 'barcaza_isla_n'):
            self.assertIn('apocalypse:' + n, self.multi)

    def test_partes_e_paletas_fecham(self):
        for n, m in self.multi.items():
            self.assertEqual((len(m['buildings']), {len(l) for l in m['buildings']}), (m['dimx'], {m['dimz']}), n)
            for b in (b for l in m['buildings'] for b in l):
                self.assertIn(b, self.predio, n)
                for q in self.predio[b]['parts']:
                    self.assertIn(q['part'], self.parte, b)
        for n, q in self.parte.items():
            if 'refpalette' not in q or q['refpalette'] not in self.paleta or n.startswith('apocalypse:street/'):
                continue
            c = {e['char'] for e in self.paleta[q['refpalette']]['palette']} | {e['char'] for e in self.paleta['apocalypse:paredes_haven']['palette']}   # as paredes vêm da paleta do prédio
            self.assertLessEqual({x for f in q['slices'] for l in f for x in l}, c, n)

    def test_todo_bloco_do_pack_esta_registrado(self):
        s = '\n'.join(le(p) for p in glob.glob(os.path.join(KJ, 'startup_scripts', '*.js')))
        nomes = set(re.findall(r"""['"](?:apocalypse:)?([a-z0-9_]+)['"]""", s)) | set(re.findall(r'[{,]\s*([a-z0-9_]+)\s*:', s))
        faltam = collections.Counter()
        for n, p in self.paleta.items():
            for e in p['palette']:
                b = str(e.get('block', '')).split('[')[0]
                if b.startswith('apocalypse:') and b[11:] not in nomes and re.sub('^(low|searched)_', '', b[11:]) not in nomes:
                    faltam[b] += 1
        self.assertFalse(faltam)

    def test_so_blocos_de_mods_do_pack(self):
        usa = {str(e.get('block', '')).split(':')[0] for p in self.paleta.values() for e in p['palette'] if e.get('block')}
        self.assertLessEqual(usa, {'minecraft', 'apocalypse', 'doomsday_decoration', 'create', 'immersiveengineering', 'nolandoapocalypse', 'just_barricades', 'tfmg'})

    def test_placas_tem_texto_nos_tres_idiomas(self):
        l = [json.loads(le(KJ, 'assets', 'apocalypse_signs', 'lang', i + '.json')) for i in ('en_us', 'es_es', 'pt_br')]
        self.assertTrue(l[0].keys() == l[1].keys() == l[2].keys())
        usa = {k for p in self.paleta.values() for k in re.findall(r'apocalypse\.sign\.[a-z0-9_.]+', json.dumps(p))}
        self.assertGreater(len(usa), 100)
        self.assertLessEqual(usa, l[0].keys())

    def test_nenhuma_placa_perdeu_linha(self):
        """o filtro de nomes de outras cidades apagava STAN dentro de STANDING e WALT dentro de WALTER"""
        linhas = collections.defaultdict(set)
        for k in json.loads(le(KJ, 'assets', 'apocalypse_signs', 'lang', 'en_us.json')):
            m = re.fullmatch(r'(apocalypse\.sign\..+)\.([1-4])', k)
            if m:
                linhas[m[1]].add(int(m[2]))
        self.assertEqual([], [k for k, v in linhas.items() if v != set(range(1, max(v) + 1))])


if __name__ == '__main__':
    unittest.main()
