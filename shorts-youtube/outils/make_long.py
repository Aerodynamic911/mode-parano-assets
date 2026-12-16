#!/usr/bin/env python3
"""Vidéo YouTube LONGUE (1920x1080, 30 i/s) dans l'identité « Dossier confidentiel », pour le « gros dossier » du 20/12/2026.
100 % visuels animés + voix off (pas de face cam). Les scènes sont des cartes qui se révèlent au rythme de la voix.

Usage : python3 make_long.py <dossier-du-gros-dossier> [--voix voix.mp3] [--timings timings.json] [--brouillon] [--extrait N]
  <dossier> contient spec.json (chapitres, scènes) et script-voix-off.txt (sections « [ACCROCHE] », « [CHAPITRE n : …] », « [OUTRO] »).
  Sans --timings, la durée de chaque chapitre = nombre de mots du script / mots_par_seconde (estimation 140 mots/min).
  Après l'enregistrement de la voix : fournir timings.json {"accroche": 41.2, "c1": 70.5, ...} (secondes par chapitre, dans l'ordre du spec) et --voix.
  --brouillon : 960x540, 10 i/s, sans musique, pour vérifier le rendu vite. --extrait N : ne rend que les N premières secondes.
Sorties : <dossier>/video.mp4 (ou brouillon.mp4). Sans --voix, piste silencieuse.
Scènes : appel, frise, cartes, bulles, barrees, mot, liste, outro (voir spec.json). Aucune vraie marque, aucun faux numéro de téléphone à l'écran.
"""
import json, pathlib, re, subprocess, sys
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import dossier_theme as DT

W, H = 1920, 1080
PAPIER, ENCRE, ROUGE, GRIS, FEUILLE = DT.PAPIER, DT.ENCRE, DT.ROUGE, DT.GRIS, (255, 251, 240)
TITRE, ETIQ, TEXTE = DT.police("titre"), DT.police("etiquette"), DT.police("texte")
def F(p, s): return ImageFont.truetype(p, s)
def segs(line): return [(p.strip("*"), p.startswith("*")) for p in re.findall(r"\*[^*]+\*|[^*]+", line)]
def clamp(x): return max(0.0, min(1.0, x))
def wrap(d, text, font, maxw):
    out, cur = [], ""
    for m in text.split():
        t = (cur + " " + m).strip()
        if d.textlength(t, font=font) <= maxw: cur = t
        else: out.append(cur); cur = m
    if cur: out.append(cur)
    return out
def ligne_seg(d, ss, font, x, y, base=ENCRE, centre=False):
    w = sum(d.textlength(t, font=font) for t, _ in ss)
    if centre: x = (W - w) / 2
    for t, red in ss: d.text((x, y), t, font=font, fill=ROUGE if red else base); x += d.textlength(t, font=font)

def base(label, no):
    im = Image.new("RGB", (W, H), PAPIER); d = ImageDraw.Draw(im)
    for x in range(40, W, 80):
        for y in range(40, H, 80): d.point((x, y), fill=(232, 223, 204))
    k = F(ETIQ, 30); d.text((110, 70), f"DOSSIER N° {no}", font=k, fill=ENCRE)
    d.text((110, 112), label, font=F(ETIQ, 24), fill=GRIS)
    w = d.textlength("CONFIDENTIEL", font=k); d.text((W - 110 - w, 70), "CONFIDENTIEL", font=k, fill=ROUGE)
    d.text((110, H - 70), "@mode.parano", font=F(TEXTE, 28), fill=GRIS)
    return im, d

def fond_alpha(im, calque, a):
    if a <= 0: return
    if a < 1: calque.putalpha(calque.split()[3].point(lambda v: int(v * a)))
    im.paste(calque, (0, 0), calque)

def calque():
    c = Image.new("RGBA", (W, H), (0, 0, 0, 0)); return c, ImageDraw.Draw(c)

def titre(d, ligs, y=190, taille=92):
    ft = F(TITRE, taille)
    for l in ligs: ligne_seg(d, segs(l), ft, 110, y); y += int(taille * 1.12)
    return y

