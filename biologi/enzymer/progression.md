# Enzymer: progression på biologi C, B og A (stx)

Opgjort 9. december 2026 ud fra læreplanens vejledning og de lærebøger, vi har
adgang til.

**Den korte udgave:** C handler om, *hvad* et enzym er, B om, *hvorfor* det
virker, som det gør, og A om *klassificering og regulering*.

## Læreplanens kernestof

Læreplanerne er fra 2017, vejledningen fra juni 2023.

| Niveau | Kernestof om enzymer |
|---|---|
| C | overordnet opbygning og funktion |
| B | opbygning, funktion og faktorer, der påvirker enzymaktiviteten |
| A | opbygning, funktion, enzymatiske hovedklasser og faktorer, der påvirker enzymaktiviteten |

Vejledningen nævner desuden:

- Eksperimenter med enzymer er teknisk overskuelige og egner sig til, at
  eleverne selv planlægger eller varierer dem, særligt på B og A (s. 15).
- På A indgår cofaktorernes roller i stofskiftet (ATP, NAD⁺, FAD, coenzym A),
  genregulering og proteiners binding af ligander (s. 13).
- Spektrofotometri med standardkurver er en eksperimentel metode på A
  (s. 13-14).

## Bøgerne

| Niveau | Bog | Enzymstoffet |
|---|---|---|
| C | Yubio C (2023) | s. 111-112, fordøjelse s. 113-115, tungmetaller s. 454-455 |
| C | Biologi i udvikling C | s. 19-21, fordøjelse s. 73-76 |
| B | Biologibogen | s. 82-87, del af fordøjelsen |
| B | Biologi i fokus (kun uddrag) | s. 73-80 |
| B | Biologi i udvikling B | intet enzymkapitel |
| A | Yubio A (2024) | kap. 16, s. 779-797; regulering s. 813 og kap. 20.6 |

Biologi i udvikling B bruger enzymer i andre sammenhænge (hormonsignaler, hiv,
ELISA, gensplejsning, mikrobiologi, fotosyntese og respiration), men forklarer
ikke igen, hvordan de virker.

## Begreb for begreb

C er Yubio C og Biologi i udvikling C samlet, A er Yubio A.

| Begreb | C | B: Biologibogen | B: Biologi i fokus | A |
|---|---|---|---|---|
| Protein, substrat, aktivt sted, specificitet | ja | ja | ja, + formændring ved binding | ja |
| Temperatur og pH | kurver, optimum, denaturering | ét kort punkt, ingen kurver, ordet «denaturering» bruges ikke | + forklaring med molekylbevægelse, tertiærstruktur og ionbindinger | + Q10, reversibel og irreversibel denaturering |
| Substrat- og enzymkoncentration | næsten intet (én sætning) | nej | kun enzymkoncentration | begge kurver og mætning |
| Aktiveringsenergi | nej | nej | ja, med figur | nævnes |
| Cofaktorer | kort i Biologi i udvikling C | kort: vitamin eller mineral | metalioner, prostetisk gruppe, coenzym | + apo- og holoenzym, NAD⁺, FAD, CoA |
| Hæmning | kun tungmetaller (Yubio C) | ikke som begreb | giftstoffer, medicin, konkurrence om det aktive center | kompetitiv, ikke-kompetitiv, irreversibel |
| Regulering | nej | pepsinogen aktiveres ved lav pH | produkthæmning | modulator, feedback, glykolysen, operon |
| Hovedklasser | nej | nej | nej | syv klasser |
| Anvendelse og perspektiv | fordøjelse, industri | fordøjelse, gensplejsning, kræft | industri, ølbrygning, medicin | sygdom (PKU), industri, ribozymer |

Michaelis-Menten, V<sub>max</sub> og K<sub>M</sub> indgår ikke i nogen af
bøgernes enzymafsnit eller i vejledningen.

## Hvad det betyder for undervisningen

- **C tager hul på B.** Temperatur og pH gennemgås allerede på C. B bør derfor
  løfte med forklaringen og med forsøg, eleverne selv planlægger eller varierer.
