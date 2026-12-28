"""Todas as provas do pack que não precisam do jogo, de uma vez, em poucos segundos.

  python scripts/testar.py              durante o trabalho e antes de abrir um PR
  python scripts/testar.py --indice     também confere o pack/index.toml (só depois do packwiz refresh, na hora de fechar a versão)

Precisa de Python 3.11 ou mais novo e do Node. Sai com 1 se algo falhar e mostra só o que falhou. Guia: testes/README.md
"""
import argparse
import concurrent.futures as cf
import glob
import json
import os
import re
import subprocess
import sys
import time

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PY = [sys.executable, '-X', 'utf8', '-W', 'ignore']


def scripts():
    return sorted(glob.glob(os.path.join(RAIZ, 'pack', 'kubejs', '*_scripts', '**', '*.js'), recursive=True))


def sintaxe():
    """todo script do KubeJS compila (o jogo só acusa ao abrir)"""
    cod = ("const v=require('vm'),f=require('fs');let n=0;for(const a of JSON.parse(f.readFileSync(0,'utf8'))){try{new v.Script(f.readFileSync(a,'utf8'),{filename:a})}"
           "catch(e){n++;console.log('ERRO '+a+': '+e.message)}}process.exit(n?1:0)")
    r = subprocess.run(['node', '-e', cod], input=json.dumps(scripts()), text=True, encoding='utf-8', capture_output=True)
    print(r.stdout + r.stderr + '%d scripts compilam' % (len(scripts()) - r.stdout.count('ERRO ')))
    return r.returncode


def roda(tarefa):
    nome, cmd, cwd = tarefa
    t = time.time()
    try:
        r = subprocess.run(cmd, cwd=os.path.join(RAIZ, cwd), capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=240)
        return nome, r.returncode, r.stdout + r.stderr, time.time() - t
    except (OSError, subprocess.TimeoutExpired) as e:
        return nome, 1, 'ERRO: %s' % e, time.time() - t


def resumo(t):
    """uma linha com o que interessa da saída"""
    m = re.search(r'# tests (\d+)[\s\S]*?# pass (\d+)', t)
    if m:
        return '%s de %s' % (m[2], m[1])
    m = re.search(r'Ran (\d+) tests?', t)
    if m:
        n = {k: int(v) for k, v in re.findall(r'(failures|errors|skipped)=(\d+)', t)}
        return '%d de %s%s' % (int(m[1]) - sum(n.values()), m[1], ', %d puladas' % n['skipped'] if 'skipped' in n else '')
    return ([l for l in t.strip().splitlines() if l.strip()] or [''])[-1][:120]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('op', nargs='?', choices=['tudo', '_sintaxe'], default='tudo')
    ap.add_argument('--indice', action='store_true', help='confere também o pack/index.toml')
    a = ap.parse_args()
    sys.stdout.reconfigure(encoding='utf-8')
    if a.op == '_sintaxe':
        return sintaxe()
    if a.indice:
        os.environ['APOC_INDICE'] = '1'
    tarefas = [('lógica dos scripts', ['node', '--expose-internals', '--test', '--test-concurrency=6', 'testes/unit/*.test.js'], '.'),
               ('sintaxe dos scripts', PY + [os.path.abspath(__file__), '_sintaxe'], '.'),
               ('variável usada fora do bloco (só quebra no jogo)', ['node', '--expose-internals', 'testes/junto/escopo.js'] + sorted(glob.glob(os.path.join(RAIZ, 'pack', 'kubejs', '*_scripts'))), '.'),
               ('textos em inglês', PY + ['scripts/confere_ingles.py'], '.')]
    tarefas += [(os.path.basename(p)[:-3], PY + ['-m', 'unittest', os.path.basename(p)[:-3]], 'testes/py') for p in sorted(glob.glob(os.path.join(RAIZ, 'testes', 'py', 'test_*.py')))]
    with cf.ThreadPoolExecutor(5) as ex:
        rs = list(ex.map(roda, tarefas))
    for nome, cod, t, s in rs:
        print('%-6s %-52s %-28s %4.1f s' % ('FALHA' if cod else 'ok', nome, resumo(t), s))
    for nome, cod, t, _ in rs:
        if cod:
            ls = [l.strip()[:300] for l in t.splitlines() if re.search(r'^\s*not ok|^FAIL:|^ERROR:|Error\b|^ERRO|error: ', l)]
            print('\n%s\n  %s' % (nome, '\n  '.join((ls or t.strip().splitlines()[-8:])[:25])))
    return 1 if any(c for _, c, _, _ in rs) else 0


if __name__ == '__main__':
    sys.exit(main())
