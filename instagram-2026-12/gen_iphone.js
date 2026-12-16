// GARDE DA (16/12/2026) : ancienne identité (vert/noir). Pour tout nouveau visuel : python3 da/gen_carrousel_dossier.py (voir da/README.md).
if (process.env.ANCIENNE_IDENTITE_OK !== '1') { console.error("STOP : ce générateur est à l'ANCIENNE identité (vert/noir). Utilise da/gen_carrousel_dossier.py (identité Dossier confidentiel, da/README.md). Pour refaire un ancien visuel à l'identique : ANCIENNE_IDENTITE_OK=1."); process.exit(1); }
// Génère les carrousels "5 réglages" (1080x1350). Usage : node gen_reglages.js
const {chromium}=require('playwright');const fs=require('fs');
const SETS={
'70-reglages-iphone':{kw:'IPHONE',cover:{k:'IPHONE',h:'5 réglages à faire avant qu’on te vole ton iPhone',p:'5 minutes, rien à installer. Tout se fait dans les réglages.'},
steps:[
['Active les mises à jour automatiques','Réglages, Général, Mise à jour logicielle. Chaque mise à jour corrige des failles que les pirates exploitent déjà.'],
['Passe à un code de 6 chiffres ou plus','Réglages, Face ID et code. C’est ce code qui protège tout ton téléphone si on te le vole.'],
['Protège ton compte Apple, active Localiser','Vérifie la double authentification, puis active « Localiser mon iPhone » pour le retrouver ou l’effacer à distance.'],
['Limite la localisation et le suivi','Confidentialité et sécurité : choisis « Lorsque l’app est active » et refuse que les applis te suivent entre elles.'],
['Lance le Contrôle de sécurité','Il te montre avec qui tu partages ta position et tes données, et peut tout réinitialiser en quelques secondes.']],
cta:['Commente IPHONE','Je t’envoie le guide complet en message privé.','Guide gratuit : mode-parano.com']}};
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
