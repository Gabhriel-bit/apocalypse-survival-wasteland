"""Copia os jars não-client-only e os overrides do pack para o servidor de teste.

Uso:  python -I scripts/sync_server.py <pack> <cache>[;<cache2>...] <servidor> [--test-kit <pasta>] [--sem-limpar]

- <cache>: uma ou mais pastas com os jars (separadas por ';'), por exemplo tools/jarcache;tools/packjars.
- Antes de copiar, apaga kubejs/, config/ e defaultconfigs/ do servidor (senão scripts e configs que saíram do pack
  continuam no servidor de teste). Use --sem-limpar para o comportamento antigo (só sobrescreve).
- --test-kit: copia também a pasta do kit de teste (test-kit/, com o autoteste zz_selftest.js) por cima do servidor.
- Não rode com o servidor ligado: o KubeJS e o mundo estariam em uso.
"""
import glob
import os
import shutil
import sys
import tomllib


def main(argv):
    args = [a for a in argv if not a.startswith('--')]
    test_kit = None
    if '--test-kit' in argv:
        test_kit = argv[argv.index('--test-kit') + 1]
        args.remove(test_kit)
    if len(args) != 3:
        sys.exit(__doc__)
    pack, caches, srv = args
    caches = [c for c in caches.split(';') if c]
    if os.path.exists(os.path.join(srv, '.servidor_ligado')):
        sys.exit('ERRO: o servidor de teste parece ligado (' + os.path.join(srv, '.servidor_ligado') + '). Pare antes.')
    mods = os.path.join(srv, 'mods')
    shutil.rmtree(mods, ignore_errors=True)
    os.makedirs(mods)
    n, falta = 0, []
    for p in sorted(glob.glob(os.path.join(pack, 'mods', '*.pw.toml'))):
        d = tomllib.load(open(p, 'rb'))
        if d.get('side', 'both') == 'client':
            continue
        achado = next((os.path.join(c, d['filename']) for c in caches if os.path.isfile(os.path.join(c, d['filename']))), None)
        if achado is None:
            falta.append(d['filename'])
            continue
        shutil.copy2(achado, mods)
        n += 1
    subs = ('config', 'defaultconfigs', 'kubejs', 'ldlib', 'patchouli_books')
    if '--sem-limpar' not in argv:
        for sub in ('config', 'defaultconfigs', 'kubejs', 'patchouli_books'):
            shutil.rmtree(os.path.join(srv, sub), ignore_errors=True)
    for sub in subs:
        src = os.path.join(pack, sub)
        if os.path.isdir(src):
            shutil.copytree(src, os.path.join(srv, sub), dirs_exist_ok=True)
    if test_kit:
        shutil.copytree(test_kit, srv, dirs_exist_ok=True, ignore=shutil.ignore_patterns('bateria*.txt', '*.md'))
        # sem jogador, o The Hordes cancela o tick do servidor: nada agendado roda (só no servidor de teste)
        hordes = os.path.join(srv, 'config', 'hordes-common.toml')
        if os.path.isfile(hordes):
            txt = open(hordes, encoding='utf-8').read()
            open(hordes, 'w', encoding='utf-8').write(txt.replace('pauseEventServer = true', 'pauseEventServer = false'))
    print('mods copiados:', n)
    if falta:
        print('FALTAM jars (rode scripts/fetch.py):', ', '.join(falta))
        sys.exit(1)


if __name__ == '__main__':
    main(sys.argv[1:])
