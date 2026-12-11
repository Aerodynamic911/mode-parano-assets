# Plan de contenu réduit (décision de Julien, 11/12/2026)

Moins de contenus, plus de qualité : 3 sujets par semaine, chacun relié **Short YouTube → post Instagram → guide du site**.
Shorts lundi / mercredi / vendredi à 18h15 ; Instagram mardi (carrousel 18h57), jeudi (Reel 18h52), samedi (carrousel 18h57).
Un post = un flow = un mot à commenter, jamais deux flows sur un post, pas de CHECKLIST partout.

| Sem. | Short (18h15) | Instagram (soir) | Mot | Lien envoyé en DM |
|---|---|---|---|---|
| 14-19/12 | Lun 14 Pub personnalisée Google | Mar 15 carrousel réglages Google | GOOGLE | guide réglages Google |
| | Mer 16 E-mail dans une fuite | Jeu 17 Reel fuite | FUITE | guide alias e-mail |
| | Ven 18 « Nouveau numéro » (faux proche) | Sam 19 carrousel repas de famille | PARENTS | guide faux proche |
| 21-26/12 | Lun 21 Wi-Fi hôtel/gare | Mar 22 carrousel Proton VPN | TUNNEL | lien Proton VPN |
| | Mer 23 Localiser iPhone | Jeu 24 Reel Localiser | LOCALISER | guide iPhone |
| | Ven 25 Faux colis | Sam 26 carrousel faux SMS colis | LIVRAISON | guide faux SMS livraison |
| 28/12-02/01 | Lun 28 Revente après Noël (**Short à créer**) | Mar 29 carrousel revente | VENDRE | guide petites annonces |
| | Mer 30 Photos de famille cloud | Jeu 31 Reel photos | SOUVENIRS | guide alternative Google Drive |
| | Ven 01/01 Qui lit tes e-mails | Sam 02 carrousel coffre chiffré | COFFRE | guide alternative Google Drive |
| 04-09/01 | Lun 04 WhatsApp groupes | Mar 05 carrousel Instagram | INSTAGRAM | guide réglages Instagram |
| | Mer 06 QR code piégé | Jeu 07 Reel QR | QR | guide QR code piégé (guide-phare de janvier, 06/01) |
| | Ven 08 YouTube historique (**Short à créer**) | Sam 09 carrousel YouTube | HISTORIQUE | guide réglages YouTube (09/01) |

Avant le plan (inchangés) : 11/12 carrousel WHATSAPP, 12/12 Reel FAIT (mises à jour auto, nouveau flow vers la checklist), 13/12 Short Vinted, **dimanche 13/12 18h57 : carrousel teaser nouvelle DA « Il se passe quelque chose » (mot DOSSIER, flow 94, page `/dossier/` du site, choix de Julien du 11/12 : dimanche soir)**. La nouvelle identité visuelle (logo, site) s'active le mercredi 16/12 (`THEME_B_DATE` dans le build du site) ; bannières YouTube/Instagram à remplacer à la main ce jour-là.
En réserve : les anciens jobs Instagram sont dans `.github/meta/staging/` (rien n'est supprimé), les Shorts non gardés sont à dates plus lointaines ou privés.
Les 8 nouveaux flows (86 à 93) sont dans `flows-dm/flows/`.

## Contraintes fixées ensuite (Julien, 11/12/2026, autre thread) — à ne pas dupliquer
- **Lun 14/12 18h57** : teaser nouvelle DA sur Instagram, mot **DOSSIER** (page « Le Dossier Parano »). Post en plus du rythme (la semaine du 14/12 a donc 4 posts IG). Nouvelle DA en ligne le **16/12**.
- **Dimanche 20/12 18h15** : gros dossier YouTube « faux conseiller bancaire » (long format) + 3 Shorts teasers + carrousel IG mot **RACCROCHE** + guide du site. Les jobs n'existent pas encore (au 11/12 soir).
- Proposition de placement, sans doublon avec le plan : carrousel RACCROCHE le **sam 19/12 18h57** à la place du carrousel PARENTS (son job part alors en `staging/`, le flow 72 reste) ; Shorts teasers aux créneaux Short du 16/12 (remplace « e-mail dans une fuite », qui glisse au 13/01 en réserve privée), 18/12 (remplace « nouveau numéro ») et le sam 19/12 ; le guide faux conseiller bancaire du site (12/12) sert de page cible.

### Créneaux « réservés gros dossier » (accord de Julien, 11/12/2026)
Libérés pour le thread « Préparer le gros dossier YouTube », qui y crée les jobs teasers et RACCROCHE : Shorts du **mer 16/12**, **ven 18/12** et **sam 19/12** (18h15) ; carrousel IG du **sam 19/12 18h57**.
Mis en réserve : Shorts « e-mail dans une fuite » (id vxXC9-6z1GU) et « nouveau numéro » (id I0hIvK_6QpY) remis en privé, à reprogrammer plus tard ; job IG PARENTS dans `staging/` (flow 72 inchangé, sans job). Le Reel FUITE du jeu 17/12 reste programmé.

## Gabarit des PROCHAINS guides du site (décision de Julien, 11/12/2026)

Les 31 guides existants ne sont **pas** retravaillés (seule l'identité visuelle change le 16/12). Les nouveaux guides doivent être mieux écrits, dans le ton « Dossier confidentiel » (enquête, preuves, réflexe), sans perdre l'exactitude :

1. **Accroche forte** : titre SEO clair avec le mot-clé (« Faux conseiller bancaire : l'arnaque au téléphone, comment réagir »), puis une intro de 2-3 phrases qui pose la scène vécue (« Un conseiller t'appelle : … ») et la promesse (« Ce guide se lit en 5 minutes »).
2. **Plan clair, toujours le même** : *Comment ça se passe* (le scénario en 4 à 5 puces) → *Les signes qui doivent t'alerter* → *Le bon réflexe* (gestes numérotés, courts) → *Si tu es déjà tombé dedans* → FAQ → sources.
3. **Un seul appel à l'action** par guide (la checklist gratuite, OU le mot à commenter du post, OU l'outil Proton quand c'est le dernier réflexe), jamais trois à la fois. Les liens Proton restent en dernier réflexe et signalés.
4. **Ton Dossier** : phrases courtes, verbes d'action, « pièces au dossier », « le réflexe qui déjoue le scénario ». Pas de jargon, pas d'emoji. Vouvoiement interdit : on tutoie.
5. **Faits et sources** : chaque chiffre, numéro ou procédure vient d'une source officielle citée (Cybermalveillance, service-public, aide Proton…). Aucun prix inventé. Titre ≤ 60 caractères si possible, description 150-160 caractères.
6. **Engagement** : le guide est relié au Short YouTube et au post Instagram du même sujet (même mot-clé, même vocabulaire), et finit par la question qu'on pose en commentaire.
