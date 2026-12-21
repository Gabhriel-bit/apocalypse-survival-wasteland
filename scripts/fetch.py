# Baixa os jars referenciados em pack/mods/*.pw.toml para um diretorio cache, verifica sha1.
import sys, os, glob, tomllib, hashlib, urllib.request, urllib.parse
pack, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
UA = "Mozilla/5.0"
for p in sorted(glob.glob(os.path.join(pack, "mods", "*.pw.toml"))):
    d = tomllib.load(open(p, "rb"))
    fn = d["filename"]; fid = d["update"]["curseforge"]["file-id"]
    dst = os.path.join(out, fn)
    if os.path.exists(dst) and hashlib.sha1(open(dst,"rb").read()).hexdigest() == d["download"]["hash"]:
        continue
    ok = False
    for host in ("https://mediafilez.forgecdn.net", "https://edge.forgecdn.net"):
        url = f"{host}/files/{fid//1000}/{fid%1000}/{urllib.parse.quote(fn)}"
        try:
            data = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=120).read()
        except Exception as e:
            print("ERR", fn, host, e); continue
        if hashlib.sha1(data).hexdigest() == d["download"]["hash"]:
            open(dst, "wb").write(data); ok = True; print("OK", fn); break
        print("HASH MISMATCH", fn, host)
    if not ok: print("FAIL", fn)
