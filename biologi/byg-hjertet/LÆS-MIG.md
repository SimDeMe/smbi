# Byg hjertet og kredsløbet

`biologi/byg-hjertet/`: eleven sætter fagord på hjertet i snit, på det
dobbelte kredsløb og på alveolen med en lup ind på væggen mellem luft og blod.
Siden bruger den fælles motor i `/byg-motor/` (se `byg-cellen/LÆS-MIG.md`).

## Bestillingen

1. **Pointen i én sætning.** Hjertet er to pumper side om side, og blodet
   kommer gennem det to gange på én tur: én gang til lungerne for at få ilt og
   én gang ud i kroppen for at aflevere den.
2. **Hvad den afløser.** Hjertet og alveolen i «Byg figurer i biologi»
   (`byg-biologi.html`, som nu kun sender gamle links videre).
3. **Naboerne.** `byg-organsystemerne.html` har kredsløbet og åndedrættet som
   oversigt på hele kroppen. Her går vi i dybden.
4. **Figurerne.** Tre faner, 2–4 lag hver, 26 pladser i alt. Hjertet og kredsløbet slutter med en rejse.

| Fane | Lag | Fagord | Ord i overskud |
|:--|:--|:--|:--|
| Hjertet `#hjerte` | Fire hulrum og en væg | højre/venstre forkammer, højre/venstre hjertekammer, skillevæg | |
| | Karrene ind og ud | hulvener, lungearterie, lungevener, aorta | kranspulsåre |
| | Klapperne holder retningen | sejlklapper, lommeklapper, senetråde | |
| | Send blodet gennem hjertet | rejse: træk et blodlegeme fra hulvenen ud i aorta | |
| Kredsløbet `#kredsloeb` | To kredsløb | lungekredsløbet, det store kredsløb | |
| | Tre slags kar | arterie, kapillærnet, vene | lymfekar |
| | Hvor er ilten? | iltfattigt blod (på lungearterien), iltrigt blod (på lungevenerne) | |
| | Følg et blodlegeme | rejse: træk et blodlegeme én tur rundt | |
| Alveolen `#alveole` | Luften møder blodet | bronkiole, alveole, kapillær | |
| | Gasudvekslingen | O₂ til blodet, CO₂ til luften, rødt blodlegeme, tynd væg | hvidt blodlegeme |

De typiske elevfejl, som fejlteksterne tager fat i:

- **Højre og venstre byttet om.** Hjertet ses forfra, så højre side står til
  venstre. Fejlteksten siger det, og tykkelsen af kammervæggen er et ekstra spor.
- **«Arterier fører iltrigt blod.»** Lag 3 i kredsløbet sætter *iltfattigt
  blod* på lungearterien og *iltrigt blod* på lungevenerne. Arterie/vene handler
  om retningen i forhold til hjertet.
- **Sejlklap og lommeklap.** Placeringen (mellem forkammer og kammer / ved
  udgangen til en arterie) er selve pointen.

## Rejserne (sidste lag)

Det sidste lag i hjertet og i kredsløbet er en rejse (`/byg-motor/rejse.js`):
eleven trækker et blodlegeme ad karrene. Forkerte veje stopper med en
forklaring, og cellen glider tilbage:

- **gennem skillevæggen** (begge figurer): de to sider er adskilt;
- **baglæns gennem en klap** (hjertet): sejl- eller lommeklappen lukker og
  vises som et rødt kryds; i kredsløbet, hvor klapperne ikke er tegnet,
  forklares det med ord;
- **ud ad en hulvene** og **tilbage i kapillærerne**.

Cellen viser iltmætningen (ca. 75 % i iltfattigt og ca. 98 % i iltrigt blod, i hvile) og
skifter farve fra blå til rød. I kredsløbet sker det, mens eleven trækker
cellen gennem lungekapillærerne, med små O₂ og CO₂, der går ind og ud; i
kroppens væv omvendt. I hjertet er lungen ikke tegnet: cellen forsvinder ud
ad lungearterien (begge grene er rigtige) og kommer igen i lungevenen.
Pointen er, at mætningen ikke ændrer sig inde i hjertet.

## Filerne

| Fil | Indhold |
|:--|:--|
| `../byg-hjertet.html` | siden |
| `figurer.js` | `FIGURER`, `ORD` og nøglen `byg-hjertet.v1` |
| `ordliste.js` | fagordene og forklaringerne (højst 200 tegn) |
| `tegning.js` | farver, gradienter, blodkar som rør (`vene`, `arterie`), strømpile, røde blodlegemer |
| `fig-hjertet.js` | hjertets fagord, pladser og rejse (med 3D-punkter i `rum`) og SVG-tegningen, der er reserve |
| `hjerte.glb` | 3D-hjertet: væg, hulrum, kar, kranspulsårer og snitflade |
| `hjerte-3d.js` | three.js: indlæsning, lys, farver, kamera og de bevægelige klapper |
| `hjerte-visning.js`, `hjerte-3d.css` | kobler 3D-hjertet på Byg-motoren uden at ændre den |
| `blender/hjerte.py` | bygger `hjerte.glb` fra bunden |
| `browser-test.mjs` | test af 3D-visningen og reserven |
| `fig-kredsloeb.js` | skemaet med lunger, hjerte og kroppens væv |
| `fig-alveolen.js` | klasen af alveoler og luppen |

