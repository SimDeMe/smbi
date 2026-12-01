#!/usr/bin/env python3
"""Tegner skitserne (figur 1 og 2) i kapitlet Vandbalancen og sætter dem ind i vandbalancen.html.

Scriptet erstatter de to første <svg viewBox…> i kapitlet, så det kan køres igen efter rettelser:
    python3 geografibogen/billeder/byg_vandbalance_skitser.py
Tilfældige korn og prikker bruger et fast frø, så tegningen bliver den samme hver gang.
"""
import random, re, sys
from pathlib import Path

FIL = Path("/home/simon/smbi/geografibogen/vandbalancen.html")
BLAEK, DAEMP, BLAA, MBLAA, ORANGE, GROEN = "#172b2b", "#4f6667", "#0e86c8", "#1a5f9e", "#e59a00", "#3f8f22"
rnd = random.Random(7)


def tekst(x, y, s, size=16, w=700, fill=BLAEK, anchor="start", halo=True):
    h = ' stroke="#fff" stroke-width="5" stroke-linejoin="round" paint-order="stroke"' if halo else ""
    return (f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{w}" fill="{fill}" '
            f'text-anchor="{anchor}"{h}>{s}</text>')


# ------------------------------------------------------------------ figur 1
def figur1():
    W, H = 900, 540
    TOP = "M-10 210 L640 210 C668 210 676 318 708 318 L812 318 C842 318 852 236 910 232"
    GRUND = TOP + " L910 550 L-10 550 Z"
    VS = "M-10 368 C260 368 520 356 700 301 L816 301 C850 298 875 292 910 290"   # grundvandsspejl
    GV = VS + " L910 550 L-10 550 Z"
    o = [f'<svg viewBox="0 0 {W} {H}" role="img" aria-labelledby="fig1-titel">',
         '<title id="fig1-titel">Snit gennem en dansk mark ned til grundvandet. Regn falder fra en sky. '
         'Solen får vand til at fordampe fra kornet og jorden. Under marken ligger rodzonen med rødder og jordvand. '
         'Overskuddet siver ned gennem jorden til grundvandsspejlet. Under det er jorden fyldt med grundvand, '
         'som langsomt strømmer mod en å. Et drænrør under marken leder vand direkte ud i åen.</title>',
         '<defs>'
         '<marker id="sp1" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto">'
         '<path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker>'
         '<linearGradient id="himmel1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe8f7"/>'
         '<stop offset="1" stop-color="#f1f8fc"/></linearGradient>'
         '<linearGradient id="gv1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8cc4e6"/>'
         '<stop offset="1" stop-color="#5fa7d6"/></linearGradient>'
         f'<clipPath id="grund1"><path d="{GRUND}"/></clipPath>'
         '</defs>',
         f'<rect width="{W}" height="{H}" fill="url(#himmel1)"/>']
    # Bakker og gård i baggrunden
    o.append('<path d="M-10 212 C80 178 170 186 260 196 C360 176 470 170 560 190 C640 178 760 180 910 200 L910 240 L-10 240 Z" fill="#cfe3bd"/>')
    o.append('<g transform="translate(724 196) scale(.8)"><rect x="0" y="8" width="34" height="18" fill="#fff" stroke="#8a9a9b"/>'
             '<path d="M-4 9 L17 -6 L38 9 Z" fill="#c0392b" stroke="#8a4a40"/><rect x="40" y="13" width="22" height="13" fill="#e9e2d2" stroke="#8a9a9b"/></g>')
    # Å (vandet tegnes før jorden, så jorden dækker bunden)
    o.append('<rect x="660" y="300" width="200" height="40" fill="#5fa7d6"/>')
    o.append('<path d="M694 300 L826 300" stroke="#cfe8f7" stroke-width="2"/>')
    # Jord, rodzone, grundvand
    o.append('<g clip-path="url(#grund1)">')
    o.append(f'<rect width="{W}" height="{H}" fill="#e8d6ad"/>')
    for _ in range(230):  # sandkorn i den umættede zone
        x, y = rnd.uniform(0, W), rnd.uniform(280, 540)
        o.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{rnd.uniform(1.5, 3):.1f}" fill="#c9b07a"/>')
    o.append(f'<path d="{TOP}" fill="none" stroke="#8a6436" stroke-width="136"/>')  # rodzone ca. 68 px
    for _ in range(320):
        x, y = rnd.uniform(0, 640), rnd.uniform(216, 276)
        o.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{rnd.uniform(1.5, 3.2):.1f}" fill="#6e4d27"/>')
    for _ in range(110):  # jordvand
        x, y = rnd.uniform(0, 640), rnd.uniform(216, 276)
        o.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="2.6" fill="#7fc2ec"/>')
    o.append(f'<path d="{GV}" fill="url(#gv1)"/>')
    for _ in range(260):
        x, y = rnd.uniform(0, W), rnd.uniform(300, 540)
        o.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{rnd.uniform(1.5, 3):.1f}" fill="#4b8fbf" opacity=".55"/>')
    o.append('</g>')
    o.append(f'<path d="{VS}" fill="none" stroke="{MBLAA}" stroke-width="2.5" stroke-dasharray="9 6"/>')
    # Græs langs overfladen
    o.append(f'<path d="{TOP}" fill="none" stroke="#5fb030" stroke-width="7" clip-path="url(#grund1)"/>')
    # Græstotter til venstre
    for x in range(14, 280, 22):
        o.append(f'<path d="M{x} 210 l-4 -12 M{x} 210 l1 -15 M{x} 210 l6 -11" stroke="{GROEN}" stroke-width="2" fill="none"/>')
    # Korn med rødder
    for x in range(300, 628, 16):
        h = rnd.uniform(46, 56)
        o.append(f'<path d="M{x} 210 Q{x + 2} {210 - h / 2:.0f} {x + 1} {210 - h:.0f}" stroke="{GROEN}" stroke-width="2.5" fill="none"/>')
        o.append(f'<path d="M{x} {210 - h * .35:.0f} q-12 -6 -16 -18 M{x + 1} {210 - h * .55:.0f} q11 -4 15 -16" stroke="#5fb030" stroke-width="2.5" fill="none"/>')
        o.append(f'<ellipse cx="{x + 1}" cy="{210 - h - 8:.0f}" rx="3.6" ry="10" fill="#c9b54a" stroke="#8a7a20" stroke-width="1"/>')
        if x % 32 == 12:
            o.append(f'<path d="M{x} 212 q-6 22 -12 48 M{x} 212 q2 26 0 54 M{x} 212 q8 20 14 44 M{x - 4} 232 l-9 10 M{x + 6} 236 l9 8" '
                     f'stroke="#f3e6c4" stroke-width="1.6" fill="none" opacity=".9"/>')
    # Træ på den anden bred
    o.append('<path d="M872 236 L872 196" stroke="#6e4d27" stroke-width="6"/><circle cx="872" cy="182" r="22" fill="#4f9a2a" stroke="#2f6a1a" stroke-width="2"/>')
    # Drænrør
    o.append('<path d="M330 282 L686 282" stroke="#4f6667" stroke-width="11" stroke-linecap="butt"/>')
    o.append('<path d="M330 282 L686 282" stroke="#cfd8d8" stroke-width="6"/>')
    o.append('<path d="M330 282 L686 282" stroke="#7fc2ec" stroke-width="3" stroke-dasharray="10 8"/>')
    o.append('<path d="M688 282 q8 3 9 17" stroke="#5fa7d6" stroke-width="4" fill="none" stroke-linecap="round"/>')
    for x in (360, 430, 500, 570):
        o.append(f'<path d="M{x} 260 L{x} 272" stroke="{MBLAA}" stroke-width="3" marker-end="url(#sp1)"/>')
    # Sky, regn og sol
    o.append('<g fill="#e9eef1" stroke="#8a9a9b" stroke-width="2"><ellipse cx="130" cy="64" rx="54" ry="30"/>'
             '<ellipse cx="190" cy="48" rx="56" ry="38"/><ellipse cx="250" cy="66" rx="48" ry="28"/></g>'
             '<rect x="90" y="64" width="200" height="30" fill="#e9eef1"/><path d="M80 94 L300 94" stroke="#8a9a9b" stroke-width="2"/>')
    for i, x in enumerate(range(104, 290, 20)):
        y0 = 104 + (i % 3) * 12
        o.append(f'<line x1="{x}" y1="{y0}" x2="{x - 7}" y2="{y0 + 26}" stroke="{BLAA}" stroke-width="3" stroke-linecap="round"/>')
        o.append(f'<line x1="{x - 12}" y1="{y0 + 44}" x2="{x - 19}" y2="{y0 + 70}" stroke="{BLAA}" stroke-width="3" stroke-linecap="round"/>')
    o.append('<g stroke="#e59a00" stroke-width="3" stroke-linecap="round">'
             + "".join(f'<line x1="{800 + 40 * c:.0f}" y1="{62 + 40 * s:.0f}" x2="{800 + 52 * c:.0f}" y2="{62 + 52 * s:.0f}"/>'
                       for c, s in ((1, 0), (.71, .71), (0, 1), (-.71, .71), (-1, 0), (-.71, -.71), (0, -1), (.71, -.71)))
             + '</g><circle cx="800" cy="62" r="30" fill="#ffb300" stroke="#e59a00" stroke-width="2"/>')
    # Fordampning: bølgede pile op
    for x, y0, y1 in ((380, 148, 72), (460, 146, 70), (540, 148, 72), (632, 200, 134)):
        o.append(f'<path d="M{x} {y0} q-9 -{(y0 - y1) / 4:.0f} 0 -{(y0 - y1) / 2:.0f} q9 -{(y0 - y1) / 4:.0f} 0 -{(y0 - y1) / 2:.0f}" '
                 f'stroke="{ORANGE}" stroke-width="4" fill="none" stroke-linecap="round" marker-end="url(#sp1)"/>')
    # Overskud siver ned
    for x in (150, 230):
        o.append(f'<path d="M{x} 286 L{x} 356" stroke="{MBLAA}" stroke-width="4.5" marker-end="url(#sp1)"/>')
    # Grundvandet strømmer mod åen
    for d in ("M220 460 C400 456 580 420 700 318", "M400 512 C560 500 700 450 762 318"):
        o.append(f'<path d="{d}" stroke="#123f6a" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round" fill="none" marker-end="url(#sp1)"/>')
    # Tekster
    o += [tekst(300, 112, "Nedbør", 19, 800, MBLAA),
          tekst(600, 92, "Fordampning", 19, 800, "#a86d00"),
          tekst(600, 113, "fra planter og jord", 15, 500, "#a86d00"),
          tekst(16, 238, "Rodzone", 18, 800, "#fff", halo=False),
          tekst(16, 259, "rødder og jordvand", 15, 500, "#fff", halo=False),
          tekst(246, 328, "Overskud siver ned", 16, 800, MBLAA),
          tekst(470, 307, "Dræn", 16, 800, BLAEK),
          tekst(16, 360, "Grundvandsspejl", 15, 700, MBLAA),
          tekst(16, 408, "Grundvand", 18, 800, "#fff", halo=False),
          tekst(16, 428, "jorden er fyldt med vand", 15, 500, "#fff", halo=False),
          tekst(16, 500, "Grundvandet strømmer", 15, 700, "#fff", halo=False),
          tekst(16, 519, "langsomt mod åen", 15, 700, "#fff", halo=False),
          tekst(760, 290, "Å", 19, 800, MBLAA)]
    o.append('</svg>')
    return "\n      ".join(o)


