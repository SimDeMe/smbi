# Elevlogin og gemte svar — designnote

Status: **idé til afprøvning**, ikke besluttet. Skrevet 22. november 2026.

Faguttryk har en forklaring i parentes, første gang de bruges i et afsnit.

## 1. Formål

Elever skal kunne logge ind på smbi.dk, løse opgaver i simuleringer og
øvelser og få deres svar gemt, så

* eleven kan fortsætte, hvor hun eller han slap, også på en anden computer,
* læreren kan se holdets svar på en opgave samlet og bruge dem i timen,
* svarene kan hentes ud som CSV (tekstfil med kommaer, som kan åbnes i Excel).

Det er **ikke** et karaktersystem eller en erstatning for Lectio
(skolernes administrationssystem). Afleveringer, der giver fravær eller
karakterer, bliver i Lectio.

## 2. Arkitektur

smbi.dk er statiske sider på GitHub Pages (gratis hosting af faste filer,
uden egen server). Siderne kan derfor ikke selv gemme noget. Svarene sendes
til et API (en adresse, som siderne sender og henter data fra) på en
Raspberry Pi 5 (lille Linux-computer, 4 GB):

```
Elevens browser ── smbi.dk (GitHub Pages, HTTPS)
        │
        └── fetch ──→ https://api.smbi.dk ──→ Cloudflare Tunnel ──→ Pi 5
                                                                   ├─ FastAPI (Python-webserver)
                                                                   └─ SQLite (database i én fil)
```

* **Cloudflare Tunnel** (gratis tjeneste, der gør Pi'en tilgængelig på nettet
  uden at åbne porte i routeren): Pi'en ringer selv ud til Cloudflare, så det
  virker bag både hjemmerouteren og skolens firewall, og HTTPS kommer med
  automatisk. smbi.dk bruger allerede Cloudflare til DNS (navneopslag, se
  `AGENTS.md`), så `api.smbi.dk` kan oprettes direkte derfra.
* **HTTPS er nødvendigt:** en HTTPS-side som smbi.dk må ikke hente data fra en
  almindelig `http://`-adresse (browserne blokerer "mixed content").
* **FastAPI + SQLite** er valgt, fordi det er få filer, kører fint på en Pi og
  er let at flytte. 30 elever, der gemmer et svar hvert halve minut, er ingen
  belastning.
* **CORS** (browserens regel for, hvilke sider der må kalde et API): API'et
  accepterer kun kald fra `https://smbi.dk` og `http://localhost:8777`
  (lokal test).

### På smbi.dk: én fælles fil

Ligesom `feedback.js` bygges det som én fil, `elev.js`, der sættes ind med
`<script src="/elev.js" defer></script>`. Den

* viser en lille login-bjælke (holdkode + elevkode) på sider med opgaver,
* giver siden funktionerne `smbiElev.gemSvar(opgave, data, point)` og
  `smbiElev.hentSvar(opgave)`,
* gemmer **altid** svaret i browseren (localStorage) først og sender det
  bagefter. Er Pi'en nede, ligger svarene i en kø og sendes, når den er oppe
  igen. Eleven mister ikke arbejde, fordi serveren hikker.
* Uden login virker siderne præcis som i dag. Login er et tilvalg.

## 3. Login uden navne

Pi'en gemmer **ingen navne, mails eller UNI-Login-id'er**.

1. Læreren opretter et hold, fx `2g-bio-26`, og vælger antal pladser.
2. Pi'en laver en tilfældig elevkode til hver plads, fx `ulv-47` (kun a–z og
   tal, så de er lette at skrive på alle tastaturer).
3. Læreren deler koderne ud og gemmer selv listen over, hvem der har hvilken
   kode, fx i et regneark på skolens OneDrive. Listen kommer aldrig på Pi'en.
4. Eleven logger ind med holdkode + elevkode og får et token (tilfældig
   nøgle, som browseren husker), der gælder resten af skoleåret.

Fordele: Bliver Pi'en hacket eller stjålet, står der ingen navne. Eleverne
skal ikke huske en adgangskode. Mister en elev sin kode, kan læreren slå den
op i sit regneark.

Ulempe: Kender en anden elev koden, kan hun eller han logge ind som en anden.
Det er acceptabelt for øvelsesopgaver, men det er en grund til ikke at bruge
systemet til noget, der tæller som aflevering.

**Lærerlogin:** én lærerkonto med adgangskode (gemt som argon2-hash, en
envejs-kryptering af adgangskoden) og gerne TOTP (engangskode fra en app på
mobilen). Læreren kan se og eksportere sine holds svar.

## 4. Datamodel

```
hold   (id, kode, oprettet, slettes_efter)
elev   (id, hold_id, kode, oprettet)                -- intet navn
token  (hash, elev_id, udloeber)                    -- kun hash gemmes
svar   (id, elev_id, opgave, version, data_json, point, tidspunkt_utc, klient_id)
```

* `opgave` er sidens sti + opgavens id, fx `/biologi/fotosyntese#opg3`.
* `version` er opgavens version, så gamle svar kan skilles fra nye, når en
  opgave ændres.
* `klient_id` er et tilfældigt id fra browseren, så samme svar ikke gemmes to
  gange, når køen sendes igen.