# ---- scènes : chacune reçoit im, d, chap, alphas (liste, un par item + un pour « fin »)
def s_appel(im, d, ch, al):
    d.text((110, 190), "PIÈCE À CONVICTION", font=F(ETIQ, 34), fill=ROUGE)
    x0, y0, x1, y1 = 560, 250, 1360, 900
    d.rounded_rectangle((x0, y0, x1, y1), radius=40, fill=FEUILLE, outline=ENCRE, width=6)
    d.ellipse((960 - 55, y0 + 40, 960 + 55, y0 + 150), outline=ENCRE, width=7); d.text((960 - 15, y0 + 62), "?", font=F(TITRE, 64), fill=ROUGE)
    ligne_seg(d, segs(ch["nom"]), F(TITRE, 66), 0, y0 + 180, centre=True)
    ligne_seg(d, [(ch["sous"], False)], F(ETIQ, 30), 0, y0 + 262, base=GRIS, centre=True)
    d.line((x0 + 60, y0 + 330, x1 - 60, y0 + 330), fill=ENCRE, width=3)
    y = y0 + 350
    for i, t in enumerate(ch["items"]):
        c, cd = calque(); ligne_seg(cd, segs(t), F(TEXTE, 38), 0, y, centre=True); fond_alpha(im, c, al[i]); y += 62
    if ch.get("fin"):
        c, cd = calque(); cd.rectangle((x0 + 60, y1 - 110, x1 - 60, y1 - 40), outline=ROUGE, width=6)
        ligne_seg(cd, [(ch["fin"].upper(), True)], F(ETIQ, 36), 0, y1 - 95, centre=True); fond_alpha(im, c, al[len(ch["items"])])

def s_frise(im, d, ch, al):
    titre(d, ch["titre"]); n = len(ch["items"]); gap = 40; bw = (W - 220 - gap * (n - 1)) // n; y0 = 420
    for i, (t, s) in enumerate(ch["items"]):
        c, cd = calque(); x = 110 + i * (bw + gap)
        cd.rounded_rectangle((x, y0, x + bw, y0 + 380), radius=24, fill=FEUILLE + (255,), outline=ENCRE + (255,), width=5)
        cd.ellipse((x + 30, y0 + 30, x + 100, y0 + 100), fill=ROUGE + (255,)); k = F(ETIQ, 40); cd.text((x + 65 - cd.textlength(str(i + 1), font=k) / 2, y0 + 42), str(i + 1), font=k, fill=PAPIER + (255,))
        cd.text((x + 30, y0 + 130), t, font=F(TITRE, 40), fill=ENCRE + (255,))
        yy = y0 + 200
        for l in wrap(cd, s, F(TEXTE, 30), bw - 60): cd.text((x + 30, yy), l, font=F(TEXTE, 30), fill=ENCRE + (255,)); yy += 42
        if i < n - 1: cd.polygon([(x + bw + 6, y0 + 190), (x + bw + gap - 6, y0 + 190 - 0), (x + bw + gap - 6, y0 + 190)], fill=ROUGE + (255,)); cd.line((x + bw + 4, y0 + 190, x + bw + gap - 4, y0 + 190), fill=ROUGE + (255,), width=6)
        fond_alpha(im, c, al[i])

def s_cartes(im, d, ch, al):
    titre(d, ch["titre"]); n = len(ch["items"]); gap = 44; bw = (W - 220 - gap * (n - 1)) // n; y0 = 430
    for i, (t, s) in enumerate(ch["items"]):
        c, cd = calque(); x = 110 + i * (bw + gap)
        cd.rounded_rectangle((x, y0, x + bw, y0 + 440), radius=24, fill=FEUILLE + (255,), outline=ENCRE + (255,), width=5)
        cd.text((x + 36, y0 + 36), f"{i + 1:02d}", font=F(ETIQ, 36), fill=ROUGE + (255,))
        yy = y0 + 100
        for l in wrap(cd, t, F(TITRE, 38), bw - 72): cd.text((x + 36, yy), l, font=F(TITRE, 38), fill=ENCRE + (255,)); yy += 50
        yy += 14
        for l in wrap(cd, s, F(TEXTE, 31), bw - 72): cd.text((x + 36, yy), l, font=F(TEXTE, 31), fill=ENCRE + (255,)); yy += 44
        fond_alpha(im, c, al[i])

