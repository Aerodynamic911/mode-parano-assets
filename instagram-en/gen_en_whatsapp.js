// GARDE DA (16/12/2026) : ancienne identité (vert/noir). Pour tout nouveau visuel : python3 da/gen_carrousel_dossier.py (voir da/README.md).
if (process.env.ANCIENNE_IDENTITE_OK !== '1') { console.error("STOP : ce générateur est à l'ANCIENNE identité (vert/noir). Utilise da/gen_carrousel_dossier.py (identité Dossier confidentiel, da/README.md). Pour refaire un ancien visuel à l'identique : ANCIENNE_IDENTITE_OK=1."); process.exit(1); }
const {chromium}=require('/opt/node-tools/node_modules/playwright');
const fs=require('fs');
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
const F='/home/claude/fonts/package/';
const font=(w,f)=>`@font-face{font-family:Poppins;font-weight:${w};src:url(data:font/ttf;base64,${fs.readFileSync(F+f+'.ttf').toString('base64')})}`;
const S={cover:{k:'WHATSAPP',h:'A stranger can add you to a <span class="g">scam group</span>',p:'5 WhatsApp settings to stop it. 3 minutes.'},
steps:[
['Turn on two-step verification','Settings, Account, Two-step verification. If someone grabs your number, they still need your 6-digit PIN.'],
['Choose who can add you to groups','Settings, Privacy, Groups: pick “My contacts”. Strangers can’t drop you in a scam group anymore.'],
['Hide your photo and info','Profile photo, About, Last seen: set them to “My contacts” instead of “Everyone”.'],
['Protect your IP address in calls','Settings, Privacy, Advanced. Call quality may dip a little, but your IP address stays hidden.'],
['Lock the app','Use Face ID or your fingerprint: your chats stay private even if your phone is unlocked.']],
cta:['Comment CHECKLIST','and I’ll DM you my free checklist: 5 settings to change tonight.','@modeparano.en']};
const css=font(400,'400Regular/Poppins_400Regular')+font(700,'700Bold/Poppins_700Bold')+`*{margin:0;box-sizing:border-box}body{width:1080px;height:1350px;background:#070D0A;color:#F5F7F6;font-family:Inter;position:relative}
.br{position:absolute;top:70px;width:100%;text-align:center;font:700 30px Poppins;color:#00C46A}
.dots{position:absolute;bottom:62px;width:100%;display:flex;justify-content:center;gap:12px}.dots i{width:14px;height:14px;border-radius:50%;background:#3a403d}.dots i.on{background:#00C46A}
.c{position:absolute;left:80px;right:80px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center}.ctr{text-align:center;align-items:center}
.k{font:700 28px Poppins;color:#00C46A;letter-spacing:.06em;margin-bottom:34px}h1{font:700 78px/1.12 Poppins;margin-bottom:34px}p{font:400 40px/1.45 Inter;color:#c9cfcc}
.n{font:700 150px/1 Poppins;color:#00C46A;margin-bottom:20px}.st h1{font-size:62px}
.b{white-space:nowrap;margin-top:60px;color:#00C46A;font:700 40px/1.3 Poppins;border-top:3px solid #1d3a2a;padding-top:36px;max-width:820px}
.sw{margin-top:70px;border:3px solid #00C46A;color:#00C46A;font:700 32px Poppins;padding:14px 40px;border-radius:999px}
.g{color:#00C46A}.tag{position:absolute;bottom:130px;left:0;right:0;text-align:center;font:700 32px Poppins;color:#00C46A}.tag span{color:#F5F7F6;font-weight:400}.cover-h h1{}.cta h1{color:#00C46A;font-size:92px}`;
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});const pg=await b.newPage({viewport:{width:1080,height:1350}});
const slides=[{t:'cover',...S.cover},...S.steps.map((x,i)=>({t:'step',n:'0'+(i+1),h:x[0],p:x[1]})),{t:'cta',h:S.cta[0],p:S.cta[1],b:S.cta[2]}];
const dots=i=>slides.map((_,j)=>`<i class="${j==i?'on':''}"></i>`).join('');
for(let i=0;i<slides.length;i++){const x=slides[i];
const body=`${x.t!='step'?'<div class="br">mode.parano</div>':''}<div class="c ${x.t=='step'?'st':'ctr'} ${x.t=='cta'?'cta':''}">`+
(x.t=='cover'?`<div class="k">${x.k}</div><h1>${x.h}</h1><p>${x.p}</p><div class="sw">SWIPE  ›</div><div class="tag">Comment CHECKLIST <span>for my free checklist</span></div>`:x.t=='step'?`<div class="n">${x.n}</div><h1>${x.h}</h1><p>${x.p}</p>`:`<h1>${x.h}</h1><p>${x.p}</p><div class="b">${x.b}</div>`)+`</div><div class="dots">${dots(i)}</div>`;
await pg.setContent(`<html><body><style>${css}</style>${body}</body></html>`);await pg.waitForTimeout(400);
await pg.screenshot({path:`${out}/0${i+1}.jpg`,type:'jpeg',quality:92});}
await b.close()})();
