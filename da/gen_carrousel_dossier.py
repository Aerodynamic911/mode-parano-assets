#!/usr/bin/env python3
"""Générateur de carrousels Instagram 1080x1350 dans la nouvelle identité « Dossier confidentiel » (11/12/2026).

Usage : python3 da/gen_carrousel_dossier.py <spec.json> <dossier-de-sortie>      -> 01.jpg, 02.jpg, ... (JPEG qualité 92)
Fonctionne pour TOUS les carrousels (arnaques, réglages, outil du mercredi, post Proton). Polices : Space Grotesk Bold, Courier Prime Bold, Inter
(téléchargées au besoin par shorts-youtube/outils/dossier_theme.py). « *mot* » = mot en rouge. Pas d'emoji dans les images.

spec.json :
{
  "dossier_no": "096",                     // numéro du post (affiché « DOSSIER N° 096 »)
  "slides": [
    {"type": "cover", "kicker": "ARNAQUE DU SOIR", "titre": ["Ton « conseiller »", "t'appelle *ce soir* ?"], "sous": "Texte court sous le titre", "tampon": "DÉJOUÉ"},
    {"type": "piece", "kicker": "PIÈCE 1", "titre": ["Raccroche."], "corps": ["Phrase 1.", "Phrase 2."], "items": ["puce 1", "puce 2"]},
    {"type": "limites", "titre": ["Les *limites*"], "items": ["...", "..."]},          // obligatoire pour un outil ou un post Proton
    {"type": "cta", "titre": ["Commente *RACCROCHE*"], "sous": "et je t'envoie le guide en message privé.", "mention": "Partenariat"}   // « mention » facultatif (post Proton seulement)
  ]
}
Le dernier slide « cta » porte l'UNE action finale du post (même formulation que la légende). Le numéro « PIÈCE n / N » et « SWIPE → » sont ajoutés automatiquement.
"""
import json, math, pathlib, re, sys
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "shorts-youtube" / "outils"))
import dossier_theme as DT

W, H, M = 1080, 1350, 90

LABELS = {"fr": {"conf": "CONFIDENTIEL", "dossier": "DOSSIER N° ", "piece": "PIÈCE", "swipe": "SWIPE", "handle": "@mode.parano", "pc": "PIÈCE À CONVICTION N° ", "indices": "INDICES", "reflexe": "RÉFLEXE", "fin": "FIN", "deja": "DÉJOUÉ", "caviarde": "CODE CAVIARDÉ"},
          "en": {"conf": "CONFIDENTIAL", "dossier": "CASE FILE No. ", "piece": "EXHIBIT", "swipe": "SWIPE", "handle": "@modeparano.en", "pc": "EXHIBIT No. ", "indices": "CLUES", "reflexe": "REFLEX", "fin": "END", "deja": "BUSTED", "caviarde": "CODE REDACTED"}}
L = LABELS["fr"]   # langue active : spec["lang"] = "en" pour le compte anglais (modeparano.en)
PAPIER, ENCRE, ROUGE, GRIS = DT.PAPIER, DT.ENCRE, DT.ROUGE, DT.GRIS
TITRE, ETIQ, TEXTE = DT.police("titre"), DT.police("etiquette"), DT.police("texte")

def f(path, size): return ImageFont.truetype(path, size)
def segs(line): return [(p.strip("*"), p.startswith("*")) for p in re.findall(r"\*[^*]+\*|[^*]+", line)]
def wid(d, ss, font): return sum(d.textlength(t, font=font) for t, _ in ss)
def draw(d, ss, font, x, y):
    for t, red in ss:
        d.text((x, y), t, font=font, fill=ROUGE if red else ENCRE); x += d.textlength(t, font=font)
def wrap(d, text, font, maxw):
    mots, lignes, cur = text.split(), [], ""
    for m in mots:
        t = (cur + " " + m).strip()
        if d.textlength(t, font=font) <= maxw: cur = t
        else: lignes.append(cur); cur = m
    if cur: lignes.append(cur)
    return lignes
def fond():
    im = Image.new("RGB", (W, H), PAPIER); d = ImageDraw.Draw(im)
    for x in range(30, W, 60):                         # grille de points très discrète (comme les planches)
        for y in range(30, H, 60): d.point((x, y), fill=(232, 223, 204))
    return im, d
def entete(d, gauche):
    k = f(ETIQ, 28); d.text((M, 90), gauche, font=k, fill=ENCRE)
    w = d.textlength(L["conf"], font=k); d.text((W - M - w, 90), L["conf"], font=k, fill=ROUGE)