* Tider gemmes i UTC (verdenstid uden sommertid).

## 5. API

| Metode | Sti | Hvem | Gør |
|---|---|---|---|
| POST | `/api/login` | elev | holdkode + elevkode → token |
| POST | `/api/svar` | elev | gem ét svar |
| GET | `/api/svar?opgave=…` | elev | elevens egne svar på en opgave |
| POST | `/api/hold` | lærer | opret hold med N elevkoder |
| GET | `/api/hold/{hold}/svar?opgave=…` | lærer | holdets svar på en opgave |
| GET | `/api/hold/{hold}/eksport.csv` | lærer | alle holdets svar som CSV |
| DELETE | `/api/hold/{hold}` | lærer | slet hold og alle dets svar |

Grænser: højst 64 kB pr. svar og en hastighedsgrænse pr. token og IP-adresse
(computerens adresse på nettet), så ingen kan fylde databasen.

## 6. GDPR

Svar knyttet til en elevkode er stadig persondata (pseudonyme data, fordi
læreren kan koble koden til en elev). Derfor:

* **Gymnasiet er dataansvarlig** (har ansvaret for data om skolens elever).
  Før afprøvning med rigtige elever skal skolens databeskyttelsesrådgiver
  (DPO) og ledelse godkende det. Tag denne note med.
* **Dataminimering:** kun det, der står i datamodellen. Ingen navne, ingen
  IP-adresser i databasen. Webserverens log ryddes efter 7 dage.
* **Sletning:** hvert hold slettes automatisk efter `slettes_efter`
  (standard: 31. juli efter skoleåret). Læreren kan slette før.
* **Kun egne hold i første omgang.** smbi.dk bruges også af lærere fra andre
  skoler. Hvis de skal kunne oprette hold, bliver ejeren af smbi.dk
  databehandler (håndterer data på vegne af en anden skole) for hver af dem,
  og så kræves en databehandleraftale med hver skole. Det skal derfor ikke
  åbnes for andre skoler uden en ny beslutning.
* **Eleverne informeres** på holdets første side: hvad der gemmes, hvorfor og
  hvornår det slettes.

## 7. Drift

Den største risiko ved en Pi er, at den er nede midt i en time.

* **Backup:** hver nat kopieres SQLite-filen (med `sqlite3 .backup`, som er
  sikker, mens databasen bruges) til et andet sted, fx OneDrive. De seneste
  30 kopier gemmes. Gendannelse afprøves, før systemet tages i brug.
* **Køen i browseren** (afsnit 2) gør, at korte nedbrud ikke koster svar.
* **SD-kort:** de slides op af mange små skrivninger. På sigt er en NVMe-SSD
  (hurtig lagerenhed på et tilføjelsesbræt) mere robust.
* **Opdateringer:** automatiske sikkerhedsopdateringer
  (`unattended-upgrades`) slået til.
* **Overvågning:** en gratis tjeneste som UptimeRobot (tjekker hvert 5.
  minut, om en adresse svarer) sender en mail, hvis API'et er nede.
* **Strøm og internet:** står Pi'en hjemme, afhænger systemet af
  hjemmenettet. Står den på skolen, skal skolens IT acceptere det.

FeltSans-gatewayen kan køre på samme Pi, men elevdata og sensordata får hver
sin database og hver sin tjeneste.

## 8. Alternativ: en driftet tjeneste

`tid/` bruger allerede Firebase (Googles database i skyen). Det ville give
højere oppetid og mindre arbejde, men data ligger hos Google, og det kræver en
databehandleraftale og skolens accept. Supabase (lignende tjeneste med
servere i EU) er et andet bud.

Valget er Pi'en til afprøvningen, fordi data bliver hos ejeren, den koster
intet i drift, og den allerede er købt. Holdes API'et enkelt (afsnit 5), kan
det flyttes til en tjeneste senere, uden at `elev.js` skal laves om.

## 9. Trin

1. **Lokal prototype:** FastAPI + SQLite på Mac'en, `elev.js` og én opgave på
   én side, testet mod `localhost:8777`.
2. **Pi og tunnel:** samme kode på Pi'en, `api.smbi.dk` via Cloudflare
   Tunnel, backup og overvågning sat op.
3. **Godkendelse:** denne note til skolens DPO og ledelse.
4. **Afprøvning med ét hold** og få opgaver i 2–4 uger. Notér nedbrud, tabte
   svar og elevernes oplevelse.
5. **Lærervisning:** holdets svar samlet på en side, til brug på tavlen
   (uden koder synlige).
6. **Beslut:** fortsæt på Pi'en, flyt til en tjeneste eller stop.

## 10. Åbne spørgsmål

* Skal Pi'en stå hjemme eller på skolen?
* Hvilke opgaver skal være de første (simulering med tal eller tekstsvar)?
* Skal eleven kunne se sine egne svar på tværs af opgaver ("min side")?
* Er der behov for flere lærere på sigt, og i så fald kun fra egen skole?
* UNI-Login (statens fælles login til skoler) eller skolens Microsoft-konti
  senere i stedet for elevkoder? Det kræver aftale med STIL (Styrelsen for It
  og Læring) eller skolens IT.
