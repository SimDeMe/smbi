# Biologi C, B og A: kernestof og modeller med progression

Arbejdsdokument, 22/12 2026. Bygger på læreplanerne for stx fra august 2017
([C](https://uvm.dk/media/lbojd0xq/biologi-c-stx-august-2017.pdf),
[B](https://uvm.dk/media/h5mn0gg1/biologi-b-stx-august-2017.pdf),
[A](https://uvm.dk/media/bdnpsjth/biologi-a-stx-august-2017.pdf)) og
[vejledningen fra juni 2023](https://uvm.dk/media/sjul1xnp/230608-vejledning-til-biologi-a-b-og-c-stx.pdf).
Timetal: C 75, B 200, A 325. HF er ikke med.

Kernestoffet bygger på alle niveauer på to ting: sammenhængen mellem biologisk
**information, struktur og funktion**, og **vækst og dynamisk ligevægt**.
De to kan bruges som røde tråde på tværs af modellerne.

## 1. Kernestoffet side om side

«+» er det, der kommer til i forhold til niveauet før.

| Område | C | B | A |
|---|---|---|---|
| Cellebiologi | Pro- og eukaryote celler (overordnet), membranprocesser | + eukaryote celletyper | som B |
| Mikrobiologi | Vækst og vækstfaktorer | + infektionsbiologi og resistens | som B |
| Virus | – | Opbygning og formering | som B |
| Makromolekyler | Kulhydrater, lipider, proteiner, DNA (overordnet) | + nukleinsyrer, mere detaljeret | + proteiners struktur, egenskaber og funktioner |
| Enzymer | Opbygning og funktion | + faktorer, der påvirker aktiviteten | + enzymatiske hovedklasser |
| Biokemiske processer | Fotosyntese, respiration, gæring | som C | + fotosyntesens delprocesser, kulhydraternes intermediære stofskifte |
| Genetik og molekylærbiologi | Nedarvning, det centrale dogme, mutation | + replikation, proteinsyntese, mitose, meiose, genteknologi | + genregulering, bioinformatik |
| Evolution | Eksempler på mekanismer | Biologisk variation og naturlig selektion | + artsdannelse |
| Fysiologi | Organsystemer (oversigt), ét valgt system, forplantning, hormoner | Åndedræt, kredsløb, nervesystem, hormoner, forplantning | + muskler, arbejdsfysiologi, immunsystem |
| Populationsbiologi | – | – | Vækstmodeller, populationsgenetik, Hardy-Weinberg |
| Økologi | Samspil, energistrømme, C-kredsløb, biodiversitet | + N- og P-kredsløb | + økotoksikologi |
| Eksperimentelle metoder | – | – | Celledyrkning, transformation, PCR, elektroforese, sekventering, ELISA, spektrofotometri, arbejdsfysiologiske målinger, populationsstørrelse, netto- og bruttoproduktion |

Stregen betyder, at emnet ikke står i kernestoffet på niveauet. Metoderne
bruges naturligvis også på C og B; de er bare kun opregnet på A.

**Matematikken** følger samme trappe i de faglige mål: C og B anvender *enkle*
matematiske modeller til beskrivelse og analyse, A *relevante* modeller til
beregning, analyse og vurdering.

## 2. Centrale koncepter og deres progression

Status: **beta** = klar til undervisning, *alfa* = påbegyndt. Vurderingen af
dækning bygger på kortene på `biologi.html`; simuleringerne er ikke gennemgået.

| Koncept | C: se og beskrive | B: undersøge faktorer | A: beregne og vurdere | På sitet nu |
|---|---|---|---|---|
| **1. Transport over membraner** | Diffusion, osmose, passiv og aktiv transport | Celletyper, Na⁺/K⁺-pumpen, membranpotentiale | Gradienter som energilager, transportkinetik, protongradient | **osmose**, *celletransport*, *membran*, *membran2d* |
| **2. Struktur og funktion i proteiner** | Byggesten og kæder | Foldning, denaturering, receptorer | Strukturniveauer, sidegruppers egenskaber, effekt af mutation | **bio-blocks** |
| **3. Enzymer** | Aktivt sted, substrat | Temperatur, pH, koncentration, hæmning | Vmax og Km, hæmningstyper, hovedklasser | **enzymer**, **enzymhastighed**, *enzymkinetik* |
| **4. Fra DNA til egenskab** | DNA → RNA → protein, mutation | Replikation, proteinsyntese, genteknologi | Genregulering, bioinformatik | **DNA_Simulering**, **transkription**, *byg-dna* |
| **5. Celledeling og nedarvning** | Krydsningsskemaer, stamtavler | Mitose og meiose, genetisk variation | Koblede gener, sandsynlighed og χ²-test | *mitose*, *arvelighed* (kun C-niveau åbent) |
| **6. Selektion og populationer** | Ét eksempel på selektion | Variation, selektionstryk | Hardy-Weinberg, drift, artsdannelse, logistisk vækst | **intet** |
| **7. Mikrobiel vækst, smitte og forsvar** | Vækstkurve og vækstfaktorer | Resistens, virus' formering | Immunforsvaret, fortynding og tælletal | **intet** (vækst i gærforsøget, *gaerbobler*) |
| **8. Stof og energi i cellen** | Fotosyntese, respiration, gæring som regnskab | Begrænsende faktorer | Lys- og mørkeprocesser, glykolyse, citronsyrecyklus, respirationskæde | *fotosyntese*, *gaerbobler*, *oelbrygning* |
| **9. Regulering og feedback** | Hormoner, cyklus | Negativ feedback, nervesignal og synapse | Flere samspillende hormoner, signalveje | *KvindensCyklus*, *byg-synapsen* |
| **10. Ilt, kredsløb og arbejde** | (valgt organsystem) | Lunger, hjerte, gasudveksling | Iltbindingskurven, muskler, VO₂max | **byg-hjertet** (fagord), **energiforbrug** |
| **11. Energistrøm og stofkredsløb** | Fødekæder, C-kredsløb | N- og P-kredsløb, eutrofiering | Netto- og bruttoproduktion, bioakkumulering | **intet** |
| **12. Cellens opbygning** | Pro- og eukaryote celler, organeller | Celletyper og deres funktion | Organellernes samspil, fx proteiners vej ud af cellen | **byg-cellen**, **byg-cellen-3d** |
| **13. Organsystemer og fordøjelse** | Oversigt og ét valgt system | Samspil mellem systemerne | Regulering og tilpasning, fx under arbejde | *byg-organsystemerne*, *fordoejelse* |

A-kolonnens enkeltheder (fx Km, iltbindingskurve, koblede gener, respirationskæde)
er mine forslag til, hvordan kernestoffet kan udfoldes. De står ikke ordret i
læreplanen.

## 3. Forslag til, hvad der bygges

**Ét koncept, én model, tre niveauer.** `biologi/arvelighed/` har allerede en
niveauvælger (C, B, A), hvor kun C er åben. Det mønster kan genbruges: samme
figur på alle niveauer, hvor B tilføjer faktorer, eleven kan skrue på, og A
tilføjer tal, ligninger og data til analyse.

Rækkefølge, jeg vil anbefale:

1. **Selektion og populationer (6).** Intet på sitet, går igennem alle tre
   niveauer, og en population af prikker med selektionstryk er oplagt som
   interaktiv model. A: Hardy-Weinberg og drift oven på samme population.
2. **Mikrobiel vækst → resistens → immunforsvar (7).** Intet på sitet. C:
   vækstkurven; B: antibiotika og resistente bakterier; A: immunrespons.
   Deler vækstmatematik med nr. 1.
3. **Energistrøm og stofkredsløb (11).** Intet på sitet. C: en sø eller skov
   med fødekæde; B: tilfør N og P; A: produktion og giftstoffer op gennem
   fødekæden.
4. **Regulering og feedback (9), fx blodsukker.** Giver «dynamisk ligevægt» en
   konkret model.

Billigst at få til at virke som progression: **enzymer (3)**, hvor tre
simuleringer allerede dækker C og B, så der mest mangler et A-trin.
