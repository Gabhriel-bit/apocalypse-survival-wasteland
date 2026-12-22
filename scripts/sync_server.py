# Copia jars nao-client-only + overrides do pack para o servidor de teste.
import sys, os, glob, tomllib, shutil
pack, cache, srv = sys.argv[1:4]
mods = os.path.join(srv, "mods"); shutil.rmtree(mods, ignore_errors=True); os.makedirs(mods)
n = 0
for p in glob.glob(os.path.join(pack, "mods", "*.pw.toml")):
    d = tomllib.load(open(p, "rb"))
    if d.get("side", "both") == "client": continue
    shutil.copy2(os.path.join(cache, d["filename"]), mods); n += 1
for sub in ("config", "defaultconfigs", "kubejs", "ldlib"):
    src = os.path.join(pack, sub)
    if os.path.isdir(src): shutil.copytree(src, os.path.join(srv, sub), dirs_exist_ok=True)
print("mods copiados:", n)
