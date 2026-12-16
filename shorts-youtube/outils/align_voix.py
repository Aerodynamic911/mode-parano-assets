#!/usr/bin/env python3
"""Cale les éléments visuels du gros dossier sur la voix, sans transcription.
Usage : python3 align_voix.py <dossier-gros-dossier> <dossier-des-mp3 (01.mp3…)> <sortie-timings.json>
  Lit spec.json (champ « cues » par chapitre : début de la phrase qui déclenche chaque élément) et voix-sections.json
  (texte lu pour chaque chapitre, même ordre que le spec). Estime l'instant de chaque cue : position du texte dans la section
  convertie en temps de voix (silences retirés), puis recalée sur la reprise de parole la plus proche si le cue commence une phrase.
  Écrit timings.json : {id: durée, ..., "cues": {id: [secondes depuis le début du chapitre, ...]}}. make_long.py --timings l'utilise."""
import json, pathlib, re, subprocess, sys
def duree(f): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]))
def paroles(f, seuil="-32dB", mini=0.15):
    out = subprocess.run(["ffmpeg", "-nostats", "-i", f, "-af", f"silencedetect=noise={seuil}:d={mini}", "-f", "null", "-"], capture_output=True, text=True).stderr
    d = duree(f); sil = []; cur = None
    for l in out.splitlines():
        m = re.search(r"silence_start: ([\d.]+)", l)
        if m: cur = float(m.group(1))
        m = re.search(r"silence_end: ([\d.]+)", l)
        if m and cur is not None: sil.append((cur, float(m.group(1)))); cur = None
    if cur is not None: sil.append((cur, d))
    seg = []; t = 0.0
    for a, b in sil:
        if a - t > 0.05: seg.append((t, a))
        t = b
    if d - t > 0.05: seg.append((t, d))
    return seg, d
def main():
    dossier, mp3s, sortie = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]), sys.argv[3]
    spec = json.loads((dossier / "spec.json").read_text(encoding="utf-8")); sections = json.loads((dossier / "voix-sections.json").read_text(encoding="utf-8"))
    res = {"cues": {}}
    for i, ch in enumerate(spec["chapitres"]):
        f = str(mp3s / f"{i + 1:02d}.mp3"); seg, d = paroles(f); txt = sections[i]; res[ch["id"]] = round(d, 3)
        voix = sum(b - a for a, b in seg); cumul = []; c = 0.0
        for a, b in seg: cumul.append(c); c += b - a
        def reel(tv):
            for (a, b), c0 in zip(seg, cumul):
                if tv <= c0 + (b - a) + 1e-9: return a + max(0.0, tv - c0)
            return seg[-1][1]
        pos = 0; ts = []
        for cue in ch["cues"]:
            k = txt.find(cue, pos)
            if k < 0: sys.exit(f"{ch['id']} : cue introuvable « {cue} »")
            pos = k + 1; t = reel(voix * k / len(txt))
            debut_phrase = k == 0 or txt[max(0, k - 2):k].strip() in (".", "?", "!", ":", "»", "") or txt[k - 1] in " «"
            if debut_phrase:
                proches = [a for a, _ in seg if abs(a - t) <= 1.3]
                if proches:
                    libres = [a for a in proches if not ts or a > ts[-1] + 0.4]
                    if libres: t = min(libres, key=lambda a: abs(a - t))
            if ts and t <= ts[-1] + 0.3: t = ts[-1] + 0.4
            ts.append(round(max(0.0, t - 0.05), 2))
        for a, b in zip(ts, ts[1:]):
            if b <= a: sys.exit(f"{ch['id']} : cues dans le désordre {ts}")
        res["cues"][ch["id"]] = ts
        print(ch["id"], round(d, 1), ts)
    pathlib.Path(sortie).write_text(json.dumps(res, indent=1))
if __name__ == "__main__": main()
