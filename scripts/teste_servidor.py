"""Teste automatizado do pack num servidor dedicado sem janela (item 231, seção 7 da proposta).

Uso típico (na raiz do repositório):
  python -I scripts/teste_servidor.py --preparar "C:/.../test/server"     # 1ª vez: copia o Forge instalado
  python -I scripts/teste_servidor.py --jars "C:/.../tools/jarcache;C:/.../tools/packjars" --mundo-novo
  python -I scripts/teste_servidor.py --sem-sync --bateria test-kit/bateria.txt --pregen 0

O que faz:
  1. confere que o jogo do dono (instância do CurseForge) não está aberto, para não disputar CPU e memória;
  2. sincroniza o pack para test/server (scripts/sync_server.py, com o test-kit/ e o autoteste zz_selftest.js);
  3. grava o server.properties (127.0.0.1, porta própria, RCON com senha aleatória, seed fixa) e sobe o servidor
     com prioridade baixa e -XX:ActiveProcessorCount=4; espera o "Done (" e o RCON;
  4. roda a bateria (test-kit/bateria.txt): comandos por RCON com o resultado esperado, comandos pelo stdin,
     esperas por linha do log e o pregen do Chunky;
  5. para o servidor pelo stdin, relê latest.log e logs/kubejs/*.log, classifica os erros (lista CONHECIDOS do
     scripts/debug_instancia.py) e grava test/reports/<data>.md e .json. Código de saída 0 só sem falha.

Formato da bateria (uma instrução por linha; # comenta):
  <comando> => <regex>      RCON; a resposta precisa casar com a regex (sem "=>": só roda)
  ! <comando>               pelo stdin do servidor (comandos assíncronos: spark, kubejs export)
  log: <regex> [| <seg>]    espera uma linha nova do log (latest.log ou logs/kubejs/server.log) casar (padrão 120 s)
  @chunky <raio>            pregen com o Chunky em volta de 0,0 (pulado com --pregen 0; --pregen N troca o raio)
  ~ <seg>                   espera
"""
import argparse
import datetime
import importlib.util
import json
import os
import re
import secrets
import shutil
import socket
import struct
import subprocess
import sys
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FORGE = '1.20.1-47.4.32'
BELOW_NORMAL = 0x00004000


# ------------------------------------------------------------------------------------------- RCON
class Rcon:
    def __init__(self, host, porta, senha, timeout=150):  # forceload grande pode levar mais de 30 s
        self.s = socket.create_connection((host, porta), timeout=timeout)
        self.id = 0
        self._env(3, senha)
        rid, _, _ = self._ler()
        if rid == -1:
            raise RuntimeError('senha do RCON recusada')

    def _env(self, tipo, corpo):
        self.id += 1
        dados = struct.pack('<ii', self.id, tipo) + corpo.encode('utf-8') + b'\x00\x00'
        self.s.sendall(struct.pack('<i', len(dados)) + dados)
        return self.id

    def _ler(self):
        tam = struct.unpack('<i', self._exato(4))[0]
        dados = self._exato(tam)
        rid, tipo = struct.unpack('<ii', dados[:8])
        return rid, tipo, dados[8:-2].decode('utf-8', 'replace')

    def _exato(self, n):
        b = b''
        while len(b) < n:
            p = self.s.recv(n - len(b))
            if not p:
                raise ConnectionError('RCON fechou a conexão')
            b += p
        return b

    def cmd(self, comando):
        rid = self._env(2, comando)
        rid2, _, corpo = self._ler()
        partes = [corpo]
        # respostas longas vêm em vários pacotes: a sentinela vai depois do 1º pacote (o vanilla fecha a conexão
        # se receber um pacote de tipo desconhecido antes de responder)
        if len(corpo) >= 4000:
            sent = self._env(0, '')
            while True:
                r, _, c = self._ler()
                if r == sent:
                    break
                partes.append(c)
        return ''.join(partes)

    def fechar(self):
        try:
            self.s.close()
        except OSError:
            pass


