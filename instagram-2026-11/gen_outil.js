// GARDE DA (16/12/2026) : ancienne identité (vert/noir). Pour tout nouveau visuel : python3 da/gen_carrousel_dossier.py (voir da/README.md).
if (process.env.ANCIENNE_IDENTITE_OK !== '1') { console.error("STOP : ce générateur est à l'ANCIENNE identité (vert/noir). Utilise da/gen_carrousel_dossier.py (identité Dossier confidentiel, da/README.md). Pour refaire un ancien visuel à l'identique : ANCIENNE_IDENTITE_OK=1."); process.exit(1); }
// Carrousels « L'outil du mercredi » (rubrique créée le 22/11/2026). Usage : NODE_PATH=$(npm root -g) node instagram-2026-11/gen_outil.js (depuis la racine du dépôt)
const {chromium}=require('playwright');
const TOOLS={
 'instagram-2026-11/67-outil-hibp':{kicker:"L'OUTIL DU MERCREDI",title:"Ton e-mail a-t-il fuité&nbsp;?",sub:"Have I Been Pwned : gratuit, fiable, une minute.",
  steps:[["C'est quoi ?","Un site gratuit créé par Troy Hunt, en ligne depuis 2013. Il indique si ton adresse e-mail apparaît dans une fuite de données connue."],
  ["Comment l'utiliser","Va sur haveibeenpwned.com et tape ton adresse. Le site liste les fuites où elle apparaît. D'après lui, les recherches ne sont pas enregistrées."],
  ["Reste prévenu(e)","Avec « Notify Me », tu es averti(e) si ton adresse apparaît dans une future fuite."],
  ["Ton adresse apparaît ?","Ça ne prouve pas que tu es piraté(e). Change le mot de passe du compte concerné, ne le réutilise nulle part et active la double authentification."],
  ["Les limites","Le site ne connaît que les fuites qu'il a recensées : une adresse absente ne veut pas dire « aucun risque »."]],
  cta:["Enregistre ce post","Rendez-vous mercredi prochain à 12h30 pour un nouvel outil."]},
 'instagram-2026-12/68-outil-signal':{kicker:"L'OUTIL DU MERCREDI",title:"Une messagerie qui ne lit pas tes messages",sub:"Signal : gratuit, sans pub, chiffré par défaut.",
  steps:[["C'est quoi ?","Une messagerie gratuite, gérée par une association à but non lucratif. Elle existe sur Android, iPhone et ordinateur."],
  ["Chiffrée en permanence","Messages et appels sont toujours chiffrés de bout en bout. Signal dit ne pas pouvoir les lire."],
  ["Très peu de données","D'après Signal : ton numéro pour l'inscription, le minimum technique, pas de pub et pas de suivi. Ton historique reste sur ton appareil."],
  ["Pour démarrer","Installe l'appli depuis le magasin officiel, inscris-toi, puis invite un proche. Elle ne sert que si tes contacts l'utilisent aussi."],
  ["Les limites","Un numéro de téléphone est demandé à l'inscription, et tes données techniques peuvent être transférées vers les États-Unis et d'autres pays, selon sa politique."]],
  cta:["Enregistre ce post","Rendez-vous mercredi prochain à 12h30 pour un nouvel outil."]},
 'instagram-2026-12/82-outil-2fas':{kicker:"L'OUTIL DU MERCREDI",title:"Un code à chaque connexion&nbsp;: où le ranger&nbsp;?",sub:"2FAS : gratuit, sans compte, open source.",
  steps:[["C'est quoi ?","Une appli d'authentification : elle affiche les codes de la double authentification. D'après le site, elle est gratuite et open source."],
  ["Sans compte","D'après le site, l'appli est anonyme et ne demande aucun compte pour fonctionner. Elle marche aussi hors connexion."],
  ["Si ton téléphone casse","Tu peux activer la synchronisation avec ton iCloud ou ton Google Drive. Le site la présente comme une protection contre la perte de tes codes."],
  ["Pour démarrer","Installe l'appli depuis le magasin officiel de ton téléphone. Puis, dans les réglages de sécurité d'un compte, choisis la double authentification et suis les étapes."],
  ["Les limites","La sauvegarde n'est pas automatique : c'est à toi de l'activer. L'appli envoie des rapports de plantage anonymes, désactivables dans les réglages de l'appareil."]],
  cta:["Enregistre ce post","Rendez-vous mercredi prochain à 12h30 pour un nouvel outil."]},
 'instagram-2026-12/84-outil-tor-browser':{kicker:"L'OUTIL DU MERCREDI",title:"Un navigateur qui cache ton adresse aux sites&nbsp;?",sub:"Tor Browser : gratuit, open source, avec ses limites.",
  steps:[["C'est quoi ?","Un navigateur centré sur la vie privée, qui fait passer ton trafic par le réseau Tor. D'après le site, il est gratuit et open source."],
  ["Ce que ça protège","D'après le site, les sites voient une connexion venant du réseau Tor, pas ton adresse réelle. Par défaut, il ne garde pas d'historique de navigation."],
  ["Bien l'utiliser","Ne remplis pas de formulaire avec ton nom ou ton e-mail : d'après le site, tu n'es alors plus anonyme pour ce site. Évite aussi les torrents et les extensions."],
  ["Pour démarrer","Télécharge-le uniquement sur le site officiel du Tor Project. Le site prévient : un navigateur payant qui se dit Tor Browser est un faux."],
  ["Les limites","Même avec Tor, l'anonymat parfait est impossible, dit le site. Il peut être plus lent, et on peut voir que tu utilises Tor."]],
  cta:["Enregistre ce post","Rendez-vous mercredi prochain à 12h30 pour un nouvel outil."]},
 'instagram-2026-12/85-outil-cryptomator':{kicker:"L'OUTIL DU MERCREDI",title:"Chiffrer tes fichiers avant de les mettre dans le cloud&nbsp;?",sub:"Cryptomator : open source, sans inscription.",
  steps:[["C'est quoi ?","Un outil de chiffrement open source pour le stockage en ligne. Tu protèges un dossier, le « coffre », avec un mot de passe."],
  ["Comment ça marche","Le coffre se place dans ton cloud et s'ouvre comme un lecteur virtuel. D'après le site, fichiers et noms de fichiers sont chiffrés (AES, clé de 256 bits)."],
  ["Ce que ça protège","Si quelqu'un regarde le dossier dans ton cloud, le site dit qu'il ne peut rien conclure sur tes données. D'après le site : aucune inscription à faire."],
  ["Pour démarrer","Télécharge l'appli sur le site officiel, crée un coffre dans le dossier de ton cloud (Dropbox, Google Drive, OneDrive…), puis choisis un mot de passe."],
  ["Les limites","D'après les pages consultées, aucune récupération du mot de passe n'est décrite : garde-le en lieu sûr. Les journaux d'erreur envoyés volontairement peuvent contenir des noms de fichiers."]],
  cta:["Enregistre ce post","Rendez-vous mercredi prochain à 12h30 pour un nouvel outil."]},
 'instagram-2026-12/83-outil-proton-vpn':{kicker:"L'OUTIL DU MERCREDI",title:"Que sait ton VPN de ce que tu fais&nbsp;?",sub:"Proton VPN : ce que dit le site, et ce qu'il ne promet pas.",
  steps:[["C'est quoi ?","Un VPN fait passer ta connexion par un serveur intermédiaire. D'après le site, Proton VPN est édité depuis la Suisse, hors UE et États-Unis."],
  ["Pas de journaux","Proton VPN dit ne conserver aucun journal de ton activité en ligne. D'après le site, cette politique a été vérifiée par des experts indépendants."],
  ["Code ouvert, coupure","D'après le site, toutes les applis sont open source. Un kill switch coupe ta connexion si celle du VPN s'interrompt."],
  ["Pour démarrer","Installe l'appli depuis le site officiel de Proton ou le magasin de ton téléphone. Moi, j'utilise Drive, Pass et Mail tous les jours, et le VPN 1 à 2 fois par semaine."],
  ["Les limites","Un VPN ne te rend pas anonyme : d'après le site, le service peut voir ton activité en ligne. Tout repose sur la confiance dans sa politique."]],
  cta:["Commente TUNNEL","et je t'envoie le lien en message privé. Rendez-vous mercredi prochain à 12h30 pour un nouvel outil.","Partenariat"]}};
