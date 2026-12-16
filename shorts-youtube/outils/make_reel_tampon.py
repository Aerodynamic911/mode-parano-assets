#!/usr/bin/env python3
"""Reel « tampon » (1080x1920, 30 i/s) : l'ancienne identité (vert foncé) reçoit un tampon CONFIDENTIEL, puis le dossier
« Dossier confidentiel » montre une vraie arnaque et un tampon DÉJOUÉ. Fait pour le lancement de la nouvelle DA (16/12/2026).

Usage : python3 make_reel_tampon.py <dossier-de-sortie> [spec.json]      -> reel.mp4 + cover.jpg dans le dossier
Sans spec.json, utilise le spec « dossier n° 001 » défini plus bas (DEFAUT). Musique : un passage de Solauw Sound (comme make_short.py).

Scènes (durées en secondes, modifiables dans le spec) :
  A  ancien   : texte à l'ancienne identité (fond #070D0A, vert #00C46A, Poppins) + tampon rouge CONFIDENTIEL qui s'abat
  B  dossier  : papier #F1E9D8, faux appel générique (« Ma Banque », aucune vraie marque), phrase d'arnaque, code caviardé
  C  dejoue   : tampon DÉJOUÉ sur la pièce, puis le réflexe
  D  appel    : « Commente DOSSIER » + « La checklist gratuite est dans ma bio »
Zones de sécurité Reels : texte entre y=330 et y=1380, marges de 90 px.
"""
import json, math, pathlib, subprocess, sys
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import dossier_theme as DT
import make_short as MS

W, H, FPS = 1080, 1920, 30
PAPIER, ENCRE, ROUGE, GRIS = DT.PAPIER, DT.ENCRE, DT.ROUGE, DT.GRIS
VERT_ANCIEN, FOND_ANCIEN, TEXTE_ANCIEN = (0, 196, 106), (7, 13, 10), (245, 247, 246)
TITRE, ETIQ, TEXTE = DT.police("titre"), DT.police("etiquette"), DT.police("texte")
LABELS = {"fr": {"conf": "CONFIDENTIEL", "dossier": "DOSSIER N° ", "handle": "@mode.parano", "deja": "DÉJOUÉ", "caviarde": "CODE CAVIARDÉ", "exh": "PIÈCE À CONVICTION"},
          "en": {"conf": "CONFIDENTIAL", "dossier": "CASE FILE No. ", "handle": "@modeparano.en", "deja": "BUSTED", "caviarde": "CODE REDACTED", "exh": "EXHIBIT A"}}
L = LABELS["fr"]   # spec["lang"] = "en" pour le compte anglais
POPPINS = str(pathlib.Path.home() / ".cache/mp-fonts/Poppins_700Bold.ttf")

DEFAUT = {
    "slug": "dossier-001-tampon", "dossier_no": "001", "musique": "Eclipse",
    "ancien": ["Ta banque t'appelle ?", "Tu *valides* le code."],
    "ancien_sous": "mode.parano, version 1",
    "appel_nom": "Ma Banque", "appel_sous": "Service anti-fraude",
    "phrase": ["« Donnez-moi le code que", "vous venez de recevoir par SMS. »"],
    "code": "4 8 1 7 2 6",
    "reflexe": ["Un vrai conseiller", "ne demande *jamais* ton code."],
    "reflexe_sous": ["Raccroche. Rappelle toi-même", "avec le numéro au dos de ta carte."],
    "cta": ["Commente *DOSSIER*", "pour recevoir le", "dossier n° 001"],
    "cta_sous": "La checklist gratuite est dans ma bio",
    "durees": {"A": 3.6, "B": 5.0, "C": 4.6, "D": 4.8},
}

def f(path, size): return ImageFont.truetype(path, size)
def segs(line):
    import re
    return [(p.strip("*"), p.startswith("*")) for p in re.findall(r"\*[^*]+\*|[^*]+", line)]
def ease_out(x): x = max(0.0, min(1.0, x)); return 1 - (1 - x) ** 3
def clamp(x): return max(0.0, min(1.0, x))

def centre(d, ss, font, y, base, accent, cx=W / 2):
    w = sum(d.textlength(t, font=font) for t, _ in ss); x = cx - w / 2
    for t, red in ss:
        d.text((x, y), t, font=font, fill=accent if red else base); x += d.textlength(t, font=font)

