import json
def cover(k,t,s,tp="TONIGHT"): return {"type":"cover","kicker":k,"titre":t,"sous":s,"tampon":tp}
def piece(k,t,c=None,items=None):
    d={"type":"piece","kicker":k,"titre":t}
    if c: d["corps"]=[c] if isinstance(c,str) else c
    if items: d["items"]=items
    return d
def cta(word,sous,mention=None):
    d={"type":"cta","titre":[f"Comment *{word}*"],"sous":sous}
    if mention: d["mention"]=mention
    return d
def car(slug,no,slides): json.dump({"lang":"en","dossier_no":no,"slides":slides},open(f"jan/{slug}.json","w"),ensure_ascii=False,indent=1)
car("instagram","008",[cover("5 SETTINGS, 5 MINUTES",["Your Instagram","has *5 settings*","you never checked."],"Check them tonight."),
 piece("SETTING 1",["Turn on *two-factor*"],"Accounts Center, Password and security. Choose an authenticator app rather than SMS whenever possible."),
 piece("SETTING 2",["See where you're *logged in*"],"Accounts Center, Password and security, “Where you're logged in”: log out of devices you don't recognize."),
 piece("SETTING 3",["Go *private*"],"If your account isn't meant to grow, a private account limits who sees your posts and your followers."),
 piece("SETTING 4",["Limit *messages* from strangers"],"Settings, Messages and story replies: limit messages from strangers and filter requests."),
 piece("SETTING 5",["Hide your *activity status*"],"Turn off “Show activity status” so people can't see when you're online."),
 cta("INSTAGRAM","and I'll DM you the Instagram settings guide.")])
car("youtube","010",[cover("5 SETTINGS, 5 MINUTES",["What your YouTube","says about *you*."],"What's visible on your account, and to whom."),
 piece("SETTING 1",["Keep your","*subscriptions* private"],"On a computer: profile picture, Settings, Privacy, then check “Keep all my subscriptions private”."),
 piece("SETTING 2",["Check your *likes*","and saved playlists"],"YouTube's help page “Hide or show likes & saved playlists” explains how to choose who sees them."),
 piece("SETTING 3",["Make playlists *private*"],"A playlist can be Public, Unlisted or Private. Private is visible only to you."),
 piece("SETTING 4",["“Unlisted” is *not* private"],"An unlisted playlist is still reachable by anyone who has the link."),
 piece("SETTING 5",["Careful with","*subscriber-only* chats"],"If you comment there, other viewers can see that you subscribe to the channel."),
 cta("YOUTUBE","and I'll DM you the YouTube settings guide.")])
car("hacked","011",[cover("HACKED?",["Hacked?","Do this *in order*."],"The order of the steps matters more than speed.","IN ORDER"),
 piece("STEP 1",["Start with your *main email*"],"It's what lets someone reset all your other accounts. Change its password, then turn on two-factor."),
 piece("STEP 2",["*Log out* every device"],"In the account's security settings (“Where you're logged in”)."),
 piece("STEP 3",["Change *reused* passwords"],"Change the password of any other account that used the same one."),
 piece("STEP 4",["Use the *official*","recovery page"],"Never a link received in a message. Google: g.co/recover. Instagram: instagram.com/hacked."),
 piece("STEP 5",["*Warn* your contacts"],"Through another channel: tell them not to click links from you and not to give any code."),
 cta("HACKED","and I'll DM you the full guide to save for the day you need it.")])
car("vpn","014",[cover("MYTH",["A VPN won't make","you *anonymous*."],"What it hides, and what it doesn't.","BUSTED"),
 piece("IT HIDES",["Your traffic on","*public Wi-Fi*"],"Station, hotel, café: other users of the network can no longer read it."),
 piece("IT HIDES",["The sites you visit,","from your *provider*"],"Your internet provider no longer sees what you do."),
 piece("IT DOESN'T HIDE",["Who you are when","you're *signed in*"],"If you're signed in to Google, Instagram or Facebook, the platform still knows who you are."),
 piece("IT DOESN'T STOP",["*Scams* and malware"],"Phishing and malware you install yourself: vigilance and two-factor authentication work better."),
 piece("WATCH OUT",["*Free* VPNs"],"A free service has to pay for its servers. Sometimes it does so by selling your data."),
 cta("VPN","and I'll DM you the guide: when a VPN is worth it, and when it isn't.")])
car("google","016",[cover("5 SETTINGS, 5 MINUTES",["Your Google account","knows *a lot*."],"5 settings to take back control."),
 piece("SETTING 1",["Run the *Security Checkup*"],"At myaccount.google.com, Security: signed-in devices, third-party apps and recovery options."),
 piece("SETTING 2",["Turn on *2-Step Verification*"],"Even better: create a passkey so you can sign in with your fingerprint or face."),
 piece("SETTING 3",["*Auto-delete* your activity"],"In Data & privacy, set auto-delete (3, 18 or 36 months) instead of keeping everything."),
 piece("SETTING 4",["Check your *location*"],"See whether Location History (Timeline) is on, and delete what you don't want to keep."),
 piece("SETTING 5",["Reduce *ad personalization*"],"In My Ad Center, turn off ad personalization."),
 cta("GOOGLE","and I'll DM you the Google account settings guide.")])
car("breach","017",[cover("DATA BREACH",["Your email is in a","*data breach*."],"Almost everyone's is. Here is what to do first.","CHECK IT"),
 piece("STEP 1",["*Check* it"],"Have I Been Pwned (haveibeenpwned.com), created by Troy Hunt, tells you for free if an address appears in a known breach."),
 piece("STEP 2",["Change the *password*"],"Then change it on any other account that used it. Start with your main email."),
 piece("STEP 3",["Turn on *two-factor*"],"Wherever it exists."),
 piece("STEP 4",["Expect *convincing* scams"],"After a breach, scammers may know your name or the brands you use. Give no information over the phone to someone who called you."),
 piece("NEXT TIME",["One *alias* per service"],"It shows where a leak came from and lets you cut it off."),
 cta("LEAK","and I'll DM you the guide: how to check, and what to change first.")])
