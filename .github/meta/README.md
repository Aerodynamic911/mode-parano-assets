# Publication Meta (Mode Parano) : page Facebook + Instagram @mode.parano

Envoi par l'API Meta (Graph API), appli « Channel Publisher » (commune aux 5 marques), sans Metricool.
TikTok et Pinterest restent sur Metricool. YouTube : voir `.github/publish/`.

- ARRÊT FACEBOOK (Julien, 11/12/2026) : plus aucun nouveau job `_fb.json` ; les FB non programmés sont dans `staging/`. Le job `staging/2026-12-11_fb-cancel-programmes.json` (type `fb_cancel`) supprime les posts déjà programmés chez Facebook, à déplacer dans `jobs/` seulement avec l'accord de Julien.
- `jobs/*.json` : un fichier par post. Format : en tête de `publish.py`. Workflow : `.github/workflows/meta-publish.yml` (branche `main`).
- `results/*.json` : écrit par le workflow (id du post, lien, état, ou l'erreur). Un job qui a un résultat n'est jamais renvoyé : nouveau nom pour réessayer.
- `staging/*.json` : jobs prêts mais NON envoyés ; en déplacer un dans `jobs/` pour l'envoyer.
- Nom des fichiers : `AAAA-MM-JJ_sujet_fb.json` / `_ig.json` (date de publication).
- Facebook : programmé chez Facebook dès qu'un passage voit le job (10 min à 29 jours à l'avance).
- Instagram : pas de programmation dans l'API. Le workflow tourne ~35 min avant les créneaux 12h30 et 18h52 / 18h57 (Paris ; rendez-vous de 19h : Reel 18h52, carrousel 18h57) et publie à l'heure exacte. Nouveau créneau = nouvelle ligne cron.
- `publish_at` est en UTC (20h00 Paris = 19:00Z en hiver, 18:00Z en été : décaler les crons le 28/03/2027).
- Médias : adresse brute du dépôt (`https://raw.githubusercontent.com/Aerodynamic911/mode-parano-assets/main/...`), fichier déjà sur `main`. Images Instagram en JPEG.
- Le script vérifie que le jeton ouvre bien la page reliée à @mode.parano, sinon rien n'est envoyé.
- Secret : `META_PUBLISH_TOKEN_MP`. Jamais sa valeur ici. Deux formes acceptées : jeton UTILISATEUR longue durée (partagé entre plusieurs marques ; l’outil prend le jeton de la Page Mode Parano, id 1163345373534617, dans `/me/accounts`) ou, comme avant, le jeton de Page lui-même. Le job `check` affiche la Page, le compte Instagram, les permissions et l’expiration, jamais le jeton.
- Pushes faits par Claude : ils ne lancent pas le workflow, le lancer avec « Run workflow » (dispatch).
- Médias venus de Metricool : le job liste `source_media` ([adresse Metricool, chemin du dépôt]) ; le workflow copie d'abord les fichiers dans `meta-api/<job>/` (mirror.py), puis publie avec l'adresse brute du dépôt.
- Champs informatifs des jobs repris de Metricool (ignorés par l'envoi) : `metricool_id`, `metricool_uuid`, `paris`, `flow_keyword` (mot-clé du flow DM à relier au post publié, voir le registre mode-parano).
