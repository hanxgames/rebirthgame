#!/usr/bin/env python3
"""Ana sayfanın 2.4.0 görüntüleri (yeni haritalar + sinematik film).
  python tools/varlik_v3.py [harita] [kare] [masa] [film] [hero]     (bayrak yoksa hepsi)
Girdiler: C:/gd/film/kare/<sahne>/NNNN.png (film kareleri, art/tanitim/film_240) · C:/x/play240/kare (mağaza çekimleri)
          C:/x/site/harita_tarsel_*.png (oyun deposu tests/site_harita.tscn) · <oyun>/assets/map/kagit.webp
Çıktı: assets/film/*.mp4|jpg, assets/film/masa/{g,k}/NNN.webp (kaydırmalı sahne), assets/kare/*.webp, assets/img/map/tarsel_*.webp"""
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OYUN, KARE, MAG = "C:/gd/rebirth", "C:/gd/film/kare", "C:/x/play240/kare"
A = os.path.join(KOK, "assets")
IS = sys.argv[1:] or ["harita", "kare", "masa", "film", "hero"]


def d(*p):
    y = os.path.join(A, *p)
    os.makedirs(y, exist_ok=True)
    return y


def ff(*a):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *map(str, a)], check=True)


def webp(im, yol, w, q):
    if im.width > w:
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.convert("RGB").save(yol, quality=q, method=6)


def harita():
    m = d("img", "map")
    for ad in ("gun", "gece"):
        im = Image.open(f"C:/x/site/harita_tarsel_{ad}.png")
        webp(im, f"{m}/tarsel_{ad}_v3.webp", 2100, 78)
        webp(im, f"{m}/tarsel_{ad}_v3k.webp", 1100, 74)
    k = Image.open(f"{OYUN}/assets/map/kagit.webp").convert("RGB")
    ic = k.crop((300, 200, 2700, 1800))        # çerçevenin içi = dünya (240×160)
    webp(ic, f"{m}/tarsel_kagit_v3.webp", 2100, 78)
    webp(ic, f"{m}/tarsel_kagit_v3k.webp", 1100, 74)
    webp(k, os.path.join(d("kare"), "kagit.webp"), 1400, 78)


ORTAK = {"tarsel": "n_tarsel", "kesra": "n_kesra", "varzan": "n_varzan", "halvarya": "n_halvarya", "saranis": "n_saranis",
         "ucak": "n_ucak", "gece": "n_gece", "volkan": "k_volkan", "gunbatimi": "k_gunbatimi"}
DILLI = {"sefer": "k_sefer", "meclis": "meclis", "golge": "gc", "insa": "k_oyun_insa", "emir": "k_oyun_hareket", "hedef": "k_oyun_hedef",
         "politika": "k_oyun_politika", "gazete": "k_oyun_gazete", "olay": "k_oyun_olay", "konvoy": "k_oyun_konvoy"}


def kare():
    o = d("kare")
    isler = [(f"{MAG}/{v}.png", k) for k, v in ORTAK.items()] + [(f"{MAG}/{l}/{v}.png", f"{k}_{l}") for k, v in DILLI.items() for l in ("tr", "en")]

    def yap(i):
        im = Image.open(i[0])
        webp(im, f"{o}/{i[1]}.webp", 1920, 78)
        webp(im, f"{o}/{i[1]}_k.webp", 760, 74)
    with ThreadPoolExecutor(6) as h:
        list(h.map(yap, isler))


def masa():
    """kâğıt haritadan şehre: geniş ekran 100 kare, telefon (dikey kırpım) 50 kare"""
    g, k = d("film", "masa", "g"), d("film", "masa", "k")

    def yap(i):
        im = Image.open(f"{KARE}/masa/{100 + i * 2:04d}.png").convert("RGB")
        webp(im, f"{g}/{i:03d}.webp", 1440, 58)
        if i % 2 == 0:
            s = 700
            x = 560
            webp(im.crop((x, 0, x + s, 816)), f"{k}/{i // 2:03d}.webp", 700, 52)
    with ThreadPoolExecutor(8) as h:
        list(h.map(yap, range(0, 120)))


