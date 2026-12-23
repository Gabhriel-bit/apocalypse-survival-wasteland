# Ajusta campos de topo do manifest.json dentro dos zips exportados (sem tocar no resto do zip).
# Uso:
#   python -I scripts/cf_manifest.py --author NOME [--project-id N] [--recommended-ram MB] dist/*.zip
# O packwiz exporta "author" vazio quando pack.toml não tem author, e "projectID": 0.
# O projeto no CurseForge é "Apocalypse Survival - Wasteland", Project ID 1893414. Todo export precisa de
# --project-id 1893414, porque o packwiz não tem opção para esse campo e a moderação recusa
# "Invalid manifest: References Project ID X, should be Y".
# --recommended-ram grava minecraft.recommendedRam (o app do CF sugere essa RAM; o packwiz não gera o campo).
# O pack usa --recommended-ram 8192.
import argparse, json, os, shutil, tempfile, zipfile

ap = argparse.ArgumentParser()
ap.add_argument("--author")
ap.add_argument("--project-id", type=int)
ap.add_argument("--recommended-ram", type=int)
ap.add_argument("zips", nargs="+")
a = ap.parse_args()

for z in a.zips:
    src = zipfile.ZipFile(z)
    m = json.loads(src.read("manifest.json"))
    before = (m.get("author"), m.get("projectID"))
    if a.author is not None:
        m["author"] = a.author
    if a.project_id is not None:
        m["projectID"] = a.project_id
    if a.recommended_ram is not None:
        m.setdefault("minecraft", {})["recommendedRam"] = a.recommended_ram
    fd, tmp = tempfile.mkstemp(suffix=".zip", dir=os.path.dirname(os.path.abspath(z)))
    os.close(fd)
    with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as dst:
        for info in src.infolist():
            data = src.read(info.filename)
            if info.filename == "manifest.json":
                data = (json.dumps(m, indent=2, ensure_ascii=False) + "\n").encode("utf-8")
            dst.writestr(info, data, compress_type=zipfile.ZIP_DEFLATED)
    src.close()
    shutil.move(tmp, z)
    print(f"{os.path.basename(z)}: author/projectID {before} -> {(m.get('author'), m.get('projectID'))}"
          f", recommendedRam {m.get('minecraft', {}).get('recommendedRam')}")