car("alias","018",[cover("3-MINUTE SETTING",["Stop giving out","your *real email*."],"An alias hides it. Here is how.","3 MINUTES"),
 piece("WHAT IT IS",["A *relay* address"],"An alias forwards messages to your real address and hides it from the site."),
 piece("ON YOUR PHONE",["Tap *Hide my email*"],"While signing up: tap the email field, then the Proton Pass icon, then Hide my email."),
 piece("ON A COMPUTER",["Use the *extension*"],"Click the Proton Pass logo in the email field and choose Hide my email."),
 piece("THE RULE",["One alias *per site*"],"You see which site passed your address on, and you can switch one off."),
 {"type":"limites","titre":["The *limits*"],"items":["The free plan allows up to 10 aliases. More needs a paid plan.","Not for your bank, taxes or insurance: keep an address you're sure to keep.","Writing the first message from an alias needs a paid plan."]},
 cta("ALIAS","and I'll DM you the step-by-step guide.","Partnership")])
car("clicked","019",[cover("CLICKED?",["You clicked.","*Now what?*"],"Clicking isn't always enough to get trapped. What matters is what you typed next.","STAY CALM"),
 piece("FIRST",["Close the *page*"],"Don't enter anything and close it immediately. If you typed nothing, you're probably fine."),
 piece("IF YOU TYPED",["A *password*"],"Change it right away, and on every service where you used it. Turn on two-factor."),
 piece("IF YOU GAVE",["*Card* details"],"Block your card immediately with your bank."),
 piece("IF YOU TYPED",["*Nothing*"],"Watch your accounts and messages for a few days. Be wary of the calls that follow."),
 piece("THE TRAP AFTER",["The fake *“advisor”* call"],"Days later, a fake bank advisor may call, sometimes showing your bank's number. Hang up."),
 cta("CLICKED","and I'll DM you the guide with every step, in order.")])
json.dump({"lang":"en","dossier_no":"013","episode":3,"kicker":"FAKE GOVERNMENT TEXT","titre":["This text is *fake.*","Find out why."],
 "doc":{"type":"sms","entete":[["From","+1 555 0177"]],"lignes":[{"t":"Your new health insurance card is ready.","indice":1},{"t":"Update your details before it expires:"},{"t":"health-card-update.example/renew","indice":2},{"t":"Last reminder: you have 24 hours.","indice":3}]},
 "indices":[{"n":1,"titre":"A card you never asked for","texte":"Health insurance bodies don't update cards through a text link. Contact them yourself."},{"n":2,"titre":"An almost-official address","texte":"It looks like the real site without being it. A fake page copies the real one."},{"n":3,"titre":"A deadline","texte":"“Last reminder”, “24 hours”: pressure to act before you think."}],
 "reflexe":{"titre":["The *reflex*"],"etapes":["Don't open the link.","Go to the official site or app yourself.","Give no details, SMS code or ID number before checking."],"tampon":"BUSTED"},
 "cta":{"titre":["Comment *BENEFITS*"],"sous":"and I'll DM you the fake-government-text guide."}},open("jan/benefits.json","w"),ensure_ascii=False,indent=1)
def reel(slug,no,beats,music): json.dump({"lang":"en","slug":"en-"+slug,"dossier_no":no,"musique":music,"beats":beats},open(f"jan/reel-{slug}.json","w"),ensure_ascii=False,indent=1)
def b(d,k,l,s=None,num=None,**kw):
    x={"duree":d,"kicker":k,"lignes":l}
    if s: x["sous"]=s
    x.update(kw); return x
end=lambda w:b(4.6,"NEXT STEP",[f"Comment *{w}*","for the full guide"],["The free checklist","is in my bio."],sceau=True,taille=92)
reel("qr","009",[b(3.2,"SCAM IN REAL LIFE",["That QR code","could be a *sticker*."]),
 b(3.6,"TRAP 1",["A fake QR *stuck over*","the real one"],["Charging points, parking tickets, menus."]),
 b(3.6,"STEP 1",["Read the *address*","before you open"],["Is it the site you expect?"]),
 b(3.6,"STEP 2",["Never *pay* or sign in","straight from a scan"],["Go to the official site yourself."]),
 end("QR")],"Flow")
reel("wifi","012",[b(3.2,"HOTEL, STATION, CAFE",["Free Wi-Fi?","Check *this* first."]),
 b(3.6,"HABIT 1",["Ask staff for the *exact*","network name"],["A fake lookalike network is a classic trap."]),
 b(3.6,"HABIT 2",["Turn off *automatic*","connection"],["In your Wi-Fi settings."]),
 b(3.6,"HABIT 3",["No *banking* on public Wi-Fi","Use mobile data"],["4G or 5G instead."]),
 end("WIFI")],"Apogee")
reel("password","015",[b(3.2,"ONE PASSWORD, EVERY ACCOUNT",["One breached site","is *all it takes*."]),
 b(3.6,"WHY",["Reuse one password and","your *other accounts* fall"],["One breach exposes them all."]),
 b(3.6,"THE FIX",["A *different* password","for every account"],["A password manager","remembers them."]),
 b(3.6,"AND ALSO",["Turn on *two-factor*","on the important ones"],["Email, social networks, bank."]),
 end("PASSWORD")],"Eclipse")
