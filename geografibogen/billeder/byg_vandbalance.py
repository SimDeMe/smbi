#!/usr/bin/env python3
"""Tegner søjlediagrammerne til kapitlet «Vandbalancen» i Geografibogen.

Nedbør N og potentiel fordampning E (Makkink) måned for måned for Danmark:
  - gennemsnitsår: gennemsnit af DMI's landsværdier 2011–2025,
  - tørkeåret 2018: DMI's landsværdier.
Tallene er de samme som i øvelsen Øvelser/Geografi/vandbalancen/vandbalancen.qmd
(DMI's frie klimadata, hentet 14. oktober 2026, afrundet til hele mm).

Ren Python uden ekstra pakker. Kør:
    python3 geografibogen/billeder/byg_vandbalance.py
Skriver vandbalance-gennemsnit.svg og vandbalance-2018.svg ved siden af scriptet.
"""
from pathlib import Path

HER = Path(__file__).resolve().parent

MDR = ["Jan", "Feb", "Mar", "Apr", "Maj", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dec"]
DATA = {
    "gennemsnit": {
        "N": [72, 54, 41, 41, 49, 63, 79, 81, 80, 89, 65, 78],
        "E": [7, 14, 36, 68, 100, 112, 109, 89, 55, 25, 9, 4],
        "titel": "Gennemsnitsår i Danmark (2011–2025)",
    },
    "2018": {
        "N": [82, 25, 40, 54, 18, 24, 17, 101, 82, 47, 34, 72],
        "E": [6, 14, 26, 65, 131, 127, 142, 84, 53, 31, 9, 4],
        "titel": "Tørkeåret 2018 i Danmark",
    },
}
BLAA, ORANGE, BLAEK, DAEMPET, UNDERSKUD = "#0e86c8", "#e59a00", "#172b2b", "#4f6667", "#fbe3dc"

B, H = 720, 380                 # hele figuren
X0, X1, Y0, Y1 = 64, 704, 56, 300   # plotområdet (Y0 øverst, Y1 = 0 mm)
YMAX = 150


def y(mm):
    return Y1 - (Y1 - Y0) * mm / YMAX


def tegn(navn, d):
    bredde = (X1 - X0) / 12
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {B} {H}" '
         f'font-family="Archivo, Arial, sans-serif">',
         f'<rect width="{B}" height="{H}" fill="#fff"/>']
    # Lys rød baggrund i måneder, hvor E er større end N.
    for i in range(12):
        if d["E"][i] > d["N"][i]:
            s.append(f'<rect x="{X0 + i * bredde:.1f}" y="{Y0}" width="{bredde:.1f}" '
                     f'height="{Y1 - Y0}" fill="{UNDERSKUD}"/>')
    # Vandrette hjælpelinjer og y-akse.
    for mm in range(0, YMAX + 1, 25):
        s.append(f'<line x1="{X0}" y1="{y(mm):.1f}" x2="{X1}" y2="{y(mm):.1f}" '
                 f'stroke="{BLAEK}" stroke-opacity=".13"/>')
        s.append(f'<text x="{X0 - 8}" y="{y(mm) + 4:.1f}" text-anchor="end" font-size="13" '
                 f'fill="{DAEMPET}">{mm}</text>')
    s.append(f'<text transform="translate(18 {(Y0 + Y1) / 2}) rotate(-90)" text-anchor="middle" '
             f'font-size="13" fill="{DAEMPET}">mm pr. måned</text>')
    # Søjler.
    sb = bredde * 0.36
    for i in range(12):
        mid = X0 + (i + 0.5) * bredde
        for vaerdi, farve, dx in ((d["N"][i], BLAA, -sb), (d["E"][i], ORANGE, 0)):
            s.append(f'<rect x="{mid + dx:.1f}" y="{y(vaerdi):.1f}" width="{sb:.1f}" '
                     f'height="{Y1 - y(vaerdi):.1f}" fill="{farve}" stroke="{BLAEK}" stroke-width="1"/>')
        s.append(f'<text x="{mid:.1f}" y="{Y1 + 20}" text-anchor="middle" font-size="14" '
                 f'fill="{BLAEK}">{MDR[i]}</text>')
    s.append(f'<line x1="{X0}" y1="{Y1}" x2="{X1}" y2="{Y1}" stroke="{BLAEK}" stroke-width="1.5"/>')
    # Titel og signatur.
    s.append(f'<text x="{X0}" y="30" font-size="18" font-weight="800" fill="{BLAEK}">{d["titel"]}</text>')
    ly = H - 30
    lx = X0
    for farve, tekst, kant in ((BLAA, "Nedbør (N)", True), (ORANGE, "Potentiel fordampning (E)", True),
                               (UNDERSKUD, "Måneder hvor E er større end N", False)):
        k = f' stroke="{BLAEK}"' if kant else ""
        s.append(f'<rect x="{lx}" y="{ly - 12}" width="16" height="16" fill="{farve}"{k}/>')
        s.append(f'<text x="{lx + 22}" y="{ly + 1}" font-size="14" fill="{BLAEK}">{tekst}</text>')
        lx += 22 + len(tekst) * 7.6 + 26
    s.append("</svg>")
    ud = HER / f"vandbalance-{navn}.svg"
    ud.write_text("\n".join(s) + "\n", encoding="utf-8")
    print("skrev", ud.name, "N =", sum(d["N"]), "E =", sum(d["E"]))


for navn, d in DATA.items():
    tegn(navn, d)
