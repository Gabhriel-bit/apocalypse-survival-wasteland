"""Tiros ao longe: das gravações livres (CC0) para o que se ouve a 100 ou a 300 blocos.

Uso:  python scripts/gen_tiros.py --biblioteca PASTA_DA_FREE_FIREARM_SOUND_LIBRARY --ffmpeg FFMPEG      (numpy)

Fonte: The Free Firearm Sound Library, CC0 1.0 (https://opengameart.org/content/the-free-firearm-sound-library).
A distância come o agudo e o estalo, e sobra o corpo grave com o eco das casas e do morro. Cada arma sai em dois jogos, perto (90 a 170
blocos) e longe, com três gravações diferentes por jogo. Mono, para o jogo saber de que lado vem. A mesma entrada gera sempre a mesma saída.
"""
import argparse, glob, os, subprocess
import numpy as np

SAI = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'pack', 'kubejs', 'assets', 'apocalypse_tiros', 'sounds')
TX = 44100
# arma: (arquivo, segundo em que o tiro começa)
ARMAS = {'fuzil': [('M_21P', 1.03), ('M_21P', 5.01), ('M_21P', 9.15)], 'semi': [('U_19P', 2.61), ('U_19P', 8.01), ('U_19P', 12.78)], 'rajada': [('C_36P', .64), ('C_36P', 4.47), ('C_34P', 9.11)],
         'escopeta': [('N_26P', .78), ('N_26P', 4.57), ('N_30P', 1.69)], 'pistola': [('A_42P', .94), ('A_42P', 5.0), ('X_31P', 1.08)]}
# corte do agudo (Hz), quanto de eco, duração (s), volume do pico
JOGOS = {'perto': (1700, .55, 2.6, .62), 'longe': (520, 1.1, 3.2, .5)}


def filtra(a, corte, ordem=2):
    f = np.fft.rfftfreq(len(a), 1 / TX); g = 1 / np.sqrt(1 + (f / corte) ** (2 * ordem)); g *= 1 / np.sqrt(1 + (45 / np.maximum(f, 1)) ** 4); return np.fft.irfft(np.fft.rfft(a) * g, len(a))


def eco(sem, corte):
    """resposta do vale: ruído que se apaga, com três ou quatro devoluções soltas"""
    r = np.random.default_rng(sem); n = int(2.4 * TX); t = np.arange(n) / TX; h = r.normal(0, 1, n) * np.exp(-t / .42) * np.clip(t / .06, 0, 1) * .012
    for a, g in zip(np.sort(r.uniform(.18, 1.25, 4)), (.34, .26, .18, .11)): i = int(a * TX); m = int(.05 * TX); h[i:i + m] += r.normal(0, 1, m) * np.hanning(m) * g * .06
    return filtra(h, corte)


def main():
    a = argparse.ArgumentParser(); a.add_argument('--biblioteca', required=True); a.add_argument('--ffmpeg', default='ffmpeg'); a = a.parse_args(); os.makedirs(SAI, exist_ok=True); total = 0
    for k, (arma, L) in enumerate(ARMAS.items()):
        for i, (arq, t0) in enumerate(L):
            f = glob.glob(os.path.join(glob.escape(a.biblioteca), '**', arq + '.wav'), recursive=True)[0]
            x = np.frombuffer(subprocess.run([a.ffmpeg, '-v', 'error', '-ss', str(max(0, t0 - .05)), '-t', '3.2', '-i', f, '-ac', '1', '-ar', str(TX), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
            for jogo, (corte, molhado, dura, pico) in JOGOS.items():
                n = int(dura * TX); y = np.zeros(n + int(2.4 * TX)); s = filtra(np.pad(x, (0, TX)), corte)[:n]; ini = max(0, int(np.argmax(np.abs(s) > .05 * np.abs(s).max())) - int(.02 * TX)); s = s[ini:]
                sub = int((.006 if jogo == 'perto' else .03) * TX); s[:sub] *= np.linspace(0, 1, sub); s = s / np.abs(s).max(); m = len(y)
                h = eco(100 * k + 10 * i + (jogo == 'longe'), corte); c = np.fft.irfft(np.fft.rfft(s, 2 * m) * np.fft.rfft(h, 2 * m), 2 * m)[:m]; c /= np.abs(c).max(); y[:len(s)] = s * (1 - .45 * (jogo == 'longe')); y += c * molhado * .5
                y = y[:n]; fim = int(.7 * TX); y[-fim:] *= np.linspace(1, 0, fim) ** 2; y *= pico / np.abs(y).max()
                p = os.path.join(SAI, f'{arma}_{jogo}{i + 1}.ogg'); subprocess.run([a.ffmpeg, '-v', 'error', '-y', '-f', 'f32le', '-ar', str(TX), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', '-c:a', 'libvorbis', '-q:a', '2', p], input=y.astype('<f4').tobytes(), check=True); total += os.path.getsize(p)
    print(len(os.listdir(SAI)), 'arquivos,', total // 1024, 'KB')


if __name__ == '__main__': main()
