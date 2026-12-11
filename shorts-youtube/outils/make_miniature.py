#!/usr/bin/env python3
"""Miniature verticale 1080x1920 d'un Short : python3 make_miniature.py <dossier> "<kicker>" "<ligne1>" "<ligne2>" ["<sous-titre>"] [--ancien]
« *mot* » = mot en rouge. Écrit <dossier>/miniature.jpg (moins de 2 Mo).
Identité depuis le 11/12/2026 : « Dossier confidentiel » (papier #F1E9D8, encre #16140F, rouge #E5392B ; Space Grotesk Bold, Courier Prime Bold, Inter ; voir dossier_theme.py).
Option --ancien : ancienne identité (#070D0A / #F5F7F6 / #00C46A, Poppins Bold + Inter), seulement pour refaire une miniature déjà publiée."""
import sys, re, os, pathlib
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import dossier_theme as DT
ANCIEN = "--ancien" in sys.argv
if ANCIEN:
    BG, FG, GR, SUBC, BRC = (7,13,10), (245,247,246), (0,196,106), (190,200,195), (120,135,128)
    PB = PK = "/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf"; IN = "/usr/share/fonts/opentype/inter/Inter-Regular.otf"
else:
    BG, FG, GR, SUBC, BRC = DT.PAPIER, DT.ENCRE, DT.ROUGE, DT.ENCRE, DT.GRIS
    PB, PK, IN = DT.police("titre"), DT.police("etiquette"), DT.police("texte")
def parts(s): return [(p.strip("*"),p.startswith("*")) for p in re.findall(r"\*[^*]+\*|[^*]+",s)]
def width(d,ps,f): return sum(d.textlength(t,font=f) for t,_ in ps)
def line(d,ps,f,y):
    x=(1080-width(d,ps,f))/2
    for t,g in ps:
        d.text((x,y),t,font=f,fill=GR if g else FG); x+=d.textlength(t,font=f)
def main(dossier,kicker,lines,sub=None):
    im=Image.new("RGB",(1080,1920),BG); d=ImageDraw.Draw(im)
    size=150
    while size>70:
        f=ImageFont.truetype(PB,size)
        if all(width(d,parts(l),f)<=900 for l in lines): break
        size-=4
    f=ImageFont.truetype(PB,size); lh=int(size*1.25)
    total=lh*len(lines); y0=960-total//2-40
    k=ImageFont.truetype(PK,54); kw=d.textlength(kicker,font=k)
    if ANCIEN:
        d.rounded_rectangle((540-kw/2-36,y0-170,540+kw/2+36,y0-70),radius=50,outline=GR,width=5)
    else:                                            # étiquette « tampon » rouge, légèrement penchée
        d.rectangle((540-kw/2-36,y0-170,540+kw/2+36,y0-70),outline=GR,width=6)
    d.text((540-kw/2,y0-150 if not ANCIEN else y0-160),kicker,font=k,fill=GR)
    for i,l in enumerate(lines): line(d,parts(l),f,y0+i*lh)
    yb=y0+total+40
    d.rounded_rectangle((440,yb,640,yb+12),radius=6,fill=GR)
    if sub:
        s=ImageFont.truetype(IN,58); sw=d.textlength(sub,font=s); d.text((540-sw/2,yb+60),sub,font=s,fill=SUBC)
    if not ANCIEN:
        t=ImageFont.truetype(PK,34); d.text((90,175),"DOSSIER CONFIDENTIEL",font=t,fill=FG)
    b=ImageFont.truetype(PB if ANCIEN else IN,46); bw=d.textlength("@mode.parano",font=b); d.text((540-bw/2,1500),"@mode.parano",font=b,fill=BRC)
    out=os.path.join(dossier,"miniature.jpg"); im.save(out,quality=92); print(out,os.path.getsize(out)//1024,"Ko")
if __name__=="__main__":
    a=[x for x in sys.argv if x!="--ancien"]; main(a[1],a[2],[x for x in a[3:5]],a[5] if len(a)>5 else None)
