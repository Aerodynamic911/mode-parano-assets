# Flows DM Instagram (Mode Parano)

Outil maison qui remplace les flows Metricool : quelqu'un commente un mot-clé sous un post de @mode.parano,
il reçoit, 2 à 3 minutes après, un DM avec le texte et le lien écrit en clair (guide, checklist…), plus une réponse publique sous son commentaire.

- **Worker Cloudflare** `mp-flows-dm` (`src/index.js`), déployé par `.github/workflows/flows-dm.yml` à chaque changement du code sur `main`.
- **`flows.json`** : les flows. Lu en direct par le Worker (1 min de cache) : **pas besoin de redéployer** pour ajouter ou changer un flow.
  - `keyword` : mot entier, sans accents ni casse (« box ! » oui, « boxe » non).
  - Relié à SES posts seulement (règle de Julien) : `jobs` = noms des jobs `.github/meta/jobs/*_ig.json` (l'id du post est lu dans `results/` dès la publication), ou `media_ids` = ids Instagram de posts déjà publiés. Un post ne sert qu'à un flow.
  - `active` : `false` coupé ; `"test"` seulement les comptes de `test_users` ; `true` tout le monde, **seulement après avoir coupé le flow Metricool du même post** (sinon double DM).
  - `dm1` (≤ 1000 caractères, sans lien ; au-delà de 640, le bouton devient une « réponse rapide »), `keywords` (variantes facultatives), `dm2` (≤ 640), `url` (lien final, avec `?utm_source=dmNN`). Jamais de prix, jamais de mention d'affiliation dans les DM.
- **Comptage** (base D1, aucun nom gardé, id du compte haché) : commentaires, DM envoyés, appuis sur le bouton, clics (`/r/<flow>` puis redirection). `GET /stats.json` = chiffres par flow et par jour, pour le tableau de bord. `GET /health` = état (secrets présents, erreurs récentes).
- 1 DM par personne et par flow. Réponse publique courte sous le commentaire (`public_replies`).
- **Secrets Cloudflare du Worker** (jamais ici) : `META_TOKEN` (jeton de la page avec les droits messages + commentaires), `APP_SECRET` (clé secrète de l'appli Channel Publisher, pour vérifier que l'appel vient de Meta), `VERIFY_TOKEN` (mot au choix, recopié dans la page Webhooks de l'appli). Facultatif : `GITHUB_TOKEN`.
- **Secrets du dépôt** pour le déploiement : `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`.
- Adresse du webhook à donner à Meta : `https://mp-flows-dm.<compte>.workers.dev/webhook` (champs Instagram : `comments`, `messages`, `messaging_postbacks`).
- Test local : `node --test test/logic.test.mjs` et `node check.mjs`.

## Réglages communs MP + Solauw

`communs.json` : **un seul réglage** pour les deux outils (demande de Julien, 09/12/2026) : délais au hasard comptés depuis le commentaire (réponse publique 20 s-2 min, DM 2-3 min) et `direct_link` = `"texte"` (le 1er DM contient le texte puis le lien écrit en clair, rien à cliquer avant). **Ne se modifie que depuis le projet Mode Parano** (consigne de Julien). `build.mjs` le recopie dans les deux `flows.json` ; `delays` et `direct_link` sont refusés dans un `_reglages.json`.

## Créer un nouveau flow (tâches du 2 du mois, ou à la main)

Depuis le 09/12/2026, **plus aucun flow dans Metricool** (décision de Julien). Un nouveau post « Commente MOT » = un fichier ici.

0. **Post sans flow à lui** (Reel ou carrousel sans guide dédié) : finir la légende par « Commente CHECKLIST et je t'envoie la checklist gratuite en DM… ». Pas de nouveau fichier : le flow 66 CHECKLIST a `auto_link: "all"` et se relie tout seul à chaque post publié dont la légende dit « Commente CHECKLIST » (décision du 10/12/2026 pour convertir les abonnés en inscrits). Un post ne sert qu'à UN flow : jamais CHECKLIST sous un post qui a déjà son mot-clé.
1. **Mot-clé** : nouveau, absent de tous les `keyword` et `keywords` de `flows/*.json` (`grep -ri '"MOT"' flows-dm/flows/`), pas un mot court contenu dans d'autres mots.
2. **Fichier** `flows/NN-sujet.json` (NN = numéro du post, sujet en minuscules avec tirets). Modèles : `57-reglages-whatsapp.json` (guide du site), `66-checklist.json` (checklist), `83-proton-vpn-tunnel.json` (Proton). Champs :
   - `id` (« NN », texte), `title` (titre du post, + « (Proton <produit>) » si affilié), `keyword` (MAJUSCULES, sans accent), `keywords` (variantes en minuscules : pluriel, accent, en deux mots).
   - `active` : `true` ; `active_since` : heure UTC de création (`AAAA-MM-JJTHH:MM:SSZ`), les commentaires plus anciens sont ignorés.
   - Lien au post : `jobs` = `["<job>_ig.json"]` si le post part par l'API Meta (`.github/meta/jobs/`) ; sinon `media_ids: []` et le flow se **relie tout seul** au premier post publié après `active_since` dont la légende contient « Commente MOT ».
   - `dm1` (**640 caractères au plus**, sinon pas de vrai bouton) : « Salut ! 👋 Merci pour ton commentaire. » + l'essentiel en puces 1️⃣ 2️⃣ 3️⃣ (Proton : 3 questions courtes) + une dernière ligne qui annonce le lien, par ex. « Le guide complet est sur mon site 👇 » (le lien `url` est ajouté en clair dessous automatiquement). Ni lien, ni prix, ni mention de partenariat ou d'affiliation.
   - `dm2` (≤ 640) : « Voilà le guide complet sur mon site, gratuit et pas à pas. Une question ? Réponds ici, je lis tout 💚 » (Proton : « Voilà le lien vers <produit>. Si tu as besoin d'aide, réponds ici, je lis tout 💚 »).
   - `link_button` (≤ 20) : « Ouvrir le guide », « Ouvrir la checklist » ou « Voir Proton <produit> ».
   - `url` : guide du même sujet `https://mode-parano.com/guides/<slug>/?utm_source=dmNN` (en ligne au plus tard le jour du post), à défaut la checklist `https://mode-parano.com/checklist/?utm_source=dmNN` ; Proton : `https://go.getproton.me/aff_c?offer_id=<Mail 7|VPN 26|Pass 38|Drive 43|Lumo 68>&aff_id=20541&source=dmNN`.
   - `public_replies` : 10 réponses courtes et différentes (≤ 300 caractères, 1 emoji), dont 4 avec `{username}` (devient @pseudo), sans lien ni prix.
3. `node flows-dm/build.mjs` puis `node flows-dm/build.mjs --check` et `node flows-dm/check.mjs` (doivent dire OK).
4. Branche, commit (`flows/*.json` + `flows.json`), PR vers `main`, fusion une fois les vérifications au vert. Le Worker lit `flows.json` sur `main` (1 min de cache) : rien à déployer. Contrôle : `/health` (nombre de flows, erreurs).

## Solauw Sound (@solauw_sound) : Worker `ss-flows-dm`

Même code, deuxième Worker (`wrangler.solauw.jsonc`), réglages dans `flows-dm/solauw/flows/` (textes en anglais), `node flows-dm/build.mjs solauw` puis `node flows-dm/check.mjs solauw`.
- L'appli Meta (Channel Publisher) n'a qu'UNE adresse de webhook : celle de `mp-flows-dm`. Il renvoie tels quels à `ss-flows-dm` les événements du compte Solauw (`FORWARD_URL`, `FORWARD_IDS`). `ss-flows-dm` n'inscrit jamais de webhook (pas de `PUBLIC_WEBHOOK`).
- Flows des playlists : NEON (Neon Nights), XMAS (Synthwave Christmas), WINTER (Winter Deep House), avec `auto_link: "all"` : chaque post Instagram Solauw dont la légende dit « Comment NEON » (etc.) est relié tout seul.
- Secrets Cloudflare de `ss-flows-dm` (Julien) : `META_TOKEN` (jeton avec les droits instagram_basic, instagram_manage_comments, instagram_manage_messages, pages_manage_metadata, page Solauw Sound), `APP_SECRET` (même valeur que pour mp-flows-dm). Contrôle : `https://ss-flows-dm.benichoujulien.workers.dev/health`.

## Compte Instagram anglais de mode.parano : Worker `mpen-flows-dm` (en préparation, 11/12/2026)

Même code, troisième Worker (`wrangler.en.jsonc`), réglages dans `flows-dm/en/flows/` (textes et mots à commenter en anglais : CHECKLIST, FILE, SCAM, WHATSAPP), `node flows-dm/build.mjs en` puis `node flows-dm/check.mjs en`. Réglage commun `communs.json` inchangé. Flows FR et Solauw non touchés.
- Pas de jobs : posts reliés tout seuls (`auto_link: "all"`, légende « Comment MOT »).
- `mp-flows-dm` renvoie les événements du compte EN à `mpen-flows-dm` (`FORWARD2_URL`, `FORWARD2_IDS`, `TICK_URL2`, à ajouter dans `wrangler.jsonc` une fois l'identifiant du compte connu).
- À FAIRE quand la Page EN est accordée : remplir `IG_USER_ID` / `PAGE_ID` dans `wrangler.en.jsonc` (job « check » `account: en`), ajouter la base D1 et le déploiement au workflow, secrets Cloudflare `META_TOKEN` + `APP_SECRET` pour `mpen-flows-dm` (Julien).
