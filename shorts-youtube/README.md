# Shorts YouTube — chaîne « Mode Parano » (@mode.parano)

Contenus faits pour YouTube Shorts (vertical 1080x1920, 15 à 25 s, avec un passage de musique de Solauw Sound depuis le 27/11/2026 (avant : sans son), accroche dès la première seconde, question finale pour les commentaires).
Chaque dossier `AAAA-MM-JJ-sujet/` (date de publication) contient `short.mp4`, `cover.jpg`, `spec.json` (texte et durées), `publication.json` (titre, description, tags, sources, identifiant Metricool).
Générateur : `python3 outils/make_short.py <dossier>` (mode d'emploi en tête du fichier). Planification : tâche mensuelle du 2 à 15h23 ; lot du 15/11/2026 jusqu'au 02/12/2026.
Programmation Metricool : `youtubeData` = {title, type "short", privacy "public", tags, category, madeForKids false, isAiGeneratedContent false}. Catégorie `EDUCATION` acceptée par Metricool (test du 15/11).

| Date | Sujet | Dossier | Id Metricool | Statut |
|---|---|---|---|---|
| 2026-11-15 12:42 | 5 réglages urgents à changer sur ton téléphone | `2026-11-15-5-reglages-urgents` | 428807109 | programmé |
| 2026-11-15 13:12 | Ton téléphone t'écoute-t-il vraiment ? | `2026-11-15-telephone-ecoute` | 428807951 | programmé |
| 2026-11-15 13:42 | « Maman, j'ai un problème » : l'arnaque au faux proche | `2026-11-15-maman-probleme` | 428807971 | programmé |
| 2026-11-15 14:12 | Objets connectés : 3 réflexes pour les sécuriser | `2026-11-15-objets-connectes` | 428807998 | programmé |
| 2026-11-15 14:42 | Ta box Wi-Fi est-elle une passoire ? | `2026-11-15-box-wifi` | 428808023 | programmé |
| 2026-11-15 15:12 | VPN gratuit : qui paie vraiment ? | `2026-11-15-vpn-gratuit` | 428808032 | programmé |
| 2026-11-16 | Ton mot de passe est-il dans la liste des pires ? | `2026-11-16-mots-de-passe-top` | 429087524 | programmé |
| 2026-11-18 | Un mot de passe ne suffit plus : active la double authentification | `2026-11-18-double-authentification` | 429087648 | programmé |
| 2026-11-20 | Wi-Fi public : 3 règles pour ne pas se faire pirater | `2026-11-20-wifi-public` | 429087696 | programmé |
| 2026-11-22 | Faux SMS : 3 signes pour repérer le piège | `2026-11-22-faux-sms` | 429087738 | programmé |
| 2026-11-24 | Black Friday : 3 réflexes contre les arnaques | `2026-11-24-black-friday` | 429087790 | programmé |
| 2026-11-26 | Pourquoi tu dois faire tes mises à jour | `2026-11-26-mises-a-jour` | 429087835 | programmé |
| 2026-11-28 | Tes vieux comptes sont une porte ouverte | `2026-11-28-comptes-oublies` | 429087868 | programmé |
| 2026-11-30 | Sauvegarde : la règle 3-2-1 expliquée en 20 secondes | `2026-11-30-sauvegarde-3-2-1` | 429087914 | programmé |
| 2026-12-02 | Cette appli a-t-elle besoin de ton micro ? | `2026-12-02-permissions-applis` | 429087963 | programmé |

Lot 0 du 15/11 : 6 Shorts tirés des 6 sujets les plus vus sur Instagram (posts.json du tableau de bord), publiés dès le 15/11 à la demande de Julien pour remplir la chaîne.
Miniatures : chaque Short a une `miniature.jpg` (1080x1920, outil `outils/make_miniature.py`), envoyée à Metricool avec `videoThumbnailUrl` ; Metricool l'a acceptée le 15/11 (reste à voir si YouTube l'applique à la publication). Les 6 Shorts du 15/11 ont eu leur miniature ajoutée à la main par Julien dans Studio.
Notes : chaque Short se termine par un appel à s'abonner (décision de Julien, 15/11). Aucun lien d'affiliation sur YouTube sauf demande. Tout garder dans ce dépôt, ne rien supprimer.

