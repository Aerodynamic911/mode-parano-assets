#!/usr/bin/env python3
"""Série « Pièce à conviction » (nouvelle identité « Dossier confidentiel », lancée le 16/12/2026).
Une pièce = un faux message RÉEL de type arnaque (SMS, e-mail, message d'acheteur), reproduit sous forme de fac-similé générique
(aucune vraie marque, aucun vrai numéro, aucun vrai lien), avec des indices numérotés cerclés en rouge, puis le réflexe et le tampon DÉJOUÉ.

Usage : python3 da/gen_piece_a_conviction.py <spec.json> <dossier-de-sortie>      -> 01.jpg … 04.jpg (1080x1350, JPEG q92)

spec.json :
{
  "dossier_no": "002", "episode": 1,                        // « PIÈCE À CONVICTION N° 1 »
  "kicker": "FAUX SMS DE LIVRAISON",
  "titre": ["Ce SMS est *faux*.", "Trouve pourquoi."],       // titre de la couverture ; « *mot* » = rouge
  "doc": {"type": "sms" | "mail" | "chat",
          "entete": [["De", "Suivi-Colis"], ["Objet", "..."]],   // lignes d'en-tête (mail : De/Objet ; sms/chat : un seul libellé d'expéditeur)
          "lignes": [{"t": "Texte de la ligne", "indice": 1}, {"t": "Autre ligne"}]},   // « indice » = numéro du repère rouge sur cette ligne
  "indices": [{"n": 1, "titre": "Un lien raccourci", "texte": "Un vrai transporteur ..."}, ...],   // 2 à 4 indices
  "reflexe": {"titre": ["Le *réflexe*"], "etapes": ["Ne clique pas.", "Transfère au 33700.", "..."], "tampon": "DÉJOUÉ"},
  "cta": {"titre": ["Commente *COLIS*"], "sous": "et je t'envoie le dossier en message privé."}
}
Règles : texte du fac-similé 100 % fictif et générique ; chaque indice vient d'une source citée dans la légende du post ; pas d'emoji dans les images.
Slide 4 = l'UNE action finale (même formulation que la légende).
"""
import json, pathlib, re, sys
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "shorts-youtube" / "outils"))
import dossier_theme as DT

W, H, M = 1080, 1350, 90

LABELS = {"fr": {"conf": "CONFIDENTIEL", "dossier": "DOSSIER N° ", "piece": "PIÈCE", "swipe": "SWIPE", "handle": "@mode.parano", "pc": "PIÈCE À CONVICTION N° ", "indices": "INDICES", "reflexe": "RÉFLEXE", "fin": "FIN", "deja": "DÉJOUÉ", "caviarde": "CODE CAVIARDÉ", "indices_titre": "Les *indices*"},
          "en": {"conf": "CONFIDENTIAL", "dossier": "CASE FILE No. ", "piece": "EXHIBIT", "swipe": "SWIPE", "handle": "@modeparano.en", "pc": "EXHIBIT No. ", "indices": "CLUES", "reflexe": "REFLEX", "fin": "END", "deja": "BUSTED", "caviarde": "CODE REDACTED", "indices_titre": "The *clues*"}}
L = LABELS["fr"]   # langue active : spec["lang"] = "en" pour le compte anglais (modeparano.en)
PAPIER, ENCRE, ROUGE, GRIS = DT.PAPIER, DT.ENCRE, DT.ROUGE, DT.GRIS
TITRE, ETIQ, TEXTE = DT.police("titre"), DT.police("etiquette"), DT.police("texte")
FEUILLE = (255, 251, 240)

def f(path, size): return ImageFont.truetype(path, size)
def segs(line): return [(p.strip("*"), p.startswith("*")) for p in re.findall(r"\*[^*]+\*|[^*]+", line)]
def wid(d, ss, font): return sum(d.textlength(t, font=font) for t, _ in ss)
def draw(d, ss, font, x, y):
    for t, red in ss:
        d.text((x, y), t, font=font, fill=ROUGE if red else ENCRE); x += d.textlength(t, font=font)