def s_bulles(im, d, ch, al):
    titre(d, ch["titre"], 170, 76); y = 330
    if ch.get("note"): d.text((110, 262), ch["note"].upper(), font=F(ETIQ, 26), fill=GRIS)
    for i, (qui, t) in enumerate(ch["items"]):
        c, cd = calque(); lui = qui == "lui"; ft = F(TEXTE, 32); ls = wrap(cd, t, ft, 900); h = 34 + len(ls) * 44
        x0 = 110 if lui else W - 110 - 1000; x1 = x0 + 1000
        cd.rounded_rectangle((x0, y, x1, y + h), radius=28, fill=(FEUILLE if lui else ENCRE) + (255,), outline=ENCRE + (255,), width=5)
        yy = y + 17
        for l in ls: cd.text((x0 + 36, yy), l, font=ft, fill=(ENCRE if lui else PAPIER) + (255,)); yy += 44
        cd.text((x0, y - 28), "LUI" if lui else "TOI", font=F(ETIQ, 22), fill=ROUGE + (255,))
        fond_alpha(im, c, al[i]); y += h + 34
    if ch.get("fin"):
        c, cd = calque(); ligne_seg(cd, [(ch["fin"], True)], F(ETIQ, 38), 0, H - 125, centre=True); fond_alpha(im, c, al[len(ch["items"])])

def s_barrees(im, d, ch, al):
    titre(d, ch["titre"]); y = 400
    for i, t in enumerate(ch["items"]):
        c, cd = calque(); ft = F(TEXTE, 44); w = cd.textlength(t, font=ft)
        cd.text((110, y), t, font=ft, fill=ENCRE + (255,)); cd.line((100, y + 28, 120 + w, y + 28), fill=ROUGE + (255,), width=7)
        cd.text((160 + w, y + 6), "FAUX", font=F(ETIQ, 34), fill=ROUGE + (255,)); fond_alpha(im, c, al[i]); y += 100

def s_mot(im, d, ch, al):
    c, cd = calque(); k = F(TITRE, 220); w = cd.textlength(ch["mot"], font=k)
    cd.text(((W - w) / 2, 250), ch["mot"], font=k, fill=ROUGE + (255,)); cd.rectangle((110, 520, 110 + 200, 528), fill=ROUGE + (255,))
    fond_alpha(im, c, min(1.0, al[0] * 3 if al else 1.0))
    y = 580
    for i, t in enumerate(ch["items"]):
        c, cd = calque(); ligne_seg(cd, segs(t), F(TEXTE, 44), 0, y, centre=True); fond_alpha(im, c, al[i]); y += 78

def s_liste(im, d, ch, al):
    titre(d, ch["titre"], 170, 84); n = len(ch["items"]); pas = 95 if n > 4 else 120; y = 360
    for i, t in enumerate(ch["items"]):
        c, cd = calque(); cd.text((110, y), f"{i + 1:02d}", font=F(ETIQ, 44), fill=ROUGE + (255,))
        ft = F(TEXTE, 40); ls = wrap(cd, t, ft, 1500)
        for j, l in enumerate(ls): cd.text((240, y + j * 52), l, font=ft, fill=ENCRE + (255,))
        fond_alpha(im, c, al[i]); y += pas + (len(ls) - 1) * 50

def s_outro(im, d, ch, al):
    y = titre(d, ch["titre"], 230, 84) + 30
    for i, t in enumerate(ch["items"]):
        c, cd = calque(); cd.text((110, y), f"{i + 1:02d}", font=F(ETIQ, 40), fill=ROUGE + (255,)); cd.text((230, y), t, font=F(TEXTE, 40), fill=ENCRE + (255,)); fond_alpha(im, c, al[i]); y += 80
    c, cd = calque(); cd.rounded_rectangle((110, 820, 1810, 960), radius=20, outline=ROUGE + (255,), width=6, fill=FEUILLE + (255,))
    ligne_seg(cd, [(ch["cta"], False)], F(TITRE, 54), 0, 840, centre=True); ligne_seg(cd, [(ch["guide"], False)], F(ETIQ, 30), 0, 915, centre=True)
    fond_alpha(im, c, al[len(ch["items"])])

SCENES = dict(appel=s_appel, frise=s_frise, cartes=s_cartes, bulles=s_bulles, barrees=s_barrees, mot=s_mot, liste=s_liste, outro=s_outro)