def lignes(d, ls, font, y, base, accent, pas):
    for l in ls: centre(d, segs(l), font, y, base, accent); y += pas
    return y

def tampon(im, texte, cx, cy, angle, echelle=1.0, alpha=1.0, couleur=ROUGE, taille=118):
    k = f(TITRE, taille); tmp = Image.new("RGBA", (1000, 340), (0, 0, 0, 0)); td = ImageDraw.Draw(tmp)
    w = td.textlength(texte, font=k); bw = int(w + 110); x0 = (1000 - bw) // 2
    h = 230 if taille >= 118 else int(230 * taille / 118)       # boîte proportionnelle pour les petits tampons
    td.rectangle((x0, 50, x0 + bw, 50 + h), outline=couleur + (255,), width=14)
    td.rectangle((x0 + 14, 64, x0 + bw - 14, 36 + h), outline=couleur + (255,), width=3)
    td.text((x0 + 55, 78 if taille >= 118 else 50 + int((h - taille) / 2) - 8), texte, font=k, fill=couleur + (255,))
    tmp = tmp.rotate(angle, resample=Image.BICUBIC, expand=True)
    if echelle != 1.0: tmp = tmp.resize((int(tmp.width * echelle), int(tmp.height * echelle)), Image.BICUBIC)
    if alpha < 1.0: a = tmp.split()[3].point(lambda v: int(v * alpha)); tmp.putalpha(a)
    im.paste(tmp, (int(cx - tmp.width / 2), int(cy - tmp.height / 2)), tmp)

def slam(t, t0, duree=0.22):
    """Tampon qui s'abat : échelle 2.6 -> 1 puis petit rebond ; renvoie (échelle, alpha, secousse px)."""
    x = (t - t0) / duree
    if x < 0: return None
    e = 1 + 1.6 * (1 - ease_out(x)) if x < 1 else 1.0
    sec = int(10 * math.exp(-(t - t0 - duree) * 9) * math.sin((t - t0) * 70)) if t - t0 >= duree else 0
    return e, clamp(x * 2.2), sec

def grille(d):
    for x in range(30, W, 60):
        for y in range(30, H, 60): d.point((x, y), fill=(232, 223, 204))