- **B-grundlaget er tyndt.** Biologibogen ligger reelt på C-niveau, og Biologi i
  udvikling B har intet enzymkapitel. Supplér med Biologi i fokus s. 73-80 eller
  Yubio A afsnit 16.1-16.3.
- **A er mere end hovedklasserne.** Dybden kommer også fra cofaktorer i
  stofskiftet, genregulering og proteiners binding af ligander.

## Farveregel i simuleringen (C, B og A)

Farven viser, **hvilket stof eller hvilken byggesten** det er, og den skifter
ikke i reaktionen. Det er bindingen, der kommer eller går. De to stoffer i
reaktionsfiguren har hver sin farve (blå og gul), så man ser, at det er to
forskellige stoffer. Farverne står i `STOF` i `reaktion.js`. Hæmmeren på B er
turkis og har en anden top end substratet (`HAEMMER` i `reaktion.js`): den
passer i lommen, men er ét stykke og kan ikke spaltes. Cofaktorerne er
lysbrune (`STOF.cofaktor`) og skifter heller ikke farve.

## Koncentrationsfanen på B

`model-konc.js` regner de optagne aktive steder ud af antallet af enzymer og
substratmolekyler i udsnittet (bundne molekyler er ikke frie). Derfor kan
substratet være begrænsende, når der er mange enzymer og lidt substrat. Det
koster, at to kurver med forskellig enzymmængde ligger tættere end dobbelt så
højt ved meget lidt substrat. I et rigtigt reagensglas er der langt flere
substratmolekyler end enzymer, og dér er hastigheden proportional med
enzymmængden. Det står i fanens modeltekst.

## Hæmningsfanen på B

Afgrænsningen følger Biologi i fokus (giftstoffer, medicin, konkurrence om det
aktive sted): to slags hæmmere, og begge sidder i det aktive sted.

- **Konkurrerende:** hæmmeren ligner substratet, passer i lommen og slipper
  igen. Substrat og hæmmer kæmper om de samme steder, så mere substrat vinder
  pladserne tilbage, og kurven nærmer sig samme loft som uden hæmmer. Eksempel:
  statiner.
- **Varig (irreversibel):** hæmmeren binder sig fast med en kemisk binding og
  slipper aldrig. Enzymet er slukket for altid, så loftet falder, og mere
  substrat hjælper ikke. Eksempler: nervegas, penicillin og acetylsalicylsyre.

Eleven skruer enten på substrat eller på hæmmer, og grafen viser kurven med og
uden hæmmer, så faldet kan aflæses. Kurver for tidligere valg bliver stående.

`model-haemning.js` bruger 8 enzymer og samme K som koncentrationsfanen.
Konkurrerende: med e ledige steder er ES = e·S/(K+e) og EI = e·I/(K+e), og
E = e + ES + EI giver en andengradsligning i e. Hæmmeren binder lige så godt som
substratet (samme K); en anden binding er A-stof. Varig: min(E, I) enzymer er
slukket, de øvrige arbejder som uden hæmmer. Modellen forudsætter, at alle
varige hæmmere har nået at binde sig. Tallene er idealiserede.

**Udeladt, fordi det er A-niveau:** ikke-kompetitiv hæmning (binding uden for det
aktive sted), K<sub>I</sub> og kurvernes ændring i V<sub>max</sub> og K<sub>M</sub>.
Modelteksten nævner, at der findes hæmmere uden for det aktive sted.

## Virkemådesfanen på B

Dækker det, Biologi i fokus s. 73-80 og Yubio A afsnit 16.1-16.3 har ud over
C: aktiveringsenergi, formændring og cofaktorer. Én energiprofil og enzymets
lomme ved siden af, tre visninger med én pointe hver:

- **Barrieren:** eleven trækker i reaktionens forløb og ser energien stige til
  overgangstilstanden og falde til produkterne. Med enzym er toppen lavere
  (90 → 50 kJ/mol), men start og slut ligger det samme sted: reaktionen
  frigiver 20 kJ/mol med og uden enzym.
