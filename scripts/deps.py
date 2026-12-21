# Lista modIds providos e dependencias obrigatorias (mods.toml) de cada jar; aponta faltantes.
import sys, os, zipfile, tomllib, re, glob
d = sys.argv[1]; skipclient = len(sys.argv) > 2
provided = {"minecraft":"1.20.1","forge":"47.4.32","java":"21"}
info = {}
for j in sorted(glob.glob(os.path.join(d, "*.jar"))):
    try:
        z = zipfile.ZipFile(j)
        if "META-INF/mods.toml" not in z.namelist():
            info[j] = ([], []); print("NO mods.toml:", os.path.basename(j)); continue
        raw = z.read("META-INF/mods.toml").decode("utf-8", "replace")
        t = tomllib.loads(raw)
    except Exception as e:
        print("PARSE ERR", os.path.basename(j), e); continue
    mods = [(m["modId"], str(m.get("version"))) for m in t.get("mods", [])]
    for n in z.namelist():
        if n.startswith("META-INF/jarjar/") and n.endswith(".jar"):
            try:
                import io
                zz = zipfile.ZipFile(io.BytesIO(z.read(n)))
                tt = tomllib.loads(zz.read("META-INF/mods.toml").decode("utf-8","replace"))
                for m in tt.get("mods", []): provided.setdefault(m["modId"], "jij:"+os.path.basename(n))
            except Exception: pass
    for mid, v in mods: provided[mid] = v
    deps = []
    for mid, _ in mods:
        for dep in t.get("dependencies", {}).get(mid, []):
            mand = dep.get("mandatory", dep.get("type","required")=="required")
            if mand: deps.append((dep["modId"], dep.get("versionRange",""), dep.get("side","BOTH")))
    info[j] = (mods, deps)
for j, (mods, deps) in info.items():
    for mid, vr, side in deps:
        flag = "" if mid in provided else "  <<< MISSING"
        if mid in ("minecraft","forge","java"): continue
        print(f"{os.path.basename(j)[:45]:45} {','.join(m for m,_ in mods)[:25]:25} -> {mid} {vr} [{side}] have={provided.get(mid)}{flag}")
