# Gera data/ref/refs.json (referências cruzadas, OpenBible.info, CC BY) e data/ref/mapa.json (Natural Earth, domínio público).
# Uso: python3 ferramentas/gerar-referencias.py <pasta sql extras do scrollmapper/bible_databases> <pasta natural earth>
import json, re, sys, glob, os
D = "../biblia-concordancia/data/"
META = json.load(open(D + "canonical/meta.json"))
EN = "Genesis,Exodus,Leviticus,Numbers,Deuteronomy,Joshua,Judges,Ruth,I Samuel,II Samuel,I Kings,II Kings,I Chronicles,II Chronicles,Ezra,Nehemiah,Esther,Job,Psalms,Proverbs,Ecclesiastes,Song of Solomon,Isaiah,Jeremiah,Lamentations,Ezekiel,Daniel,Hosea,Joel,Amos,Obadiah,Jonah,Micah,Nahum,Habakkuk,Zephaniah,Haggai,Zechariah,Malachi,Matthew,Mark,Luke,John,Acts,Romans,I Corinthians,II Corinthians,Galatians,Ephesians,Philippians,Colossians,I Thessalonians,II Thessalonians,I Timothy,II Timothy,Titus,Philemon,Hebrews,James,I Peter,II Peter,I John,II John,III John,Jude,Revelation of John".split(",")
IDX = {n: i for i, n in enumerate(EN)}
for i, n in enumerate(EN):
    IDX[n.replace("III ", "3 ").replace("II ", "2 ").replace("I ", "1 ")] = i
IDX["Revelation"] = 65; IDX["Psalm"] = 18
ok = lambda b, c, v: 1 <= c <= len(META[b][2]) and 1 <= v <= META[b][2][c - 1]
R, fora, ruins = {}, 0, set()
pat = re.compile(r"VALUES \('([^']+)', (\d+), (\d+), '([^']+)', (\d+), (\d+), (\d+), (-?\d+)\)")
for f in sorted(glob.glob(sys.argv[1] + "/cross_references_*.sql")):
    for m in pat.finditer(open(f).read()):
        a, c, v, b2, c2, v2, f2, votos = m.group(1), int(m[2]), int(m[3]), m[4], int(m[5]), int(m[6]), int(m[7]), int(m[8])
        if a not in IDX or b2 not in IDX: ruins.add(a if a not in IDX else b2); continue
        a, b2 = IDX[a], IDX[b2]
        if votos < 3 or not ok(a, c, v) or not ok(b2, c2, v2): fora += 1; continue
        fim = f2 if f2 > v2 and ok(b2, c2, f2) else v2
        R.setdefault((a, c, v), {}); k = (b2, c2, v2, fim); R[(a, c, v)][k] = max(votos, R[(a, c, v)].get(k, -9))
assert not ruins, ruins
out = {}
for (a, c, v), d in sorted(R.items()):
    l = sorted(d.items(), key=lambda x: -x[1])[:8]
    out[f"{a}.{c}.{v}"] = " ".join(f"{k[0]}.{k[1]}.{k[2]}" + (f"-{k[3]}" if k[3] > k[2] else "") for k, _ in l)
os.makedirs(D + "ref", exist_ok=True)
json.dump(out, open(D + "ref/refs.json", "w"), separators=(",", ":"))
print("versículos com referências:", len(out), "| ligações:", sum(len(x.split()) for x in out.values()), "| descartadas:", fora)

def corta(p, x0, y0, x1, y1):
    for dentro, corte in ((lambda q: q[0] >= x0, lambda a, b: (x0, a[1] + (b[1]-a[1])*(x0-a[0])/(b[0]-a[0]))), (lambda q: q[0] <= x1, lambda a, b: (x1, a[1] + (b[1]-a[1])*(x1-a[0])/(b[0]-a[0]))),
                          (lambda q: q[1] >= y0, lambda a, b: (a[0] + (b[0]-a[0])*(y0-a[1])/(b[1]-a[1]), y0)), (lambda q: q[1] <= y1, lambda a, b: (a[0] + (b[0]-a[0])*(y1-a[1])/(b[1]-a[1]), y1))):
        s = []
        for i in range(len(p)):
            a, b = p[i-1], p[i]
            if dentro(b):
                if not dentro(a): s.append(corte(a, b))
                s.append(b)
            elif dentro(a): s.append(corte(a, b))
        p = s
        if not p: return p
    return p
def poligonos(arq, cx, passo):
    r = []
    for f in json.load(open(arq))["features"]:
        g = f["geometry"]; ps = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
        for p in ps:
            for anel in p:
                q = corta([tuple(z[:2]) for z in anel], *cx); u = []
                for x, y in q:
                    z = (round(x, 3), round(y, 3))
                    if not u or abs(z[0]-u[-1][0]) + abs(z[1]-u[-1][1]) >= passo or z[0] in (cx[0], cx[2]) or z[1] in (cx[1], cx[3]): u.append(z)
                if len(u) > 3: r.append([n for z in u for n in z])
    return r
NE = sys.argv[2]; mapa = {}
for nome, cx, terra, passo in (("mundo", (10, 25.5, 50, 44), "ne_50m_land", .06), ("israel", (33.9, 30.95, 36.7, 33.75), "ne_10m_land", .008)):
    mapa[nome] = {"cx": cx, "terra": poligonos(f"{NE}/{terra}.geojson", cx, passo), "lagos": poligonos(f"{NE}/ne_10m_lakes.geojson", cx, passo)}
    print(nome, len(mapa[nome]["terra"]), "terras", len(mapa[nome]["lagos"]), "lagos")
json.dump(mapa, open(D + "ref/mapa.json", "w"), separators=(",", ":"))