def nb_elements(ch):
    n = len(ch["items"])
    if ch["scene"] in ("appel", "bulles") and ch.get("fin"): n += 1
    if ch["scene"] == "outro": n += 1
    return n

def alphas(ch, lt, dur, cues=None):
    """Alpha (0, 1/3, 2/3, 1) de chaque élément : le k-ième apparaît à la fraction (k+0.6)/(n+1) du chapitre (la voix annonce, puis la carte vient)."""
    n = nb_elements(ch); out = []
    for k in range(n):
        t0 = cues[k] if cues and k < len(cues) else dur * (k + 0.6) / (n + 1); a = clamp((lt - t0) / 0.3)
        out.append(round(a * 3) / 3)
    return out

def durees(spec, dossier, timings):
    script = (dossier / "script-voix-off.txt").read_text(encoding="utf-8")
    sections = re.split(r"\n(?=\[)", script); mots = [len(re.findall(r"\w+", s.split("\n", 1)[1])) for s in sections if "\n" in s]
    ids = [c["id"] for c in spec["chapitres"]]
    if timings: return [float(timings[i]) for i in ids]  # timings peut aussi porter "cues" {id: [secondes…]} (voir align_voix.py)
    if len(mots) != len(ids): sys.exit(f"{len(mots)} sections dans le script pour {len(ids)} chapitres du spec")
    return [m / spec.get("mots_par_seconde", 2.33) + 0.8 for m in mots]

def main():
    a = sys.argv[1:]; dossier = pathlib.Path(a[0]); opt = lambda n: a[a.index(n) + 1] if n in a else None
    spec = json.loads((dossier / "spec.json").read_text(encoding="utf-8"))
    timings = json.loads(pathlib.Path(opt("--timings")).read_text()) if opt("--timings") else None
    du = durees(spec, dossier, timings); brouillon = "--brouillon" in a; fps = 10 if brouillon else 30
    total = sum(du); limite = float(opt("--extrait")) if opt("--extrait") else total
    sortie = dossier / ("brouillon.mp4" if brouillon else "video.mp4"); voix = opt("--voix")
    ins = ["-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(fps), "-i", "-"]
    ins += ["-i", voix] if voix else ["-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=44100"]
    vf = "scale=960:540,setsar=1,format=yuv420p" if brouillon else "setsar=1,format=yuv420p"
    cmd = ["ffmpeg", "-y", "-loglevel", "error"] + ins + ["-map", "0:v", "-map", "1:a", "-t", f"{min(total, limite):.2f}", "-vf", vf,
           "-c:v", "libx264", "-preset", "veryfast", "-crf", "26" if not brouillon else "32", "-r", str(fps), "-c:a", "aac", "-b:a", "160k", "-ar", "44100", "-movflags", "+faststart", str(sortie)]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE); cache = {}; t0 = 0.0; chapitres = spec["chapitres"]
    n_frames = int(round(min(total, limite) * fps)); idx = 0; starts = []
    for d_ in du: starts.append(t0); t0 += d_
    for n in range(n_frames):
        t = n / fps
        while idx + 1 < len(chapitres) and t >= starts[idx + 1]: idx += 1
        ch = chapitres[idx]; lt = t - starts[idx]; al = alphas(ch, lt, du[idx], (timings or {}).get("cues", {}).get(ch["id"]))
        cle = (idx, tuple(al))
        if cle not in cache:
            im, d = base(ch["label"], spec["dossier_no"]); SCENES[ch["scene"]](im, d, ch, al)
            if len(cache) > 400: cache.clear()
            cache[cle] = im.tobytes()
        p.stdin.write(cache[cle])
    p.stdin.close(); p.wait()
    if p.returncode: sys.exit("ffmpeg a échoué")
    print(f"OK {sortie} ({min(total, limite) / 60:.1f} min sur {total / 60:.1f} min, {'brouillon' if brouillon else 'final'}, voix : {voix or 'aucune'})")
    (dossier / "chapitres.txt").write_text("\n".join(f"{int(s // 60)}:{int(s % 60):02d} {c['label'].split('· ')[-1].capitalize() if '·' in c['label'] else c['label'].capitalize()}" for s, c in zip(starts, chapitres)), encoding="utf-8")

if __name__ == "__main__": main()