def wrap(d, text, font, maxw):
    lignes, cur = [], ""
    for m in text.split():
        t = (cur + " " + m).strip()
        if d.textlength(t, font=font) <= maxw: cur = t
        else: lignes.append(cur); cur = m
    if cur: lignes.append(cur)
    return lignes
def fond():
    im = Image.new("RGB", (W, H), PAPIER); d = ImageDraw.Draw(im)
    for x in range(30, W, 60):
        for y in range(30, H, 60): d.point((x, y), fill=(232, 223, 204))
    return im, d
def entete(d, gauche):
    k = f(ETIQ, 28); d.text((M, 90), gauche, font=k, fill=ENCRE)
    w = d.textlength(L["conf"], font=k); d.text((W - M - w, 90), L["conf"], font=k, fill=ROUGE)
def pied(d, i, n):
    if i < n:
        k = f(ETIQ, 32); d.text((M, 1240), L["swipe"], font=k, fill=ENCRE)
        ax = M + d.textlength(L["swipe"], font=k) + 22; ay = 1257
        d.line((ax, ay, ax + 44, ay), fill=ENCRE, width=4); d.line((ax + 30, ay - 12, ax + 44, ay), fill=ENCRE, width=4); d.line((ax + 30, ay + 12, ax + 44, ay), fill=ENCRE, width=4)
    else: d.text((M, 1240), L["handle"], font=f(ETIQ, 32), fill=ENCRE)
def tampon(im, texte, cx, cy, angle=-6, taille=70):
    taille = int(taille)
    k = f(TITRE, taille); tmp = Image.new("RGBA", (980, 300), (0, 0, 0, 0)); td = ImageDraw.Draw(tmp)
    w = td.textlength(texte, font=k); bw = int(w + 90); x0 = (980 - bw) // 2
    td.rectangle((x0, 40, x0 + bw, 250), outline=ROUGE + (255,), width=9)
    td.text((x0 + 45, 62), texte, font=k, fill=ROUGE + (255,))
    tmp = tmp.rotate(angle, resample=Image.BICUBIC, expand=True)
    im.paste(tmp, (int(cx - tmp.width / 2), int(cy - tmp.height / 2)), tmp)
def badge(d, x, y, n, r=26):
    d.ellipse((x - r, y - r, x + r, y + r), fill=ROUGE)
    k = f(ETIQ, 34); w = d.textlength(str(n), font=k); d.text((x - w / 2, y - 19), str(n), font=k, fill=PAPIER)
def titre_bloc(d, lignes, y, taille, maxw=W - 2 * M):
    ft = f(TITRE, taille)
    while taille > 60 and max(wid(d, segs(l), ft) for l in lignes) > maxw: taille -= 4; ft = f(TITRE, taille)
    for l in lignes: draw(d, segs(l), ft, M, y); y += int(taille * 1.12)
    return y