def tampon(im, texte, cx, cy, angle=-6):
    k = f(TITRE, 62); tmp = Image.new("RGBA", (700, 220), (0, 0, 0, 0)); td = ImageDraw.Draw(tmp)
    w = td.textlength(texte, font=k); bw = int(w + 90)
    x0 = (700 - bw) // 2
    td.rectangle((x0, 40, x0 + bw, 170), outline=ROUGE + (255,), width=8)
    td.text((x0 + 45, 62), texte, font=k, fill=ROUGE + (255,))
    tmp = tmp.rotate(angle, resample=Image.BICUBIC, expand=True)
    im.paste(tmp, (int(cx - tmp.width / 2), int(cy - tmp.height / 2)), tmp)
def titre_bloc(d, lignes, y, taille=104, maxw=W - 2 * M):
    ft = f(TITRE, taille)
    while taille > 60 and max(wid(d, segs(l), ft) for l in lignes) > maxw:
        taille -= 4; ft = f(TITRE, taille)
    for l in lignes:
        draw(d, segs(l), ft, M, y); y += int(taille * 1.12)
    return y
def corps_bloc(d, textes, y, taille=40):
    fb = f(TEXTE, taille)
    for t in textes:
        for l in wrap(d, t, fb, W - 2 * M): d.text((M, y), l, font=fb, fill=ENCRE); y += int(taille * 1.45)
        y += 14
    return y
def puces(d, items, y, taille=40):
    fb = f(TEXTE, taille); fk = f(ETIQ, taille)
    for i, t in enumerate(items, 1):
        d.text((M, y), f"{i:02d}", font=fk, fill=ROUGE)
        for l in wrap(d, t, fb, W - 2 * M - 90): d.text((M + 90, y), l, font=fb, fill=ENCRE); y += int(taille * 1.4)
        y += 18
    return y

def rendre(spec, out):
    global L
    L = LABELS[spec.get("lang", "fr")]
    out = pathlib.Path(out); out.mkdir(parents=True, exist_ok=True)
    slides, no = spec["slides"], spec.get("dossier_no", "000"); n = len(slides)
    for i, s in enumerate(slides, 1):
        im, d = fond(); t = s["type"]
        entete(d, f"{L['dossier']}{no}" if t == "cover" else f"{L['piece']} {i - 1} / {n - 1}")
        if t == "cover":
            k = f(ETIQ, 36); d.text((M, 330), s.get("kicker", "").upper(), font=k, fill=ROUGE)
            y = titre_bloc(d, s["titre"], 400, 112)
            if s.get("sous"): corps_bloc(d, [s["sous"]], y + 40, 42)
            if s.get("tampon"): tampon(im, s["tampon"], 760, 1110)
        else:
            if s.get("kicker") and t == "piece" and not s["kicker"].upper().startswith(L["piece"]): d.text((M, 200), s["kicker"].upper(), font=f(ETIQ, 32), fill=ROUGE)
            y = titre_bloc(d, s["titre"], 260 if t != "cta" else 380, 88 if t != "cta" else 104)
            y += 40
            if s.get("corps"): y = corps_bloc(d, s["corps"], y)
            if s.get("items"): y = puces(d, s["items"], y + 10)
            if t == "cta":
                if s.get("sous"): corps_bloc(d, [s["sous"]], y, 44)
                if s.get("mention"):
                    k = f(ETIQ, 32); w = d.textlength(s["mention"].upper(), font=k)
                    d.rectangle((M, 1130, M + w + 50, 1196), outline=ENCRE, width=4); d.text((M + 25, 1143), s["mention"].upper(), font=k, fill=ENCRE)
        if i < n:
            d.text((M, 1240), L["swipe"], font=f(ETIQ, 32), fill=ENCRE)
            ax = M + d.textlength(L["swipe"], font=f(ETIQ, 32)) + 22; ay = 1257     # flèche dessinée (Courier Prime n'a pas le glyphe)
            d.line((ax, ay, ax + 44, ay), fill=ENCRE, width=4); d.line((ax + 30, ay - 12, ax + 44, ay), fill=ENCRE, width=4); d.line((ax + 30, ay + 12, ax + 44, ay), fill=ENCRE, width=4)
        else: d.text((M, 1240), L["handle"], font=f(ETIQ, 32), fill=ENCRE)
        im.save(out / f"{i:02d}.jpg", quality=92)
    print(f"OK {n} slides -> {out}")

if __name__ == "__main__":
    rendre(json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8")), sys.argv[2])