# ------------------------------------------------------------------------------------------- jogo do dono
def jogo_do_dono_aberto():
    """True se há um java/javaw rodando de uma instância do CurseForge (o jogo do dono)."""
    ps = ('Get-CimInstance Win32_Process -Filter "name=\'javaw.exe\' or name=\'java.exe\'" | '
          'ForEach-Object { $_.CommandLine }')
    try:
        out = subprocess.run(['powershell', '-NoProfile', '-Command', ps], capture_output=True, text=True, timeout=60).stdout
    except (OSError, subprocess.SubprocessError):
        return None
    for linha in out.splitlines():
        l = linha.lower().replace('\\', '/')
        if 'curseforge/minecraft' in l or 'minecraft/instances' in l:
            return True
    return False


# ------------------------------------------------------------------------------------------- servidor
def props_gravar(caminho, valores):
    linhas = []
    if os.path.isfile(caminho):
        with open(caminho, encoding='utf-8', errors='replace') as f:
            linhas = f.read().splitlines()
    vistos = set()
    out = []
    for l in linhas:
        k = l.split('=', 1)[0].strip() if '=' in l and not l.lstrip().startswith('#') else None
        if k in valores:
            out.append(f'{k}={valores[k]}')
            vistos.add(k)
        else:
            out.append(l)
    for k, v in valores.items():
        if k not in vistos:
            out.append(f'{k}={v}')
    with open(caminho, 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(out) + '\n')


def jvm_args(srv, xmx):
    p = os.path.join(srv, 'user_jvm_args.txt')
    linhas = []
    if os.path.isfile(p):
        linhas = [l for l in open(p, encoding='utf-8').read().splitlines()
                  if l.strip() and not l.startswith('#') and not l.startswith('-Xmx') and not l.startswith('-Xms')
                  and 'ActiveProcessorCount' not in l]
    linhas = [f'-Xms{xmx}', f'-Xmx{xmx}', '-XX:ActiveProcessorCount=4'] + linhas
    with open(p, 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(linhas) + '\n')


def preparar(origem, srv):
    """Copia o Forge instalado (libraries, args, eula) de outro servidor de teste, sem mundo nem mods."""
    os.makedirs(srv, exist_ok=True)
    for item in ('libraries', 'user_jvm_args.txt', 'eula.txt', 'run.bat'):
        a = os.path.join(origem, item)
        b = os.path.join(srv, item)
        if os.path.isdir(a):
            if not os.path.isdir(b):
                shutil.copytree(a, b)
        elif os.path.isfile(a) and not os.path.isfile(b):
            shutil.copy2(a, b)
    with open(os.path.join(srv, 'eula.txt'), 'w') as f:
        f.write('eula=true\n')
    print('servidor preparado em', srv)