def scene_accroche(sp, t):
    """Début en nouvelle identité (spec "debut": "dossier") : accroche sur papier, tampon CONFIDENTIEL dessous."""
    im = Image.new("RGB", (W, H), PAPIER); d = ImageDraw.Draw(im); grille(d)
    k = f(ETIQ, 34); d.text((90, 175), f"{L['dossier']}{sp['dossier_no']}", font=k, fill=ENCRE)
    wc = d.textlength(L["conf"], font=k); d.text((W - 90 - wc, 175), L["conf"], font=k, fill=ROUGE)
    a = clamp(t / 0.3); rise = int(24 * (1 - a))
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ld = ImageDraw.Draw(lay)
    lignes(ld, sp["ancien"], f(TITRE, 84), 700 + rise, ENCRE + (255,), ROUGE + (255,), 118)
    lay.putalpha(lay.split()[3].point(lambda v: int(v * a))); im.paste(lay, (0, 0), lay)
    s = slam(t, 2.0)
    if s:
        e, al, sec = s; tampon(im, L["conf"], W // 2 + sec, 1180 + sec, -9, e, al)
    return im

def scene_ancien(sp, t):
    if sp.get("debut") == "dossier": return scene_accroche(sp, t)
    im = Image.new("RGB", (W, H), FOND_ANCIEN); d = ImageDraw.Draw(im)
    d.text((90, 175), sp["ancien_sous"].upper(), font=f(POPPINS, 30), fill=(130, 140, 135))
    a = clamp(t / 0.3); rise = int(24 * (1 - a))
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ld = ImageDraw.Draw(lay)
    lignes(ld, sp["ancien"], f(POPPINS, 84), 760 + rise, TEXTE_ANCIEN, VERT_ANCIEN, 118)
    lay.putalpha(lay.split()[3].point(lambda v: int(v * a))); im.paste(lay, (0, 0), lay)
    s = slam(t, 2.0)
    if s:
        e, al, sec = s; tampon(im, L["conf"], W // 2 + sec, 1230 + sec, -9, e, al)
    return im

def code_bande(d, x, y, w, h):
    d.rectangle((x, y, x + w, y + h), fill=ENCRE)

def scene_dossier(sp, t, avec_tampon_t=None):
    im = Image.new("RGB", (W, H), PAPIER); d = ImageDraw.Draw(im); grille(d)
    k = f(ETIQ, 34); d.text((90, 175), f"{L['dossier']}{sp['dossier_no']}", font=k, fill=ENCRE)
    wc = d.textlength(L["conf"], font=k); d.text((W - 90 - wc, 175), L["conf"], font=k, fill=ROUGE)
    d.text((90, 290), L["exh"], font=f(ETIQ, 34), fill=ROUGE)
    # faux écran d'appel entrant (générique)
    a = ease_out(t / 0.45); y0 = int(380 + 30 * (1 - a))
    card = Image.new("RGBA", (W, 760), (0, 0, 0, 0)); cd = ImageDraw.Draw(card)
    cd.rounded_rectangle((90, 0, W - 90, 700), radius=36, fill=(255, 251, 240, 255), outline=ENCRE + (255,), width=5)
    cd.ellipse((W / 2 - 50, 40, W / 2 + 50, 140), outline=ENCRE + (255,), width=6)
    cd.text((W / 2 - 14, 62), "?", font=f(TITRE, 60), fill=ROUGE + (255,))
    centre(cd, [(sp["appel_nom"], False)], f(TITRE, 62), 170, ENCRE + (255,), ROUGE + (255,))
    centre(cd, [(sp["appel_sous"].upper(), False)], f(ETIQ, 32), 255, GRIS + (255,), ROUGE + (255,))
    cd.line((150, 330, W - 150, 330), fill=ENCRE + (255,), width=3)
    lignes(cd, sp["phrase"], f(TEXTE, 40), 365, ENCRE + (255,), ROUGE + (255,), 58)
    # code SMS caviardé : les chiffres apparaissent puis une bande noire les recouvre
    cd.rounded_rectangle((200, 520, W - 200, 640), radius=20, fill=(241, 233, 216, 255), outline=ENCRE + (255,), width=3)
    centre(cd, [(sp["code"], False)], f(ETIQ, 70), 540, ENCRE + (255,), ROUGE + (255,))
    if t > 2.0:
        p = ease_out((t - 2.0) / 0.35); cd.rectangle((210, 530, 210 + int((W - 420) * p), 630), fill=ENCRE + (255,))
    card.putalpha(card.split()[3].point(lambda v: int(v * clamp(a * 1.4)))); im.paste(card, (0, y0), card)
    k2 = f(ETIQ, 34)
    if t > 2.0:
        centre(d, [(L["caviarde"], False)], k2, y0 + 715, ROUGE, ROUGE)
    return im

def scene_dejoue(sp, t):
    im = scene_dossier(sp, 99.0)
    d = ImageDraw.Draw(im)
    s = slam(t, 0.1)
    if s:
        e, al, sec = s; tampon(im, L["deja"], W // 2 + sec, 1002 + sec, -5, e, al, taille=76)
    if t > 1.7:
        a = ease_out((t - 1.7) / 0.35)
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ld = ImageDraw.Draw(lay)
        ld.rectangle((0, 1132, W, 1385), fill=PAPIER + (255,))
        lignes(ld, sp["reflexe"], f(TITRE, 56), 1140 + int(20 * (1 - a)), ENCRE + (255,), ROUGE + (255,), 68)
        lignes(ld, sp["reflexe_sous"], f(TEXTE, 32), 1284, ENCRE + (255,), ROUGE + (255,), 42)
        lay.putalpha(lay.split()[3].point(lambda v: int(v * a))); im.paste(lay, (0, 0), lay)
    return im

def scene_appel(sp, t):
    im = Image.new("RGB", (W, H), PAPIER); d = ImageDraw.Draw(im); grille(d)
    k = f(ETIQ, 34); d.text((90, 175), f"{L['dossier']}{sp['dossier_no']}", font=k, fill=ENCRE)
    wc = d.textlength(L["conf"], font=k); d.text((W - 90 - wc, 175), L["conf"], font=k, fill=ROUGE)
    a = ease_out(t / 0.35)
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ld = ImageDraw.Draw(lay)
    y = lignes(ld, sp["cta"], f(TITRE, 96), 640 + int(24 * (1 - a)), ENCRE + (255,), ROUGE + (255,), 120)
    ld.line((90, y + 40, 90 + 220, y + 40), fill=ROUGE + (255,), width=8)
    centre(ld, [(sp["cta_sous"], False)], f(TEXTE, 42), y + 90, ENCRE + (255,), ROUGE + (255,))
    lay.putalpha(lay.split()[3].point(lambda v: int(v * a))); im.paste(lay, (0, 0), lay)
    return im

def pied(im, morceau, accent_vert):
    d = ImageDraw.Draw(im)
    couleur = (130, 140, 135) if accent_vert else GRIS
    w = d.textlength(L["handle"], font=f(TEXTE, 36)); d.text(((W - w) / 2, 1450), L["handle"], font=f(TEXTE, 36), fill=couleur)
    if morceau:
        tx = f"Solauw Sound · {morceau}"; fc = f(TEXTE, 30); w = d.textlength(tx, font=fc); ic = 30; x0 = (W - (ic + 12 + w)) / 2
        MS.dessine_note(d, x0, 1399, ic, couleur); d.text((x0 + ic + 12, 1398), tx, font=fc, fill=couleur)

def main(sortie, spec_path=None):
    sp = json.loads(pathlib.Path(spec_path).read_text(encoding="utf-8")) if spec_path else DEFAUT
    global L
    L = LABELS[sp.get("lang", "fr")]
    sortie = pathlib.Path(sortie); sortie.mkdir(parents=True, exist_ok=True)
    du = sp["durees"]; total = sum(du.values())
    morceau = MS.choisir_morceau(sp); info = MS.morceaux()[morceau] if morceau else None
    if info and total > info["duree_s"] - 0.5: sys.exit(f"Reel de {total:.1f} s : passage de {morceau} trop court")
    tA, tB, tC = du["A"], du["A"] + du["B"], du["A"] + du["B"] + du["C"]
    impacts = [2.0, tB + 0.1]
    ins = ["-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-"]
    ins += ["-i", str(MS.MUSIQUE_DIR / info["fichier"])] if info else ["-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=44100"]
    for t in impacts: ins += ["-f", "lavfi", "-t", "0.5", "-i", "sine=f=62:d=0.5"]
    fc = f"[1:a]afade=t=in:st=0:d=0.3,afade=t=out:st={total - 1.3:.2f}:d=1.3[m]"
    mix = "[m]"
    for i, t in enumerate(impacts):
        fc += f";[{2 + i}:a]afade=t=out:st=0.08:d=0.4,volume=2.2,adelay={int(t * 1000)}|{int(t * 1000)}[s{i}]"; mix += f"[s{i}]"
    fc += f";{mix}amix=inputs={1 + len(impacts)}:normalize=0,alimiter=limit=0.95[a]"
    out = sortie / "reel.mp4"; tmp = sortie / "reel.tmp.mp4"
    cmd = ["ffmpeg", "-y", "-loglevel", "error"] + ins + ["-filter_complex", fc, "-map", "0:v", "-map", "[a]", "-t", f"{total:.3f}",
           "-vf", "setsar=1,format=yuv420p", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p",
           "-c:a", "aac", "-b:a", "192k", "-ar", "44100", "-movflags", "+faststart", str(tmp)]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE); cover = False
    for n in range(int(round(total * FPS))):
        t = n / FPS
        vert0 = sp.get("debut") != "dossier"
        if t < tA: im, vert = scene_ancien(sp, t), vert0
        elif t < tB:
            lt = t - tA
            im, vert = (scene_ancien(sp, 99) if False else scene_dossier(sp, lt)), False
            if lt < 0.25:                                    # rideau : l'ancien écran se retire vers le haut
                anc = scene_ancien(sp, 99.0); cut = int(H * (1 - lt / 0.25)); im.paste(anc.crop((0, 0, W, cut)), (0, 0)); vert = vert0 and lt < 0.12
        elif t < tC: im, vert = scene_dejoue(sp, t - tB), False
        else: im, vert = scene_appel(sp, t - tC), False
        pied(im, morceau, vert)
        if not cover and t > tB + 1.5: im.convert("RGB").save(sortie / "cover.jpg", quality=92); cover = True
        p.stdin.write(im.tobytes())
    p.stdin.close(); p.wait()
    if p.returncode: sys.exit("ffmpeg a échoué")
    tmp.rename(out); print(f"OK {out} ({total:.1f} s, musique : {morceau})")

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
