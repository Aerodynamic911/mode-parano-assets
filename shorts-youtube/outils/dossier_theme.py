"""Thème « Dossier confidentiel » (nouvelle identité mode.parano, 11/12/2026) pour les Shorts et miniatures.
Papier #F1E9D8, encre #16140F, rouge #E5392B ; titres Space Grotesk Bold, étiquettes Courier Prime Bold, texte Inter.
Les polices (TTF) sont cherchées sur le système, sinon téléchargées une fois avec npm (@expo-google-fonts/*) dans ~/.cache/mp-fonts.
"""
import glob, os, pathlib, subprocess, tarfile

PAPIER = (241, 233, 216); ENCRE = (22, 20, 15); ROUGE = (229, 57, 43); GRIS = (110, 104, 92)
_CACHE = pathlib.Path.home() / ".cache" / "mp-fonts"
_PKGS = {"space-grotesk": "SpaceGrotesk_700Bold.ttf", "courier-prime": "CourierPrime_700Bold.ttf", "inter": "Inter_400Regular.ttf"}

def _telecharge(pkg):
    _CACHE.mkdir(parents=True, exist_ok=True)
    cible = _CACHE / _PKGS[pkg]
    if cible.exists(): return str(cible)
    subprocess.run(["npm", "pack", f"@expo-google-fonts/{pkg}", "--pack-destination", str(_CACHE)], check=True, capture_output=True)
    for t in glob.glob(str(_CACHE / f"expo-google-fonts-{pkg}-*.tgz")):
        with tarfile.open(t) as tf:
            for m in tf.getmembers():
                if m.name.endswith(_PKGS[pkg]):
                    cible.write_bytes(tf.extractfile(m).read()); return str(cible)
    raise SystemExit(f"Police introuvable : {pkg}")

def police(nom):
    """nom : 'titre' (Space Grotesk Bold), 'etiquette' (Courier Prime Bold), 'texte' (Inter Regular)."""
    pkg = {"titre": "space-grotesk", "etiquette": "courier-prime", "texte": "inter"}[nom]
    for g in glob.glob(f"/usr/share/fonts/**/{_PKGS[pkg]}", recursive=True): return g
    return _telecharge(pkg)
