# Uso: tomlset.py arquivo "secao" chave valor  -- troca 'chave = ...' dentro da secao [secao] exata (forge toml).
import sys, re
f, sec, key, val = sys.argv[1:5]
lines = open(f, encoding="utf-8").read().split("\n"); cur = None; done = 0
for i, l in enumerate(lines):
    m = re.match(r'^\s*\[\s*([^\]]+?)\s*\]\s*$', l)
    if m: cur = m.group(1).strip('"'); continue
    if cur == sec and re.match(r'^\s*"?' + re.escape(key) + r'"?\s*=', l):
        ind = re.match(r'^(\s*)', l).group(1); k = l.strip().split("=")[0].strip()
        lines[i] = f"{ind}{k} = {val}"; done += 1
open(f, "w", encoding="utf-8").write("\n".join(lines))
print(f"{f} [{sec}] {key}={val}: {done} alteracao(oes)")
if not done: sys.exit(1)