# ------------------------------------------------------------------ figur 2
def figur2():
    W, H = 680, 340
    BUND, PX = 262, 1.1          # 1 mm = 1,1 px på vandsøjlerne
    TOPJ = 82                    # toppen af jordprøverne (samme dybde)
    o = [f'<svg viewBox="0 0 {W} {H}" role="img" aria-labelledby="fig2-titel">',
         '<title id="fig2-titel">To jordprøver med samme dybde. Sandjorden har store korn og store huller. '
         'Ved siden af viser en vandsøjle, at den kan holde under 100 millimeter vand, som planterne kan bruge. '
         'Lerjorden har små korn og mange små huller. Dens vandsøjle viser 150 millimeter eller mere.</title>',
         f'<rect width="{W}" height="{H}" fill="#fff"/>',
         '<clipPath id="sand2"><rect x="40" y="82" width="150" height="180"/></clipPath>'
         '<clipPath id="ler2"><rect x="370" y="82" width="150" height="180"/></clipPath>']
    SX, LX = 40, 370   # venstre kant af prøverne
    o.append(f'<rect x="{SX}" y="82" width="150" height="180" fill="#fbf3dc"/><g clip-path="url(#sand2)">')
    for r in range(8):
        for c in range(7):
            x = SX + c * 23 + (11 if r % 2 else 0) + rnd.uniform(-3, 3)
            y = 92 + r * 23 + rnd.uniform(-3, 3)
            o.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{rnd.uniform(8.5, 10.5):.1f}" fill="#e3c98a" stroke="#b8975a" stroke-width="1.2"/>')
    o.append(f'</g><rect x="{SX}" y="82" width="150" height="180" fill="none" stroke="#172b2b" stroke-width="2"/>')
    o.append(f'<rect x="{LX}" y="82" width="150" height="180" fill="#efe4d2"/><g clip-path="url(#ler2)">')
    for r in range(36):
        for c in range(31):
            o.append(f'<circle cx="{LX + 2 + c * 5 + (2.5 if r % 2 else 0):.1f}" cy="{84 + r * 5}" r="2" fill="#a9825a"/>')
    o.append(f'</g><rect x="{LX}" y="82" width="150" height="180" fill="none" stroke="#172b2b" stroke-width="2"/>')
    # Hjælpelinjer for 100 og 150 mm
    for mm in (100, 150):
        y = BUND - mm * PX
        for x1, x2 in ((214, 362), (528, 626)):
            o.append(f'<line x1="{x1}" y1="{y:.0f}" x2="{x2}" y2="{y:.0f}" stroke="{DAEMP}" stroke-width="1.2" stroke-dasharray="4 5"/>')
        o.append(tekst(632, y + 4, f"{mm} mm", 13, 600, DAEMP, halo=False))
    # Vandsøjler
    for x, mm, txt in ((222, 85, "under 100 mm"), (552, 160, "150 mm eller mere")):
        top = BUND - mm * PX
        o.append(f'<rect x="{x}" y="{top - 6:.0f}" width="48" height="{BUND - top + 6:.0f}" fill="#fff" stroke="#8a9a9b" stroke-width="1.5"/>')
        o.append(f'<rect x="{x + 1.5}" y="{top:.0f}" width="45" height="{BUND - top:.0f}" fill="#7fb6dc"/>')
        o.append(f'<path d="M{x + 1.5} {top:.0f} h45" stroke="{MBLAA}" stroke-width="2"/>')
        o.append(tekst(x + 24, top - 14, txt, 14, 800, MBLAA, "middle"))
    o.append(f'<line x1="40" y1="{BUND}" x2="{W - 30}" y2="{BUND}" stroke="{BLAEK}" stroke-width="2"/>')
    o += [tekst(115, 290, "Sandjord", 18, 800, anchor="middle", halo=False),
          tekst(115, 310, "store korn, store huller", 14, 500, DAEMP, "middle", halo=False),
          tekst(445, 290, "Lerjord", 18, 800, anchor="middle", halo=False),
          tekst(445, 310, "små korn, mange små huller", 14, 500, DAEMP, "middle", halo=False),
          tekst(115, 66, "Rodzonen", 14, 700, DAEMP, "middle", halo=False),
          tekst(445, 66, "Rodzonen", 14, 700, DAEMP, "middle", halo=False),
          tekst(246, 330, "vand til planterne", 12, 600, MBLAA, "middle", halo=False),
          tekst(576, 330, "vand til planterne", 12, 600, MBLAA, "middle", halo=False)]
    o.append('</svg>')
    return "\n      ".join(o)


html = FIL.read_text(encoding="utf-8")
svgs = list(re.finditer(r"<svg viewBox[\s\S]*?</svg>", html))
assert len(svgs) == 2
html = html[:svgs[0].start()] + figur1() + html[svgs[0].end():svgs[1].start()] + figur2() + html[svgs[1].end():]
# Figur 1 får fuld bredde
html = html.replace("<figure>\n    <svg viewBox=\"0 0 900 540\"", "<figure class=\"bred\">\n    <svg viewBox=\"0 0 900 540\"", 1)
FIL.write_text(html, encoding="utf-8")
print("ok", len(html))
