# Para cada mod do pack, lista dependencias obrigatorias declaradas no CurseForge (nivel projeto) que nao estao no pack.
import glob, os, sys, tomllib, json, urllib.request
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"
pack = sys.argv[1]
ids = {}
for p in glob.glob(os.path.join(pack, "mods", "*.pw.toml")):
    d = tomllib.load(open(p, "rb")); ids[d["update"]["curseforge"]["project-id"]] = d["name"]
for pid, name in sorted(ids.items(), key=lambda x: x[1]):
    r = json.load(urllib.request.urlopen(urllib.request.Request(f"https://www.curseforge.com/api/v1/mods/{pid}/dependencies?index=0&pageSize=50", headers={"User-Agent": UA})))
    for dep in r["data"]:
        if dep["type"] == "RequiredDependency" and dep["id"] not in ids:
            print(f"{name}: requer {dep['name']} ({dep['slug']}, {dep['id']}) - FALTA")