## Musique (depuis le 27/11/2026)
Passages de 28 s de Solauw Sound dans `../musique/` (voir `../musique/README.md`). `make_short.py` les intègre (clé « musique » du spec.json, sinon choix automatique) et dessine « ♪ Solauw Sound · Titre » en bas de l'image ; `ajoute_musique.py` fait la même chose sur une vidéo déjà faite. Description YouTube : ajouter la ligne « Musique : Solauw Sound – Titre ».
Vidéos refaites avec musique le 27/11 (fichier `short-musique.mp4`, le `short.mp4` d'origine est gardé) et reprogrammées dans Metricool : Reel IG 28/11 12h30 (faux proche, Liftoff) ; Shorts YouTube 28/11 comptes-oublies (Eclipse), 30/11 sauvegarde-3-2-1 (Flow), 02/12 permissions-applis (Friction) ; TikTok 28/11 mots-de-passe-top (Overload), 30/11 double-authentification (Apogee), 02/12 telephone-ecoute (Eclipse), 04/12 maman-probleme (Liftoff).

## Lot du 05/12/2026 au 02/01/2027 (tâche du 02/12, 15 Shorts, YouTube 18h15, sans videoThumbnailUrl)
Miniatures `miniature.jpg` à ajouter à la main dans YouTube Studio (rappel push à 18h27). Ligne éditoriale du 01/12 : arnaques du quotidien et réglages faciles ; Proton en dernier réflexe, 1 Short sur 3 (en fait 5 sur 15).

| Date | Sujet | Dossier | Proton | Id Metricool | Statut |
|---|---|---|---|---|---|
| 2026-12-05 | 30 secondes : active les mises à jour automatiques | `2026-12-05-mises-a-jour-auto` | aucun | 451084126 | programmé |
| 2026-12-07 | Faux conseiller bancaire : raccroche, voici pourquoi | `2026-12-07-faux-conseiller-bancaire` | aucun | 451084154 | programmé |
| 2026-12-09 | Même mot de passe partout : un compte piraté, tous piratés | `2026-12-09-meme-mot-de-passe` | Proton Pass | 451084186 | programmé |
| 2026-12-11 | WhatsApp : active ce réglage en 30 secondes | `2026-12-11-whatsapp-deux-etapes` | aucun | 451084223 | programmé |
| 2026-12-13 | Vinted : s'il te demande de quitter l'appli, méfie-toi | `2026-12-13-arnaque-vinted` | aucun | 451084243 | programmé |
| 2026-12-15 | Ton e-mail est dans une fuite ? 3 réflexes | `2026-12-15-email-dans-une-fuite` | Proton Pass | 451084278 | programmé |
| 2026-12-17 | WhatsApp : stop aux groupes d'inconnus, 30 secondes | `2026-12-17-whatsapp-groupes` | aucun | 451084319 | programmé |
| 2026-12-19 | QR code piégé : 3 réflexes avant de scanner | `2026-12-19-qr-code-piege` | aucun | 451085082 | programmé |
| 2026-12-21 | Wi-Fi de l'hôtel ou de la gare : 3 réflexes | `2026-12-21-wifi-hotel-gare` | Proton VPN | 451085130 | programmé |
| 2026-12-23 | iPhone perdu ou volé : active ça ce soir | `2026-12-23-localiser-iphone` | aucun | 451085167 | programmé |
| 2026-12-25 | Faux colis de fin d'année : ne clique pas ! | `2026-12-25-faux-colis-fin-annee` | aucun | 451085199 | programmé |
| 2026-12-27 | Qui peut lire tes e-mails ? 3 réflexes | `2026-12-27-qui-lit-tes-mails` | Proton Mail | 451085228 | programmé |
| 2026-12-29 | Google : coupe la publicité personnalisée en 30 secondes | `2026-12-29-pub-personnalisee-google` | aucun | 451085271 | programmé |
| 2026-12-31 | « C'est mon nouveau numéro » : l'arnaque du faux proche | `2026-12-31-nouveau-numero-meme-arnaque` | aucun | 451085301 | programmé |
| 2027-01-02 | Tes photos de famille dans le cloud : 3 réflexes | `2027-01-02-photos-famille-cloud` | Proton Drive | 451085341 | programmé |