const css=`*{margin:0;box-sizing:border-box}body{background:#070D0A;color:#F5F7F6;font-family:Inter;position:relative}
.br{position:absolute;top:70px;width:100%;text-align:center;font:700 30px Poppins;color:#00C46A}
.dots{position:absolute;bottom:62px;width:100%;display:flex;justify-content:center;gap:12px}.dots i{width:14px;height:14px;border-radius:50%;background:#3a403d}.dots i.on{background:#00C46A}
.c{position:absolute;left:80px;right:80px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center}.ctr{text-align:center;align-items:center}
.k{font:700 28px Poppins;color:#00C46A;letter-spacing:.06em;margin-bottom:34px}h1{font:700 78px/1.12 Poppins;margin-bottom:34px}p{font:400 40px/1.45 Inter;color:#c9cfcc}
.n{font:700 150px/1 Poppins;color:#00C46A;margin-bottom:20px}.st h1{font-size:60px}
.b{margin-top:60px;color:#00C46A;font:700 36px/1.3 Poppins;border-top:3px solid #1d3a2a;padding-top:36px}
.sw{margin-top:70px;border:3px solid #00C46A;color:#00C46A;font:700 32px Poppins;padding:14px 40px;border-radius:999px}`;
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1080,height:1350}});
for(const [dir,T] of Object.entries(TOOLS)){
 const slides=[{t:'cover'},...T.steps.map((x,i)=>({t:'step',n:'0'+(i+1),h:x[0],p:x[1]})),{t:'cta'}];
 const dots=i=>slides.map((_,j)=>`<i class="${j==i?'on':''}"></i>`).join('');
 for(let i=0;i<slides.length;i++){const x=slides[i];
  const body=`${x.t!='step'?'<div class="br">mode.parano</div>':''}<div class="c ${x.t=='step'?'st':'ctr'}">`+
  (x.t=='cover'?`<div class="k">${T.kicker}</div><h1>${T.title}</h1><p>${T.sub}</p><div class="sw">SWIPE  ›</div>`:x.t=='step'?`<div class="n">${x.n}</div><h1>${x.h}</h1><p>${x.p}</p>`:`<h1>${T.cta[0]}</h1><p>${T.cta[1]}</p>${T.cta[2]?`<div class="sw">${T.cta[2]}</div>`:''}`)+`</div><div class="dots">${dots(i)}</div>`;
  await pg.setContent(`<html><body style="width:1080px;height:1350px"><style>${css}</style>${body}</body></html>`);await pg.waitForTimeout(150);
  await pg.screenshot({path:`${dir}/0${i+1}.jpg`,type:'jpeg',quality:92});}}
await b.close()})();