- **Formændring:** skyderen gør lommen mere og mere tilpasset overgangstilstanden
  (substratets to halvdele trækkes fra hinanden, og lommen følger med). Ved 0 %
  er lommen en stiv lås, der binder substratet, men ikke sænker barrieren; ved
  100 % er barrieren lavest. Knapperne Før/Efter binding viser, at enzymet
  skifter form, når substratet kommer.
- **Cofaktorer:** metalion (Zn²⁺, holdt af sidegrupper), prostetisk gruppe
  (hæm, fast bundet med en kemisk binding) og coenzym (NAD⁺, løst bundet).
  Uden cofaktor mangler lommen en del, og barrieren er den samme som uden enzym.

`model-virkemaade.js`: E(x) = ΔG·glat(x) + A·exp(−((x − ½)/0,17)²), hvor A vælges,
så toppen ligger præcis Ea over substratet. Ea uden enzym 90 kJ/mol, med fuld
formændring 50 kJ/mol, ΔG = −20 kJ/mol. Tallene er idealiserede.

**Forenklinger, som modelteksten nævner:** barrieren falder lineært med
formændringen; strækket tegnes som to halvdele, der trækkes fra hinanden;
uden cofaktor er enzymet helt uden virkning (virkelige enzymer er mere
nuancerede). Sammenhængen mellem barriere og hastighed (Boltzmann/Arrhenius)
er udeladt, og apo- og holoenzym er A-stof.

## Forsøgsfanen på B

Læreplanens vejledning fremhæver, at eleverne selv kan planlægge og variere
enzymforsøg. Fanen har virtuelle udgaver af øvelserne
[spytamylase](../../Øvelser/Biologi/spytamylase-nedbrydning-af-stivelse/spytamylase-nedbrydning-af-stivelse.qmd)
og [bromelin](../../Øvelser/Biologi/bromelin-i-ananas/bromelin-i-ananas.qmd),
så den kan bruges før eller efter laboratoriearbejdet. Direkte link til
bromelin: `#niveau=b&del=forsoeg&ovelse=bromelin`.

Eleven vælger uafhængig variabel, hypotese, værdier, hvad der holdes konstant,
kontrolglas og antal gentagelser, kører forsøget, ser glas, graf og tabel og
svarer til sidst: støttes, afvises eller kan ikke afgøres.

- **Det, der ikke holdes konstant,** får sin egen værdi i hver gruppe af glas og
  ændrer sig altså sammen med den uafhængige variabel. Så kan intet afgøres.
- **Uden kontrol eller med kun én værdi** kan intet afgøres. Med ét glas pr.
  værdi kan en stor forskel godt tydes, men siden gør opmærksom på spredningen.
- **Optimum** kan kun ses med værdier på begge sider. Øvelsens pH 7 mod pH 2
  viser, at syren stopper amylasen, ikke at optimum er 7.

`model-forsoeg.js`:

- **Spytamylase:** tiden til farveskift findes ved at lade den samme mængde
  stivelse blive nedbrudt med hastigheden fra `model-b.js` (temperatur med varig
  skade og amylasens pH-kurve) og `model-konc.js` (0,5 mL spyt = 8 enzymer,
  40 substratmolekyler). Referenceglasset (40 °C, pH 7) skifter efter 60 s;
  efter 10 minutter noteres «blå». Hastigheden er v = 1/t som i vejledningen.
  Spredningen på en tidtagning er ca. 10 %.
- **Bromelin:** gelatinen er stivnet, delvist eller flydende. Andelen af aktivt
  bromelin efter opvarmning (60 °C: det meste virker, 80 °C: næsten intet) og
  syre er skønnede tal, der viser princippet. Bromelin tåler mere varme end
  enzymet på fanen Temperatur.

**Forenklinger:** jodfarven antages ikke at blegne af varme eller base i sig
selv, og stivelsen er altid i overskud i forhold til enzymet, så mere stivelse
bare tager længere tid. Syren antages ikke at påvirke gelatinen selv. Alle data
er simulerede, og det står på fanen.

## Quizzen på B