Selvtest: `node byg-motor/selvtest.mjs biologi/byg-hjertet/` (hele opgaven) og
`node biologi/byg-hjertet/browser-test.mjs` (3D: peger hver prik på sin egen del i alle
vinkler, drejning, klapper, faner og reserven uden 3D).

## Hjertet i 3D

Et lærred med three.js (samme lokale kopi som cellerne, `../celle-3d/vendor`) ligger
bag figurens SVG. Fagord, pladser, hint og blodlegeme er stadig motorens;
`hjerte-visning.js` projicerer blot de punkter i `fig-hjertet.js`, der har
`rum: [x, y, z]`, til figuren i den aktuelle vinkel. Enheden er figurens (x og y som i
tegningen, z mod beskueren, snitfladen er z = 0).

- **Farver:** delene er blege, til ordet sidder, og får så blodets farve. Muskelen har altid farve.
- **Prikkerne til hulrummene** sidder lige inden for snittets åbning (z ≈ −10), ikke på
  bagvæggen. Ellers gemmer de sig bag væggen, når hjertet drejes.
- **Klapperne** regnes ud i `hjerte-3d.js` og kan bevæge sig: `aaben` går fra 0 til 1.
  I ro er hjertet i fyldning (sejl åbne, lomme lukkede). Veje med `pumpeslag: true`
  og forsøg på at gå baglæns gennem en sejlklap lukker sejlklapperne og åbner lommeklapperne.
- **Reserve:** uden WebGL, uden `hjerte.glb` eller ved tabt WebGL vises SVG-tegningen
  med sine egne `maal`, `x`, `y` og `sti`.

Modellen er et sæt afstandsfelter (ellipsoider og rør, der flyder sammen), som OpenVDB i
Blender gør til flader. De deles skarpt i fagord og skæres over med snitfladen, så væg,
hulrum og kar altid hænger sammen. Mål på hulrum, kar og klapringe står øverst i scriptet;
klapringene (`TRIK`, `MITR`) skal passe med `SEJL` i `hjerte-3d.js`. Byg den igen med:

```bash
B=/Applications/Blender.app/Contents/MacOS/Blender; D=~/Pictures/Blender/hjerte
$B -b --factory-startup --python biologi/byg-hjertet/blender/hjerte.py -- $D 3   # ca. 1½ min; 4 er en hurtig kladde
cd $D && npx @gltf-transform/cli@4.5.1 optimize hjerte-raa.glb hjerte.glb --compress meshopt --join false \
  --flatten false --instance false --palette false --texture-compress webp --simplify-error 0.0006 --simplify-lock-border true
```

og kopiér `hjerte.glb` hertil. Scriptet gemmer også `Hjerte.blend`.

## Tegningen (kredsløbet, alveolen og hjertets reserve)

- Farverne er faste: klar rød for iltrigt og klar blå for iltfattigt blod (kar
  og hulrum i samme flade farve), en lys rosa hjertevæg og cremefarvede klapper.
  Ingen kar må blive brunlige.
- Hjertet (`fig-hjertet.js`) er bygget, så rør og kamre hænger sammen:
  hvert hulrum har kanaler gennem væggen med præcis samme midterlinje og
  bredde som karret udenfor; kanalerne klippes af hjertets kant, og karrene
  tegnes *bag* væggen. Hulrum, kanaler og rør deler én indre skygge
  (SVG-filteret `hj-indre`), som følger den samlede form, så der ingen kant
  er, hvor de mødes. Forkammer og kammer på samme side er ét hulrum, klippet i
  to ved klapringen (stiplet linje). Rækkefølgen i `dele` er dybden, og et ord
  kan have flere dele (fx lungearteriens gren bag aorta og stammen foran den).
- Fagordene i lag 3 er de danske lærebogsord (lex.dk, sundhed.dk):
  sejlklapper (AV-klapper), lommeklapper (semilunærklapper), senetråde.
  Synonymerne står i forklaringerne.
- I lag 2 og 3 af kredsløbet tegner dele oven i det, der allerede står (fx
  aortas lodrette stykke), så netop det stykke står gråt, til ordet sidder.
- Hvert kar har små pile i strømretningen. De står på karrets egen del, så de
  først kommer frem, når karret gør.

## Forenklinger (står også på siden)

- Hjertet: alle hulrum og klapper ligger i samme snit, og karrene er trukket lidt fra
  hinanden. Modellen er bygget til opgaven, ikke efter en scanning. I reserven
  er lungevenerne fra højre lunge og kranspulsårerne ikke tegnet.
- Kredsløbet: kroppens organer er samlet i ét kapillærnet.
- Alveolen: luppen er ikke i målestok. Barrieren er under 1 µm, et rødt
  blodlegeme ca. 7 µm.

## Idéer, der ikke er lavet

- Hjertets cyklus som trinfigur: systole/diastole, hvilke klapper der er
  åbne, og hvor blodet er.
- Lungerne som organ (luftrør, bronkier, lungehinder, mellemgulv) mellem
  kredsløbet og alveolen.
