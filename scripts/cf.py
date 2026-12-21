import json, sys, urllib.request, urllib.parse
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"
def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    return json.load(urllib.request.urlopen(req, timeout=60))
def search(text, n=10):
    q = urllib.parse.urlencode({"gameId":432,"index":0,"classId":6,"filterText":text,"pageSize":n,"sortField":1})
    d = get("https://www.curseforge.com/api/v1/mods/search?"+q)
    for m in d["data"]:
        print(m["id"], m["slug"], "|", m["name"], "|", m.get("author",{}).get("username"), "| dl", m.get("downloads"))
def files(pid, ver="1.20.1", loader="Forge", n=8):
    out=[]; idx=0
    while True:
        d = get(f"https://www.curseforge.com/api/v1/mods/{pid}/files?pageIndex={idx}&pageSize=50&sort=dateCreated&sortDescending=true&removeAlphas=false")
        for f in d["data"]:
            gv=f["gameVersions"]
            if (ver in gv) and (loader is None or loader in gv):
                out.append(f)
        if len(d["data"])<50 or len(out)>=n or idx>40: break
        idx+=1
    for f in out[:n]:
        print(f["id"], f["fileName"], f["gameVersions"], "rt", f["releaseType"], f["dateCreated"][:10])
if __name__=="__main__":
    c=sys.argv[1]
    if c=="s": search(" ".join(sys.argv[2:]))
    elif c=="f": files(sys.argv[2], *(sys.argv[3:4] or ["1.20.1"]))
