# Identité « Dossier confidentiel » (mode.parano, depuis le 11/12/2026)

Choix de Julien le 11/12/2026 (piste B). S'applique à TOUS les nouveaux visuels : carrousels, Reels, Shorts, miniatures, stories, site. Rattrapage du 16/12/2026 : les visuels programmés à venir (Instagram, Shorts, Reels, miniatures) ont été refaits dans cette identité ; seuls les posts déjà publiés gardent l'ancienne (fond vert foncé).

- **Couleurs** : papier `#F1E9D8` (fond), encre `#16140F` (texte), rouge `#E5392B` (accent, mot mis en avant, tampon). Rien d'autre.
- **Polices** : titres Space Grotesk Bold (gros, serrés, avec du caractère), étiquettes et petits textes « machine à écrire » Courier Prime Bold en MAJUSCULES, texte courant Inter Regular.
- **Éléments** : en haut « DOSSIER N° xxx » à gauche et « CONFIDENTIEL » en rouge à droite ; kicker rouge en Courier ; un mot du titre en rouge ; tampon rouge penché (« DÉJOUÉ », « CLASSIFIÉ ») ; bandes noires de « caviardage » pour une accroche ; « PIÈCE n / N » et « SWIPE → » en bas. Pas d'emoji dans les images.
- **Références** : `da/reference/` (couverture et pièce du teaser du 13/12, logo profil, tampon). Assets complets (logos, favicon, bannières) : Drive `Projets/mode-parano/divers/20261211-nouvelle-da/`.

## Outils (à utiliser tels quels, ne pas recréer)
- **Carrousels Instagram (1080×1350)** : `python3 da/gen_carrousel_dossier.py <spec.json> <dossier-de-sortie>` (format du spec en tête du script ; couverture, pièces numérotées, slide « Les limites », slide d'appel final, mention « Partenariat »). Les anciens générateurs `instagram-2026-1x/gen_*.js` sont à l'ancienne identité : ne plus les utiliser pour de nouveaux posts (depuis le 16/12/2026 ils s'arrêtent avec un message sauf `ANCIENNE_IDENTITE_OK=1`, réservé à refaire un visuel déjà publié). RÈGLE : tout nouveau contenu (routines du mois comprises) = identité Dossier confidentiel, sans exception.
- **Shorts** : `shorts-youtube/outils/make_short.py` (thème « dossier » par défaut ; clé `dossier_no` facultative ; `"theme": "ancien"` seulement pour refaire un Short déjà publié) et `make_miniature.py` (option `--ancien`).
- Les polices sont téléchargées au besoin (`npm pack @expo-google-fonts/...`, via `shorts-youtube/outils/dossier_theme.py`).
- Reels : vidéo verticale 1080×1920 construite comme un Short (make_short.py).

## Outils du lancement « Dossier confidentiel » (16/12/2026)
- **Reel tampon** : `python3 shorts-youtube/outils/make_reel_tampon.py <sortie> [spec.json]` (ancienne identité tamponnée CONFIDENTIEL, puis pièce du dossier tamponnée DÉJOUÉ, appel « Commente DOSSIER », « La checklist gratuite est dans ma bio »).
- **Série « Pièce à conviction »** : `python3 da/gen_piece_a_conviction.py <spec.json> <sortie>` (4 slides 1080x1350 : pièce, indices, réflexe + tampon, appel). Format du spec en tête du script. Fac-similés 100 % fictifs, génériques, sans vraie marque.
- **Vidéo longue** : `python3 shorts-youtube/outils/make_long.py youtube/gros-dossier-001 [--voix voix.mp3 --timings timings.json] [--brouillon]` + `make_miniature_long.py` (miniatures 1280x720 et fond d'écran de fin).