14 spørgsmål i fanernes rækkefølge: temperatur 2, pH 2, koncentration 2,
hæmning 2, virkemåde 3 og forsøg 3. Fire har en figur, der tegnes af fanens egen
model. Spørgsmålene går efter forklaringen og forsøgsdesignet frem for navnene,
og resultatet linker tilbage til de faner, der drillede. Spørgsmål og figurer
står i `quiz-b.js`; C og B deler motoren i `quiz.js` og huskes hver for sig.

## Fejl i bøgerne

- **Yubio A s. 783:** mætning forklares med, at alle *substratmolekyler* sidder i
  et aktivt sted. Det er alle *aktive steder*, der er optaget.
- **Yubio A figur 16.12:** «threonin-oxidase» skal være threonin-deaminase.
- **Acetylsalicylsyre:** Yubio A (s. 785) kalder den ikke-kompetitiv, Biologi i
  fokus (s. 80) kompetitiv. Den hæmmer COX irreversibelt ved at acetylere det
  aktive sted. Hæmningsfanen viser den som varig hæmmer.
- **Biologi i udvikling C s. 76:** pepsin siges at nedbryde proteiner til
  aminosyrer. Det giver peptider.

## Hvad smbi.dk dækker

| Materiale | Indhold | Mærket |
|---|---|---|
| [Enzymer](../enzymer.html) | enzym, substrat, aktivt sted, E + S → ES → EP → E + P, temperatur og pH med kurver, optimum og denaturering specificitet og anvendelse i fordøjelse og industri samt en quiz til sidst | C |
| [Enzymer, B](../enzymer.html#niveau=b) | temperatur og pH delt i to årsager (hastighed = uden skade × andel med formen), svage bindinger, ladede sidegrupper og forsøgets varighed. Substrat- og enzymkoncentration med optagne aktive steder, mætning og begrænsende faktor (uden Michaelis-Menten). Hæmning: konkurrerende og varig hæmmer i det aktive sted, med kurver med og uden hæmmer. Virkemåde: energiprofil med og uden enzym (aktiveringsenergi), formændring ved binding og cofaktorer (metalion, prostetisk gruppe, coenzym). Forsøg: eleven planlægger virtuelle forsøg med spytamylase og bromelin (variabel, hypotese, konstanter, kontrol, gentagelser) og konkluderer på simulerede data. Quiz til sidst | B |
| [Enzymhastighed](../enzymhastighed.html) | temperatur, enzym- og substratkoncentration (ikke pH) | C på kortet, B på selve siden |
| [Enzymkinetik](../enzymkinetik.html) | de fire faktorer, Michaelis-Menten, V<sub>max</sub>, K<sub>M</sub>, k<sub>cat</sub> | B |
| [Byg biologi](../byg-biologi.html), enzymfiguren | aktivt center, kompetitiv og ikke-kompetitiv hæmning | |
| [Ølbrygning](../oelbrygning.html) | amylaser og temperatur | B |
| [Fordøjelsen](../fordoejelse.html) | fordøjelsesenzymer og pH | |
| Øvelserne spytamylase, bromelin og gærforsøg | temperatur og pH | |

**Huller:** aktiveringsenergi og cofaktorer findes kun i Enzymer, B (fanen
Virkemåde), og der er intet om hovedklasser på biologisiderne.

**Mulige rettelser (ikke udført):**

- Mærk Enzymhastighed C både på kortet og på siden.
- Behold Enzymkinetik på B, men markér V<sub>max</sub> og K<sub>M</sub> som
  ekstra stof.
- Opdatér kortteksten til Enzymkinetik på `biologi.html`, der stadig handler om
  enzymets «lomme».

## Kilder

- [Vejledning til Biologi A, B og C, stx, juni 2023](https://uvm.dk/media/sjul1xnp/230608-vejledning-til-biologi-a-b-og-c-stx.pdf)
  (kernestoffet på alle tre niveauer s. 12)
- [Læreplaner til stx, uvm.dk](https://www.uvm.dk/gymnasiale-uddannelser/fag-og-laereplaner/stx-laereplaner)
- Lærebøgerne i tabellen ovenfor. Sidetallene er bøgernes egne.