class Servidor:
    def __init__(self, srv, porta_rcon, senha):
        self.srv = srv
        self.porta_rcon = porta_rcon
        self.senha = senha
        self.proc = None
        self.rcon = None
        self.console = None
        self.pos_log = {}

    def ligar(self):
        args = os.path.join('libraries', 'net', 'minecraftforge', 'forge', FORGE, 'win_args.txt')
        if not os.path.isfile(os.path.join(self.srv, args)):
            sys.exit(f'ERRO: Forge {FORGE} não instalado em {self.srv} (use --preparar <outro servidor>)')
        java = shutil.which('java')
        self.console = open(os.path.join(self.srv, 'console.log'), 'w', encoding='utf-8', errors='replace')
        flags = BELOW_NORMAL if os.name == 'nt' else 0
        open(os.path.join(self.srv, '.servidor_ligado'), 'w').close()
        self.proc = subprocess.Popen([java, '@user_jvm_args.txt', '@' + args, 'nogui'], cwd=self.srv,
                                     stdin=subprocess.PIPE, stdout=self.console, stderr=subprocess.STDOUT,
                                     creationflags=flags)
        self.t0 = time.time()

    def log(self, nome):
        return os.path.join(self.srv, 'logs', nome)

    def novas_linhas(self, nome):
        p = self.log(nome)
        if not os.path.isfile(p):
            return []
        with open(p, encoding='utf-8', errors='replace') as f:
            f.seek(self.pos_log.get(nome, 0))
            txt = f.read()
            self.pos_log[nome] = f.tell()
        return txt.splitlines()

    def esperar_log(self, rx, timeout, nomes=('latest.log', 'kubejs/server.log')):
        rx = re.compile(rx)
        fim = time.time() + timeout
        while time.time() < fim:
            for n in nomes:
                for l in self.novas_linhas(n):
                    if rx.search(l):
                        return l
            if self.proc.poll() is not None:
                return None
            time.sleep(1)
        return None

    def marcar_logs(self):
        for n in ('latest.log', 'kubejs/server.log'):
            p = self.log(n)
            self.pos_log[n] = os.path.getsize(p) if os.path.isfile(p) else 0

    def esperar_done(self, timeout):
        l = self.esperar_log(r'Done \(\d', timeout, ('latest.log',))
        if l is None:
            return None
        return time.time() - self.t0

    def conectar_rcon(self, timeout=60):
        fim = time.time() + timeout
        erro = None
        while time.time() < fim:
            try:
                self.rcon = Rcon('127.0.0.1', self.porta_rcon, self.senha)
                return True
            except (OSError, RuntimeError) as e:
                erro = e
                time.sleep(2)
        print('RCON não conectou:', erro)
        return False

    def stdin(self, comando):
        self.proc.stdin.write((comando + '\n').encode('utf-8'))
        self.proc.stdin.flush()

    def parar(self, timeout=240):
        if self.rcon:
            self.rcon.fechar()
        if self.proc and self.proc.poll() is None:
            try:
                self.stdin('stop')
            except OSError:
                pass
            try:
                self.proc.wait(timeout)
            except subprocess.TimeoutExpired:
                self.proc.kill()
        if self.console:
            self.console.close()
        try:
            os.remove(os.path.join(self.srv, '.servidor_ligado'))
        except OSError:
            pass


