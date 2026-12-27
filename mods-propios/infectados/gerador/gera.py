"""Gera a arte do mod e compila o jar, num comando só:

    python mods-propios/infectados/gerador/gera.py            gera, confere e compila
    python mods-propios/infectados/gerador/gera.py --so-arte  gera e confere, sem compilar

Precisa de Python 3.13 com numpy 2.5.5 e Pillow, e do JDK 21 em JAVA_HOME. Usa 4 processos.
Escreve infectados.bin (malhas e animações) e infectados.png (textura) nos recursos do mod.
"""
import hashlib, os, pathlib, subprocess, sys, time
from concurrent.futures import ProcessPoolExecutor

AQUI = pathlib.Path(__file__).resolve().parent; MOD = AQUI.parent; SAIDA = MOD / 'src/main/resources/assets/infectados'
sys.path.insert(0, str(AQUI))
PIXELS, PIXELS_ESPECIAIS = 16, 32          # pixels da textura por bloco; 16 é o do jogador
# O png é conferido pelos pixels: a compressão do arquivo muda com a versão do Pillow
ESPERADO = {'infectados.bin': 'e55cf4286ca5502e3da20126ccbdf7c05ebc3fcc5856017074ca82461ca82caa', 'pixels de infectados.png': '94f339c7e75bd73c9d8b11579ade6e4080ada049adde974df58eff42e9e20b29'}


def confere():
    from PIL import Image
    with Image.open(SAIDA / 'textures/infectados.png') as im: px = hashlib.sha256(repr((im.mode, im.size)).encode() + im.tobytes()).hexdigest()
    return {'infectados.bin': hashlib.sha256((SAIDA / 'infectados.bin').read_bytes()).hexdigest(), 'pixels de infectados.png': px}


def gera():
    import especiales as E, exporta, gente as G, zombi as Z
    t = time.time(); base = [dict(nombre=n, oficio='vecino', rigida=n == 'X', cerca=Z.malla(Z.partes(n), a), lejos=Z.malla(Z.lejos(), 16) if n != 'X' else None) for n, a in ((n, Z.VERSIONES[n]) for n in 'XYZ')]
    with ProcessPoolExecutor(4) as x: gente = [y.result() for y in [x.submit(f, q, n) for f, q, n in [(G.hace, q, PIXELS) for q in G.TODAS] + [(E.hace, q, PIXELS_ESPECIAIS) for q in E.TODOS]]]
    exporta.ATLAS, exporta.ANCHO = 1024, 4096; (SAIDA / 'textures').mkdir(parents=True, exist_ok=True); exporta.main(str(SAIDA), base + gente, Z.munones())
    (SAIDA / 'infectados.png').replace(SAIDA / 'textures/infectados.png'); print(f'arte pronta em {time.time() - t:.0f} s')


if __name__ == '__main__':
    gera(); tem = confere(); ruim = [n for n in ESPERADO if tem[n] != ESPERADO[n]]
    for n in ESPERADO: print('ok  ' if n not in ruim else 'DIFERENTE', n, tem[n])
    if ruim: sys.exit('A arte gerada não é a esperada: confira a versão do Python e do numpy. Se a mudança foi de propósito, atualize ESPERADO neste arquivo.')
    if '--so-arte' not in sys.argv: sys.exit(subprocess.run([str(MOD / ('gradlew.bat' if os.name == 'nt' else 'gradlew')), 'build', '--no-daemon'], cwd=MOD).returncode)
