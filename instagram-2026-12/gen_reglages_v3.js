// GARDE DA (16/12/2026) : ancienne identité (vert/noir). Pour tout nouveau visuel : python3 da/gen_carrousel_dossier.py (voir da/README.md).
if (process.env.ANCIENNE_IDENTITE_OK !== '1') { console.error("STOP : ce générateur est à l'ANCIENNE identité (vert/noir). Utilise da/gen_carrousel_dossier.py (identité Dossier confidentiel, da/README.md). Pour refaire un ancien visuel à l'identique : ANCIENNE_IDENTITE_OK=1."); process.exit(1); }
// Génère les carrousels "5 réglages" (1080x1350). Usage : node gen_reglages.js
const {chromium}=require('playwright');const fs=require('fs');
const SETS={
'16-reglages-box':{kw:'BOX',cover:{k:'BOX INTERNET',h:'Ta box est la porte d’entrée de toute ta maison',p:'5 réglages pour la fermer à clé, en 5 minutes.'},
steps:[
['Change le mot de passe d’administration','Ouvre l’interface de ta box et remplace le mot de passe d’origine : il donne accès à tous les réglages.'],
['Choisis un Wi-Fi bien chiffré','WPA3 si ta box le gère, sinon WPA2. Mets une phrase de passe d’au moins 14 caractères.'],
['Désactive le WPS','Le bouton ou le code à huit chiffres est pratique, mais c’est une porte connue pour deviner le mot de passe.'],
['Crée un réseau invité','Pour tes visiteurs et tes objets connectés : s’ils sont piratés, ils n’atteignent pas tes ordinateurs.'],
['Mets à jour et ferme les accès inutiles','Active les mises à jour automatiques. Coupe l’accès à distance et les redirections de ports inutiles.']],
cta:['Commente BOX','Je t’envoie le guide complet en message privé.','Guide gratuit : mode-parano.com']},
'17-reglages-whatsapp':{kw:'WHATSAPP',cover:{k:'WHATSAPP',h:'Un inconnu peut t’ajouter dans un groupe d’arnaque',p:'5 réglages WhatsApp pour l’éviter, en 3 minutes.'},
steps:[
['Active la vérification en deux étapes','Paramètres, Compte. Un code à six chiffres est demandé si quelqu’un reprend ton numéro.'],
['Choisis qui peut t’ajouter aux groupes','Paramètres, Confidentialité, Groupes : mets « Mes contacts ».'],
['Limite ta photo et tes infos','Photo de profil, infos et dernière connexion : « Mes contacts » plutôt que tout le monde.'],
['Protège ton adresse IP pendant les appels','Confidentialité, Avancé. La qualité peut baisser un peu, mais ton adresse n’est plus exposée.'],
['Verrouille l’application','Empreinte ou Face ID : tes messages restent protégés même si ton téléphone est déverrouillé.']],
cta:['Commente WHATSAPP','Je t’envoie le guide complet en message privé.','Guide gratuit : mode-parano.com']},
'18-reglages-google':{kw:'GOOGLE',cover:{k:'COMPTE GOOGLE',h:'Ton compte Google garde tes mails, ta position et ton historique',p:'5 réglages pour reprendre la main, en 5 minutes.'},
steps:[
['Lance le contrôle de sécurité','Sur myaccount.google.com, rubrique Sécurité : appareils connectés, applis tierces, méthodes de récupération.'],
['Active la validation en deux étapes','Mieux : crée une clé d’accès pour te connecter avec ton empreinte ou ton visage.'],
['Supprime l’activité automatiquement','Dans Données et confidentialité, choisis 3, 18 ou 36 mois plutôt que de tout garder.'],
['Vérifie ta position','Regarde si l’historique de position est activé et supprime ce que tu ne veux pas garder.'],
['Réduis la personnalisation des pubs','Dans le centre de préférences des annonces, désactive la personnalisation.']],
cta:['Commente GOOGLE','Je t’envoie le guide complet en message privé.','Guide gratuit : mode-parano.com']},
'19-reglages-instagram':{kw:'INSTAGRAM',cover:{k:'INSTAGRAM',h:'Qui te voit, qui t’écrit, qui est connecté à ton compte ?',p:'5 réglages Instagram à vérifier, en 4 minutes.'},
steps:[
['Active la double authentification','Centre de comptes, Mot de passe et sécurité. Une application d’authentification plutôt que le SMS.'],
['Regarde où tu es connecté','Déconnecte les appareils que tu ne reconnais pas.'],
['Passe en compte privé si c’est un compte perso','Un compte privé limite qui voit tes publications et tes abonnés.'],
['Choisis qui peut t’écrire','Limite les messages d’inconnus et filtre les demandes.'],
['Masque ton statut d’activité','Désactive « Afficher le statut d’activité » pour ne pas montrer quand tu es en ligne.']],
cta:['Commente INSTAGRAM','Je t’envoie le guide complet en message privé.','Guide gratuit : mode-parano.com']}};
const css=`*{margin:0;box-sizing:border-box}body{width:1080px;height:1350px;background:#070D0A;color:#F5F7F6;font-family:Inter;position:relative}
.br{position:absolute;top:70px;width:100%;text-align:center;font:700 30px Poppins;color:#00C46A}
.dots{position:absolute;bottom:62px;width:100%;display:flex;justify-content:center;gap:12px}.dots i{width:14px;height:14px;border-radius:50%;background:#3a403d}.dots i.on{background:#00C46A}
.c{position:absolute;left:80px;right:80px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center}.ctr{text-align:center;align-items:center}
.k{font:700 28px Poppins;color:#00C46A;letter-spacing:.06em;margin-bottom:34px}h1{font:700 78px/1.12 Poppins;margin-bottom:34px}p{font:400 40px/1.45 Inter;color:#c9cfcc}
.n{font:700 150px/1 Poppins;color:#00C46A;margin-bottom:20px}.st h1{font-size:62px}
.b{white-space:nowrap;margin-top:60px;color:#00C46A;font:700 40px/1.3 Poppins;border-top:3px solid #1d3a2a;padding-top:36px;max-width:820px}
.sw{margin-top:70px;border:3px solid #00C46A;color:#00C46A;font:700 32px Poppins;padding:14px 40px;border-radius:999px}`;
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1080,height:1350}});
for(const [dir,s] of Object.entries(SETS)){fs.mkdirSync(dir,{recursive:true});
const slides=[{t:'cover',...s.cover},...s.steps.map((x,i)=>({t:'step',n:'0'+(i+1),h:x[0],p:x[1]})),{t:'cta',h:s.cta[0],p:s.cta[1],b:s.cta[2]}];
const dots=i=>slides.map((_,j)=>`<i class="${j==i?'on':''}"></i>`).join('');
for(let i=0;i<slides.length;i++){const x=slides[i];
const body=`${x.t!='step'?'<div class="br">mode.parano</div>':''}<div class="c ${x.t=='step'?'st':'ctr'}">`+
(x.t=='cover'?`<div class="k">${x.k}</div><h1>${x.h}</h1><p>${x.p}</p><div class="sw">SWIPE  ›</div>`:x.t=='step'?`<div class="n">${x.n}</div><h1>${x.h}</h1><p>${x.p}</p>`:`<h1>${x.h}</h1><p>${x.p}</p><div class="b">${x.b}</div>`)+`</div><div class="dots">${dots(i)}</div>`;
await pg.setContent(`<html><body><style>${css}</style>${body}</body></html>`);await pg.waitForTimeout(150);
await pg.screenshot({path:`${dir}/0${i+1}.jpg`,type:'jpeg',quality:92});}}
await b.close()})();
