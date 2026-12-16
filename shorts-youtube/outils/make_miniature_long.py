#!/usr/bin/env python3
"""Miniature (1280x720) et fond d'écran de fin (1920x1080) d'une vidéo YouTube LONGUE, identité « Dossier confidentiel ».
Usage : python3 make_miniature_long.py <dossier-de-sortie> [spec.json]   -> miniature-a.jpg, miniature-b.jpg, ecran-de-fin.png
Sans spec, utilise le « Dossier n° 002 : faux conseiller bancaire ». Aucun logo de vraie banque. Lisible en petit : 3 à 5 mots."""
import json, pathlib, re, sys
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import dossier_theme as DT
P, E, R, G = DT.PAPIER, DT.ENCRE, DT.ROUGE, DT.GRIS
T, K, I = DT.police("titre"), DT.police("etiquette"), DT.police("texte")
DEF = {"no": "002", "a": {"kicker": "FAUX CONSEILLER BANCAIRE", "l": ["Ta banque", "t'appelle ?"], "tampon": "RACCROCHE"},
       "b": {"kicker": "LA MÉTHODE COMPLÈTE", "l": ["Il connaît", "ton *nom*."], "tampon": "DÉJOUÉ"}, "fin": "Dossier n° 002 : faux conseiller bancaire"}
def parts(s): return [(p.strip("*"), p.startswith("*")) for p in re.findall(r"\*[^*]+\*|[^*]+", s)]
def fond(w, h, pas):
    im = Image.new("RGB", (w, h), P); d = ImageDraw.Draw(im)
    for x in range(pas // 2, w, pas):
        for y in range(pas // 2, h, pas): d.point((x, y), fill=(232, 223, 204))
    return im, d
def stamp(im, texte, cx, cy, angle, taille, epais=12):
    k = ImageFont.truetype(T, taille); tmp = Image.new("RGBA", (1100, 400), (0, 0, 0, 0)); td = ImageDraw.Draw(tmp)
    w = td.textlength(texte, font=k); bw = int(w + taille * .9); x0 = (1100 - bw) // 2
    td.rectangle((x0, 60, x0 + bw, 60 + int(taille * 1.55)), outline=R + (255,), width=epais)
    td.text((x0 + taille * .45, 60 + taille * .17), texte, font=k, fill=R + (255,))
    tmp = tmp.rotate(angle, resample=Image.BICUBIC, expand=True); im.paste(tmp, (int(cx - tmp.width / 2), int(cy - tmp.height / 2)), tmp)
def miniature(v, no, out):
    im, d = fond(1280, 720, 40); kf = ImageFont.truetype(K, 30)
    d.text((60, 44), f"DOSSIER N° {no}", font=kf, fill=E); w = d.textlength("CONFIDENTIEL", font=kf); d.text((1280 - 60 - w, 44), "CONFIDENTIEL", font=kf, fill=R)
    d.text((60, 110), v["kicker"], font=ImageFont.truetype(K, 34), fill=R)
    size = 138
    while size > 90 and max(sum(d.textlength(t, font=ImageFont.truetype(T, size)) for t, _ in parts(l)) for l in v["l"]) > 1000: size -= 6
    f = ImageFont.truetype(T, size); y = 170
    for l in v["l"]:
        x = 60
        for t, red in parts(l): d.text((x, y), t, font=f, fill=R if red else E); x += d.textlength(t, font=f)
        y += int(size * 1.08)
    stamp(im, v["tampon"], 800, 615, -6, 100)
    for i, wbar in enumerate((300, 220)): d.rectangle((60, 600 + i * 40, 60 + wbar, 624 + i * 40), fill=E)    # bandes de caviardage
    im.save(out, quality=92)
def ecran_fin(texte, out):
    im, d = fond(1920, 1080, 60); kf = ImageFont.truetype(K, 34)
    d.text((110, 70), "DOSSIER SUIVANT", font=kf, fill=E); w = d.textlength("CONFIDENTIEL", font=kf); d.text((1920 - 110 - w, 70), "CONFIDENTIEL", font=kf, fill=R)
    d.text((110, 150), texte, font=ImageFont.truetype(T, 60), fill=E)
    for box, lab in (((110, 300, 1010, 860), "VIDÉO À PROPOSER (Studio)"), ((1110, 300, 1810, 860), "ABONNEMENT (Studio)")):
        d.rectangle(box, outline=R, width=4); d.text((box[0] + 24, box[1] + 20), lab, font=ImageFont.truetype(K, 28), fill=R)
    d.text((110, 940), "La checklist gratuite est dans ma bio", font=ImageFont.truetype(T, 44), fill=E)
    d.text((110, 1005), "mode-parano.com/guides/faux-conseiller-bancaire", font=ImageFont.truetype(K, 28), fill=G)
    im.save(out)
if __name__ == "__main__":
    o = pathlib.Path(sys.argv[1]); o.mkdir(parents=True, exist_ok=True)
    sp = json.loads(pathlib.Path(sys.argv[2]).read_text(encoding="utf-8")) if len(sys.argv) > 2 else DEF
    miniature(sp["a"], sp["no"], o / "miniature-a.jpg"); miniature(sp["b"], sp["no"], o / "miniature-b.jpg"); ecran_fin(sp["fin"], o / "ecran-de-fin.png"); print("OK", o)