def facsimile(im, d, doc, y0, avec_indices, taille=38):
    """Dessine le faux message ; renvoie la position y de fin. Les repères rouges apparaissent si avec_indices."""
    ft = f(TEXTE, taille); pas = int(taille * 1.42); fh = f(ETIQ, 26); hh = int(taille * 1.2); x0, x1 = M, W - M; pad = 36; larg = x1 - x0 - 2 * pad - 70
    lignes_rendues, haut = [], 0
    for l in doc["lignes"]:
        for sub in wrap(d, l["t"], ft, larg): lignes_rendues.append((sub, l.get("indice"), sub is None)); haut += pas
        haut += 10
    entetes = doc.get("entete", []); h = pad + len(entetes) * hh + (24 if entetes else 0) + haut + pad
    d.rounded_rectangle((x0, y0, x1, y0 + h), radius=28, fill=FEUILLE, outline=ENCRE, width=5)
    y = y0 + pad
    for lib, val in entetes:
        d.text((x0 + pad, y), f"{lib.upper()} :", font=fh, fill=GRIS)
        d.text((x0 + pad + d.textlength(f"{lib.upper()} :", font=fh) + 16, y), val, font=f(TEXTE, 32), fill=ENCRE); y += hh
    if entetes: d.line((x0 + pad, y + 6, x1 - pad, y + 6), fill=ENCRE, width=2); y += 24
    for l in doc["lignes"]:
        subs = wrap(d, l["t"], ft, larg); top = y
        for sub in subs: d.text((x0 + pad + 70, y), sub, font=ft, fill=ENCRE); y += pas
        if l.get("indice") and avec_indices:
            ymid = 0
            d.rounded_rectangle((x0 + pad + 58, top - 4, x1 - pad + 6, y), radius=10, outline=ROUGE, width=4)
            badge(d, x0 + pad + 16, top + pas // 2 - 2, l["indice"], 22 if taille < 36 else 26)
        y += 10
    return y0 + h

def rendre(spec, out):
    global L
    L = LABELS[spec.get("lang", "fr")]
    out = pathlib.Path(out); out.mkdir(parents=True, exist_ok=True)
    no = spec.get("dossier_no", "000"); ep = spec.get("episode", 1); n = 4
    # 1 couverture : la pièce SANS repères
    im, d = fond(); entete(d, f"{L['dossier']}{no}")
    d.text((M, 170), f"{L['pc']}{ep}", font=f(ETIQ, 34), fill=ROUGE)
    d.text((M, 222), spec.get("kicker", "").upper(), font=f(ETIQ, 28), fill=GRIS)
    y = titre_bloc(d, spec["titre"], 280, 84)
    facsimile(im, d, spec["doc"], y + 36, False); pied(d, 1, n); im.save(out / "01.jpg", quality=92)
    # 2 la même pièce AVEC repères, puis la liste des indices
    im, d = fond(); entete(d, f"{L['piece']} {ep} / {L['indices']}")
    y = titre_bloc(d, [L["indices_titre"]], 170, 76)
    fin = facsimile(im, d, spec["doc"], y + 20, True, 30)
    fb, fk = f(TEXTE, 31), f(TITRE, 36); y = fin + 34
    for ind in spec["indices"]:
        badge(d, M + 26, y + 26, ind["n"])
        d.text((M + 74, y + 2), ind["titre"], font=fk, fill=ENCRE); y += 48
        for l in wrap(d, ind["texte"], fb, W - 2 * M - 74): d.text((M + 74, y), l, font=fb, fill=ENCRE); y += 42
        y += 14
    pied(d, 2, n); im.save(out / "02.jpg", quality=92)
    # 3 le réflexe + tampon
    r = spec["reflexe"]; im, d = fond(); entete(d, f"{L['piece']} {ep} / {L['reflexe']}")
    y = titre_bloc(d, r["titre"], 260, 92) + 30
    fb = f(TEXTE, 42)
    for i, e in enumerate(r["etapes"], 1):
        d.text((M, y), f"{i:02d}", font=f(ETIQ, 42), fill=ROUGE)
        for l in wrap(d, e, fb, W - 2 * M - 100): d.text((M + 100, y), l, font=fb, fill=ENCRE); y += 60
        y += 24
    tampon(im, r.get("tampon", L["deja"]), 700, 960, -7, 120); pied(d, 3, n); im.save(out / "03.jpg", quality=92)
    # 4 appel final
    c = spec["cta"]; im, d = fond(); entete(d, f"{L['piece']} {ep} / {L['fin']}")
    y = titre_bloc(d, c["titre"], 380, 104) + 40
    for l in wrap(d, c["sous"], f(TEXTE, 44), W - 2 * M): d.text((M, y), l, font=f(TEXTE, 44), fill=ENCRE); y += 64
    pied(d, 4, n); im.save(out / "04.jpg", quality=92)
    print(f"OK 4 slides -> {out}")

if __name__ == "__main__":
    rendre(json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8")), sys.argv[2])
