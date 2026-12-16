// GARDE DA (16/12/2026) : ancienne identité (vert/noir). Pour tout nouveau visuel : python3 da/gen_carrousel_dossier.py (voir da/README.md).
if (process.env.ANCIENNE_IDENTITE_OK !== '1') { console.error("STOP : ce générateur est à l'ANCIENNE identité (vert/noir). Utilise da/gen_carrousel_dossier.py (identité Dossier confidentiel, da/README.md). Pour refaire un ancien visuel à l'identique : ANCIENNE_IDENTITE_OK=1."); process.exit(1); }
// Carrousel post 69 « Proton Unlimited » (28/11/2026). Usage : NODE_PATH=$(npm root -g) node instagram-2026-11/gen_proton.js (depuis la racine du dépôt)
const {chromium}=require('playwright');
const dir='instagram-2026-11/69-proton-unlimited';
const T={kicker:"MON ABONNEMENT PROTON",title:"Pourquoi je le garde&nbsp;?",sub:"Mail, Drive, Pass, VPN : ce que j'utilise vraiment.",btn:"COMMENTE PROTON",
 steps:[["Ce que j'utilise","Mail, Drive et Pass tous les jours. Le VPN, une à deux fois par semaine."],
 ["Pourquoi Proton","Une société suisse, des applis simples et sans bug, un chiffrement de bout en bout (d'après Proton)."],
 ["Au quotidien","Mon nom de domaine, mes mails Gmail importés, Drive pour le travail et en famille, Pass sur tous mes appareils."],
 ["L'offre Black Friday","Proton Unlimited à 6,49 € par mois la première année, au lieu de 12,99 €. Mail, VPN, Pass, Drive et 500 Go."],
 ["Les limites","Après la première année : 119,88 € par an. Remboursé sous 30 jours. Si tu n'as besoin que de la messagerie, Mail Plus est à 1,99 € par mois la première année."]],
 cta:["Commente PROTON","Je t'envoie l'offre en message."],mention:"Partenariat Proton"};
const css=`*{margin:0;box-sizing:border-box}body{background:#070D0A;color:#F5F7F6;font-family:Inter;position:relative}
.br{position:absolute;top:70px;width:100%;text-align:center;font:700 30px Poppins;color:#00C46A}
.dots{position:absolute;bottom:62px;width:100%;display:flex;justify-content:center;gap:12px}.dots i{width:14px;height:14px;border-radius:50%;background:#3a403d}.dots i.on{background:#00C46A}
.c{position:absolute;left:80px;right:80px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center}.ctr{text-align:center;align-items:center}
.k{font:700 28px Poppins;color:#00C46A;letter-spacing:.06em;margin-bottom:34px}h1{font:700 78px/1.12 Poppins;margin-bottom:34px}p{font:400 40px/1.45 Inter;color:#c9cfcc}
.n{font:700 150px/1 Poppins;color:#00C46A;margin-bottom:20px}.st h1{font-size:60px}
.sw{margin-top:70px;border:3px solid #00C46A;color:#00C46A;font:700 32px Poppins;padding:14px 40px;border-radius:999px}
.m{position:absolute;bottom:120px;width:100%;left:0;text-align:center;font:400 30px Inter;color:#8a948f}`;
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1080,height:1350}});
 require('fs').mkdirSync(dir,{recursive:true});
 const slides=[{t:'cover'},...T.steps.map((x,i)=>({t:'step',n:'0'+(i+1),h:x[0],p:x[1]})),{t:'cta'}];
 const dots=i=>slides.map((_,j)=>`<i class="${j==i?'on':''}"></i>`).join('');
 for(let i=0;i<slides.length;i++){const x=slides[i];
  const body=`${x.t!='step'?'<div class="br">mode.parano</div>':''}<div class="c ${x.t=='step'?'st':'ctr'}">`+
  (x.t=='cover'?`<div class="k">${T.kicker}</div><h1>${T.title}</h1><p>${T.sub}</p><div class="sw">${T.btn}</div>`:x.t=='step'?`<div class="n">${x.n}</div><h1>${x.h}</h1><p>${x.p}</p>`:`<h1>${T.cta[0]}</h1><p>${T.cta[1]}</p>`)+`</div>`+(x.t=='cta'?`<div class="m">${T.mention}</div>`:'')+`<div class="dots">${dots(i)}</div>`;
  await pg.setContent(`<html><body style="width:1080px;height:1350px"><style>${css}</style>${body}</body></html>`);await pg.waitForTimeout(150);
  await pg.screenshot({path:`${dir}/0${i+1}.jpg`,type:'jpeg',quality:92});}
 await b.close()})();
