# Flows DM Instagram (Mode Parano)

Outil maison qui remplace les flows Metricool : quelqu'un commente un mot-clé sous un post de @mode.parano,
il reçoit un DM avec le bouton « Recevoir le lien 🔗 », puis un 2e DM avec le lien (guide, checklist…).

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