KLIP = {"insa": (1, 194, 1280, 25), "hava": (1, 125, 1280, 26), "filo": (1, 101, 1280, 26), "surdeki": (1, 209, 1600, 28), "oylama": (1, 119, 1280, 26),
        "konsey": (1, 119, 1280, 26), "kursu": (1, 89, 1280, 26), "konvoy": (1, 101, 1280, 26), "kesra": (1, 79, 1280, 26), "varzan": (1, 79, 1280, 26),
        "halvarya": (1, 79, 1280, 26), "saranis": (1, 79, 1280, 26), "aldorya": (1, 200, 1600, 27)}
# video başlamadan görünen kare
POSTER = {"insa": 150, "hava": 70, "filo": 70, "surdeki": 150, "oylama": 90, "konsey": 96}
NEFES = {"kesra", "varzan", "halvarya", "saranis", "aldorya"}     # kısa kamera kayması: ileri-geri döngü (atlama görünmez)


def film():
    o = d("film")

    def yap(ad):
        a, b, w, crf = KLIP[ad]
        n = b - a + 1
        vf = f"scale={w}:-2:flags=lanczos,format=yuv420p"
        if ad in NEFES:
            vf = f"split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1,{vf}"
        ff("-framerate", 30, "-start_number", a, "-i", f"{KARE}/{ad}/%04d.png", "-frames:v", n * (2 if ad in NEFES else 1), "-filter_complex" if ad in NEFES else "-vf", vf,
           "-an", "-c:v", "libx264", "-preset", "slow", "-crf", crf, "-movflags", "+faststart", f"{o}/{ad}.mp4")
        im = Image.open(f"{KARE}/{ad}/{POSTER.get(ad, a + n // 2):04d}.png")
        webp(im, f"{o}/{ad}.webp", w, 76)
    with ThreadPoolExecutor(4) as h:
        list(h.map(yap, KLIP))


HERO = [("aldorya", 1, 130), ("insa", 96, 194), ("filo", 1, 101), ("saranis", 1, 79), ("halvarya", 1, 79)]


def hero():
    """beş sahne, 0,8 sn geçişli, başa dikişsiz dönen döngü"""
    o, F = d("film"), 0.8
    gir, flt = [], []
    for i, (ad, a, b) in enumerate(HERO + [HERO[0]]):
        n = (b - a + 1) if i < len(HERO) else int(F * 30)
        gir += ["-framerate", 30, "-start_number", a, "-t", n / 30, "-i", f"{KARE}/{ad}/%04d.png"]
        flt.append(f"[{i}:v]format=yuv420p,setsar=1,fps=30,settb=1/30[v{i}]")
    # ilk sahne F sn sonrasından başlar, sonda aynı F sn'ye çözülür
    flt[0] = f"[0:v]trim=start={F},setpts=PTS-STARTPTS,format=yuv420p,setsar=1,fps=30,settb=1/30[v0]"
    acc, off = "v0", (HERO[0][2] - HERO[0][1] + 1) / 30 - F
    for i in range(1, len(HERO) + 1):
        off -= F
        flt.append(f"[{acc}][v{i}]xfade=transition=fade:duration={F}:offset={off:.3f}[x{i}]")
        acc = f"x{i}"
        n = (HERO[i][2] - HERO[i][1] + 1) if i < len(HERO) else int(F * 30)
        off += n / 30
    ara = f"{o}/_hero.mkv"
    ff(*gir, "-filter_complex", ";".join(flt), "-map", f"[{acc}]", "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", 12, ara)
    ff("-i", ara, "-vf", "scale=1760:-2:flags=lanczos,format=yuv420p", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", 27, "-movflags", "+faststart", f"{o}/hero.mp4")
    ff("-i", ara, "-vf", "crop=760:816:(iw-760)/2:0,scale=720:-2:flags=lanczos,format=yuv420p", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", 29, "-movflags", "+faststart", f"{o}/hero_m.mp4")
    im = Image.open(f"{KARE}/aldorya/0025.png")
    webp(im, f"{o}/hero.webp", 1760, 74)
    webp(im.crop((580, 0, 1340, 816)), f"{o}/hero_m.webp", 720, 70)
    os.remove(ara)


for ad in IS:
    globals()[ad]()
    print(ad, "tamam", flush=True)