# ------------------------------------------------------------------------------------------- bateria
def rodar_bateria(sv, caminho, pregen, res):
    with open(caminho, encoding='utf-8') as f:
        linhas = [l.rstrip('\n') for l in f]
    for l in linhas:
        s = l.strip()
        if not s or s.startswith('#'):
            continue
        if sv.proc.poll() is not None:
            res.append(('FALHA', s, 'servidor caiu'))
            return
        t = time.time()
        if s.startswith('~'):
            time.sleep(float(s[1:].strip()))
            continue
        if s.startswith('!'):
            sv.stdin(s[1:].strip())
            res.append(('ok', s, 'stdin'))
            continue
        if s.startswith('log:'):
            corpo = s[4:].strip()
            seg = 120
            if '|' in corpo:
                corpo, seg = corpo.rsplit('|', 1)
                corpo, seg = corpo.strip(), float(seg)
            l2 = sv.esperar_log(corpo, seg)
            res.append(('ok' if l2 else 'FALHA', s, (l2 or f'nada em {seg:.0f} s')[:300]))
            continue
        if s.startswith('@chunky'):
            raio = int(s.split()[1])
            if pregen is not None:
                raio = pregen
            if raio <= 0:
                res.append(('pulado', s, 'pregen desligado'))
                continue
            for c in ('chunky world minecraft:overworld', 'chunky center 0 0', f'chunky radius {raio}', 'chunky start'):
                sv.rcon.cmd(c)
            l2 = sv.esperar_log(r'Task finished for', 3600)
            dt = time.time() - t
            chunks = (2 * raio // 16 + 1) ** 2
            res.append(('ok' if l2 else 'FALHA', s, f'{dt:.0f} s, ~{chunks} chunks, {chunks / max(dt, 1):.1f} chunks/s'))
            continue
        esperado = None
        if '=>' in s:
            s, esperado = [x.strip() for x in s.split('=>', 1)]
        try:
            r = sv.rcon.cmd(s)
        except (OSError, ConnectionError) as e:
            res.append(('FALHA', s, f'RCON: {e}'))
            try:
                sv.conectar_rcon(30)
            except Exception:
                pass
            continue
        r1 = re.sub(r'§.', '', r).replace('\n', ' ')
        if esperado is None:
            res.append(('ok', s, r1[:300]))
        else:
            res.append(('ok' if re.search(esperado, r1) else 'FALHA', s + ' => ' + esperado, r1[:300]))


# ------------------------------------------------------------------------------------------- análise dos logs
def carregar_conhecidos():
    p = os.path.join(ROOT, 'scripts', 'debug_instancia.py')
    try:
        spec = importlib.util.spec_from_file_location('debug_instancia', p)
        m = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(m)
        return m.CONHECIDOS
    except Exception as e:
        print('(aviso) não consegui ler CONHECIDOS do debug_instancia.py:', e)
        return []


# erros do teste que viram FALHA (além do [ERROR] do KubeJS fora dos conhecidos)
CATEGORIAS = [
    ('crash', r'Exception in server tick loop|---- Minecraft Crash Report|Crash report saved|Encountered an unexpected exception'),
    ('dependência', r'Missing or unsupported mandatory dependencies|requires .* or above|Mod .* requires'),
    ('mixin', r'Mixin apply failed|MixinApplyError|InvalidMixinException'),
    ('loot', r"Couldn't parse element .*loot_tables|Failed to load loot table|Invalid loot table|loot table .*(missing|unknown)"),
    ('worldgen', r'Failed to (parse|load) .*(worldgen|structure|template_pool|processor)|Unknown registry key in|'
                 r'Error loading registry data|NullPointerException.*lostcities|mcjty\.lostcities.*Exception|'
                 r'Feature placement|Error while generating|Couldn\'t load (structure|template)'),
    ('lostcities', r'\[lostcities\].*(ERROR|Error|error)|Lost Cities.*(error|Error)'),
    ('incontrol', r'\[incontrol\].*(ERROR|Error)|In Control.*(error|Error)|Error parsing .*(spawn|spawner|areas|phases)\.json'),
    ('receita', r'Error parsing recipe|Failed to parse recipe'),
    ('guardado', r'Failed to write NBT String'),          # um texto de mais de 64 KB: o jogo grava um vazio no lugar
    ('desempenho', r"Can't keep up!"),
]
# ruído próprio do servidor dedicado (o debug_instancia.py olha o cliente)
CONHECIDOS_SERVIDOR = [re.compile(p) for p in (
    r'RuntimeDistCleaner.*invalid dist DEDICATED_SERVER',
    r'Detected setBlock in a far chunk',
)]
LINHA_ERRO = re.compile(r'\[(ERROR|FATAL)\]|/ERROR\]|/FATAL\]')


def analisar(srv, conhecidos):
    conhecidos = list(conhecidos) + [(rx, 'ruído', 'servidor', '') for rx in CONHECIDOS_SERVIDOR]
    out = {'kubejs_erros_novos': [], 'kubejs_erros_conhecidos': 0, 'categorias': {}, 'erros_log_novos': []}
    for nome in ('kubejs/startup.log', 'kubejs/server.log'):
        p = os.path.join(srv, 'logs', nome)
        if not os.path.isfile(p):
            continue
        for l in open(p, encoding='utf-8', errors='replace'):
            if '[ERROR]' not in l:
                continue
            if '[SELFTEST]' in l or 'SELFTEST FAIL' in l:
                continue  # o autoteste conta à parte
            if any(rx.search(l) for rx, *_ in conhecidos):
                out['kubejs_erros_conhecidos'] += 1
            else:
                out['kubejs_erros_novos'].append(f'{nome}: {l.strip()[:400]}')
    p = os.path.join(srv, 'logs', 'latest.log')
    txt = open(p, encoding='utf-8', errors='replace').read() if os.path.isfile(p) else ''
    for cat, rx in CATEGORIAS:
        achados = [l.strip()[:400] for l in txt.splitlines()
                   if re.search(rx, l) and (cat == 'desempenho' or not any(c.search(l) for c, *_ in conhecidos))]
        if achados:
            out['categorias'][cat] = achados[:30] + ([f'... +{len(achados) - 30}'] if len(achados) > 30 else [])
    for l in txt.splitlines():
        if LINHA_ERRO.search(l) and not any(rx.search(l) for rx, *_ in conhecidos) and 'SELFTEST' not in l \
                and 'KubeJS' not in l:  # o KubeJS já foi contado pelos logs dele
            out['erros_log_novos'].append(l.strip()[:400])
    pk = os.path.join(srv, 'logs', 'kubejs', 'server.log')
    ktxt = open(pk, encoding='utf-8', errors='replace').read() if os.path.isfile(pk) else ''
    out['selftest'] = sorted(set(re.findall(r'SELFTEST (?:OK|FAIL) [^\r\n]*', txt + '\n' + ktxt)))
    out['selftest_falhas'] = [l.strip()[:300] for l in ktxt.splitlines() if '[SELFTEST] FALHA' in l]
    return out


def relatorio(info, res, ana, destino):
    os.makedirs(destino, exist_ok=True)
    data = datetime.datetime.now().strftime('%Y-%m-%d_%H%M')
    base = os.path.join(destino, f'{info.get("versao", "pack")}-{data}')
    with open(base + '.json', 'w', encoding='utf-8') as f:
        json.dump({'info': info, 'bateria': res, 'analise': ana}, f, indent=2, ensure_ascii=False)
    md = [f'# Teste do servidor ({info.get("versao")}, {data})', '',
          f'- Boot até o "Done": {info.get("boot_s", "?")} s', f'- Seed: {info.get("seed")}',
          f'- Mundo novo: {info.get("mundo_novo")}', '', '## Bateria', '', '| Resultado | Instrução | Saída |', '|---|---|---|']
    for st, cmd, saida in res:
        md.append(f'| {st} | `{cmd}` | {saida.replace("|", "/")[:200]} |')
    md += ['', '## Autoteste (KubeJS)', ''] + [f'- {s}' for s in ana['selftest'] or ['(não rodou)']]
    md += [f'- FALHA: {s}' for s in ana['selftest_falhas']]
    md += ['', f'## Erros do KubeJS fora dos conhecidos ({len(ana["kubejs_erros_novos"])}; conhecidos: '
               f'{ana["kubejs_erros_conhecidos"]})', ''] + [f'- `{l}`' for l in ana['kubejs_erros_novos'][:50]]
    md += ['', '## latest.log por categoria', '']
    for cat, ls in ana['categorias'].items():
        md.append(f'### {cat} ({len(ls)})')
        md += [f'- `{l}`' for l in ls[:15]]
    md += ['', f'## Outros [ERROR] do latest.log fora dos conhecidos ({len(ana["erros_log_novos"])})', '']
    md += [f'- `{l}`' for l in ana['erros_log_novos'][:60]]
    with open(base + '.md', 'w', encoding='utf-8') as f:
        f.write('\n'.join(md) + '\n')
    return base + '.md'


def versao_pack():
    try:
        txt = open(os.path.join(ROOT, 'pack', 'pack.toml'), encoding='utf-8').read()
        return re.search(r'^version\s*=\s*"([^"]+)"', txt, re.M).group(1)
    except (OSError, AttributeError):
        return 'pack'


# ------------------------------------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--servidor', default=os.path.join(ROOT, 'test', 'server'))
    ap.add_argument('--preparar', metavar='ORIGEM', help='copia o Forge instalado de outro servidor de teste e sai')
    ap.add_argument('--jars', default=';'.join([os.path.join(ROOT, 'tools', 'jarcache'), os.path.join(ROOT, 'tools', 'packjars')]))
    ap.add_argument('--sem-sync', action='store_true')
    ap.add_argument('--mundo-novo', action='store_true', help='apaga o mundo de teste antes de ligar')
    ap.add_argument('--mundo', default='world_teste')
    ap.add_argument('--seed', default='231231231')
    ap.add_argument('--porta', type=int, default=25631)
    ap.add_argument('--porta-rcon', type=int, default=25632)
    ap.add_argument('--xmx', default='6G')
    ap.add_argument('--bateria', default=os.path.join(ROOT, 'test-kit', 'bateria.txt'))
    ap.add_argument('--pregen', type=int, default=None, help='raio do pregen (0 = pula; padrão = o da bateria)')
    ap.add_argument('--timeout-boot', type=int, default=900)
    ap.add_argument('--forcar', action='store_true', help='roda mesmo com o jogo do dono aberto (não recomendado)')
    a = ap.parse_args()
    srv = os.path.abspath(a.servidor)

    if a.preparar:
        preparar(a.preparar, srv)
        return 0

    aberto = jogo_do_dono_aberto()
    if aberto and not a.forcar:
        print('O jogo do dono (instância do CurseForge) está aberto: não vou ligar o servidor de teste agora.')
        return 2
    if aberto is None:
        print('(aviso) não consegui conferir se o jogo do dono está aberto')

    if not a.sem_sync:
        r = subprocess.run([sys.executable, '-I', os.path.join(ROOT, 'scripts', 'sync_server.py'),
                            os.path.join(ROOT, 'pack'), a.jars, srv, '--test-kit', os.path.join(ROOT, 'test-kit')])
        if r.returncode != 0:
            return 1
    if a.mundo_novo:
        shutil.rmtree(os.path.join(srv, a.mundo), ignore_errors=True)
    for n in ('latest.log', 'kubejs/server.log', 'kubejs/startup.log'):
        try:
            os.remove(os.path.join(srv, 'logs', n))
        except OSError:
            pass
    senha = secrets.token_hex(12)
    props_gravar(os.path.join(srv, 'server.properties'), {
        'server-ip': '127.0.0.1', 'server-port': a.porta, 'enable-rcon': 'true', 'rcon.port': a.porta_rcon,
        'rcon.password': senha, 'broadcast-rcon-to-ops': 'false', 'level-name': a.mundo, 'level-seed': a.seed,
        'online-mode': 'false', 'motd': 'apocalypse-teste', 'max-players': 2, 'view-distance': 8,
        'simulation-distance': 6, 'spawn-protection': 0, 'enable-query': 'false', 'white-list': 'true',
        # o forceload da bateria gera os chunks no mesmo tick (81 chunks de cidade + estruturas passam de 60 s
        # às vezes); o watchdog padrão derrubava o servidor de teste, não é problema de jogo normal
        'max-tick-time': 300000,
    })
    jvm_args(srv, a.xmx)

    info = {'versao': versao_pack(), 'seed': a.seed, 'mundo_novo': a.mundo_novo, 'servidor': srv}
    res = []
    sv = Servidor(srv, a.porta_rcon, senha)
    sv.ligar()
    try:
        boot = sv.esperar_done(a.timeout_boot)
        if boot is None:
            res.append(('FALHA', 'boot', 'sem "Done (" (veja console.log e crash-reports)'))
        else:
            info['boot_s'] = round(boot)
            print(f'servidor no ar em {boot:.0f} s')
            if sv.conectar_rcon():
                sv.marcar_logs()
                rodar_bateria(sv, a.bateria, a.pregen, res)
            else:
                res.append(('FALHA', 'rcon', 'não conectou'))
    finally:
        sv.parar()
    ana = analisar(srv, carregar_conhecidos())
    md = relatorio(info, res, ana, os.path.join(ROOT, 'test', 'reports'))
    falhas = [r for r in res if r[0] == 'FALHA']
    st_falha = any(s.startswith('SELFTEST FAIL') for s in ana['selftest']) or not ana['selftest']
    graves = {k: v for k, v in ana['categorias'].items() if k != 'desempenho'}
    print('\n'.join(f'{s:6} {c}  ->  {o[:160]}' for s, c, o in res))
    print('selftest:', ana['selftest'] or '(não rodou)')
    print('KubeJS [ERROR] fora dos conhecidos:', len(ana['kubejs_erros_novos']))
    print('categorias no latest.log:', {k: len(v) for k, v in ana['categorias'].items()})
    print('relatório:', md)
    return 1 if (falhas or st_falha or ana['kubejs_erros_novos'] or graves) else 0


if __name__ == '__main__':
    sys.exit(main())
