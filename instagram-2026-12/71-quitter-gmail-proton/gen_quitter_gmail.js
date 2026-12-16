// GARDE DA (16/12/2026) : ancienne identité (vert/noir). Pour tout nouveau visuel : python3 da/gen_carrousel_dossier.py (voir da/README.md).
if (process.env.ANCIENNE_IDENTITE_OK !== '1') { console.error("STOP : ce générateur est à l'ANCIENNE identité (vert/noir). Utilise da/gen_carrousel_dossier.py (identité Dossier confidentiel, da/README.md). Pour refaire un ancien visuel à l'identique : ANCIENNE_IDENTITE_OK=1."); process.exit(1); }
const { chromium } = require('playwright');
const path = require('path');
const F = '/tmp/claude-0/-home-claude/4da8af70-fc09-5ec6-856a-08af714e24f7/scratchpad/fonts/package/files/';
const OUT = process.argv[2];
const fs=require('fs');const d=w=>'data:font/woff2;base64,'+fs.readFileSync(F+`poppins-latin-${w}-normal.woff2`).toString('base64');
const css = `
@font-face{font-family:P;font-weight:700;src:url(${d(700)})}
@font-face{font-family:P;font-weight:800;src:url(${d(800)})}
@font-face{font-family:P;font-weight:600;src:url(${d(600)})}
*{margin:0;padding:0;box-sizing:border-box}
body{width:1080px;height:1350px;background:#070D0A;color:#F5F7F6;font-family:Inter,sans-serif;overflow:hidden;position:relative}
.wrap{position:absolute;inset:0;padding:96px 88px;display:flex;flex-direction:column}
.glow{position:absolute;width:900px;height:900px;border-radius:50%;background:radial-gradient(circle,rgba(0,196,106,.16),rgba(0,196,106,0) 65%);right:-380px;top:-380px}
.grid{position:absolute;inset:0;background-image:linear-gradient(rgba(245,247,246,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(245,247,246,.035) 1px,transparent 1px);background-size:54px 54px}
.top{display:flex;justify-content:space-between;align-items:center;font-size:30px;color:rgba(245,247,246,.6);font-weight:500;position:relative}
.top b{color:#00C46A;font-weight:600}
.kicker{font-family:P;font-weight:600;font-size:34px;color:#00C46A;letter-spacing:2px;text-transform:uppercase}
h1{font-family:P;font-weight:800;font-size:104px;line-height:1.05;letter-spacing:-2px}
h2{font-family:P;font-weight:700;font-size:84px;line-height:1.1;letter-spacing:-1px}
.g{color:#00C46A}
p{font-size:46px;line-height:1.42;color:rgba(245,247,246,.88)}
.num{font-family:P;font-weight:800;font-size:190px;line-height:.9;color:transparent;-webkit-text-stroke:4px #00C46A}
.chip{display:inline-flex;flex-wrap:wrap;gap:14px;align-items:center;background:#0F1A14;border:2px solid rgba(0,196,106,.45);border-radius:22px;padding:26px 32px;font-size:38px;font-weight:600;color:#F5F7F6}
.chip i{font-style:normal;color:#00C46A}
.tip{border-left:6px solid #00C46A;padding:6px 0 6px 30px;font-size:40px;line-height:1.4;color:rgba(245,247,246,.8)}
.foot{position:absolute;left:88px;right:88px;bottom:70px;display:flex;justify-content:space-between;font-size:28px;color:rgba(245,247,246,.5)}
.save{font-family:P;font-weight:700}
.bar{display:flex;gap:10px}.bar span{width:56px;height:8px;border-radius:4px;background:rgba(245,247,246,.18)}.bar span.on{background:#00C46A}
ul{list-style:none;display:flex;flex-direction:column;gap:26px}
li{font-size:44px;line-height:1.35;display:flex;gap:22px}li:before{content:"";flex:0 0 18px;height:18px;margin-top:18px;border-radius:50%;background:#00C46A}
.cta{background:#00C46A;color:#070D0A;border-radius:28px;padding:44px 48px;font-family:P;font-weight:800;font-size:60px;line-height:1.15}
`;
const N=7;
const bar=i=>`<div class="bar">${Array.from({length:N},(_,k)=>`<span class="${k===i?'on':''}"></span>`).join('')}</div>`;
const frame=(i,inner,foot=true)=>`<html><head><style>${css}</style></head><body><div class="grid"></div><div class="glow"></div><div class="wrap"><div class="top"><span><b>mode.parano</b></span>${bar(i)}</div>${inner}</div>${foot?`<div class="foot"><span>Tuto en 5 étapes</span><span class="save">Enregistre ce post ↓</span></div>`:''}</body></html>`;
const step=(i,n,title,text,chip,tip)=>frame(i,`
<div style="margin-top:56px" class="num">${n}</div>
<h2 style="margin-top:30px">${title}</h2>
<p style="margin-top:30px">${text}</p>
${chip?`<div style="margin-top:40px"><div class="chip">${chip}</div></div>`:''}
${tip?`<div class="tip" style="margin-top:44px">${tip}</div>`:''}`);
const slides=[
frame(0,`
<div style="margin-top:150px" class="kicker">Tuto · à enregistrer</div>
<h1 style="margin-top:36px">Quitter Gmail<br><span class="g">sans rien<br>perdre</span></h1>
<p style="margin-top:52px;max-width:860px">Tes mails, tes contacts et ton agenda passent sur Proton Mail en 5 étapes.</p>
<div style="margin-top:70px;font-size:36px;color:#00C46A;font-family:P;font-weight:600">Swipe →</div>`,false),
step(1,'1','Crée ton adresse<br><span class="g">Proton Mail</span>','Va sur proton.me et ouvre un compte. Une version gratuite existe pour commencer.',null,'Choisis une adresse simple : prénom.nom ou un pseudo que tu garderas longtemps.'),
step(2,'2','Importe <span class="g">tout</span><br>depuis Gmail','Easy Switch, l\'outil d\'import de Proton, récupère tes e-mails, tes contacts et ton agenda.','Paramètres <i>›</i> Compte <i>›</i> Importer avec Easy Switch <i>›</i> Google','Connecte-toi à Google, coche toutes les cases, lance l\'import.'),
step(3,'3','Fais suivre<br>les <span class="g">nouveaux mails</span>','Dans le même menu, relie ton Gmail à Proton : les mails qui arrivent encore sur Gmail atterrissent aussi chez Proton.','Paramètres <i>›</i> Importer avec Easy Switch <i>›</i> Google','Tu ne rates plus rien pendant la transition.'),
step(4,'4','Change ton adresse<br><span class="g">compte par compte</span>','Commence par l\'essentiel : banque, impôts, santé, opérateur. Puis les achats, les réseaux et les newsletters.',null,'Astuce : fais la liste des expéditeurs qui t\'écrivent sur Gmail. C\'est ta liste de comptes à mettre à jour.'),
step(5,'5','Garde Gmail<br><span class="g">quelques mois</span>','Ne supprime pas ton ancien compte tout de suite : certains services mettent du temps à se manifester.',null,'Et active la double authentification sur ton compte Proton dès le premier jour.'),
frame(6,`
<div style="margin-top:110px" class="kicker">Récap</div>
<h2 style="margin-top:30px">Gmail → Proton Mail</h2>
<ul style="margin-top:52px">
<li>Crée ton adresse Proton Mail</li>
<li>Importe mails, contacts et agenda</li>
<li>Fais suivre les nouveaux mails</li>
<li>Change ton adresse, compte par compte</li>
<li>Garde Gmail quelques mois</li>
</ul>
<div class="cta" style="margin-top:64px">La checklist gratuite est dans ma bio</div>
<div style="margin-top:34px;font-size:28px;color:rgba(245,247,246,.5)">Partenariat avec Proton</div>`,false),
];
(async()=>{
 const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:1080,height:1350},deviceScaleFactor:1});
 for(let i=0;i<slides.length;i++){
  await pg.setContent(slides[i],{waitUntil:'load'}); await pg.evaluate(()=>document.fonts.ready);
  await pg.screenshot({path:path.join(OUT,`slide-${i+1}.jpg`),type:'jpeg',quality:92});
 }
 await b.close();
})();
