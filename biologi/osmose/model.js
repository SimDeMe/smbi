/* model.js — osmosemodellen uden tegning.

   Cellen har en fast mængde opløste partikler, som ikke kan komme gennem
   membranen. Kun vandet flytter sig. Derfor er koncentrationen indeni et
   RESULTAT af, hvor meget vand der er i cellen (Boyle–van 't Hoff):

     C_inde = C_start · (1 − b) / (V − b)

   V er cellens volumen i forhold til en normal celle (V = 1), og b er den
   del af cellen, der ikke er vand, som kan flytte sig (proteiner m.m.).

   Vandet strømmer efter forskellen i koncentration minus modtrykket fra
   en eventuel cellevæg:

     dV/dt = k · (C_inde − C_ude − P)        P regnet om til mmol/L

   Koncentrationer er opløste partikler i alt (mmol/L). 1 mol NaCl giver
   2 mol partikler. Tiden er ikke målfast. */

export const NORMAL = 300;          // mmol/L — kropsvæske
export const UDE_MAKS = 1200;
export const ISO_GRAENSE = 15;      // mmol/L — mindre forskel regnes som isotonisk
const FART = 0.25 / NORMAL;         // pr. sekund pr. mmol/L — valgt, så forløbet kan følges
const RT = 0.0248;                  // bar pr. mmol/L ved 25 °C (van 't Hoff)

export const CELLER = {
  /* b ≈ 0,4 for røde blodlegemer. Membranen kan bøjes, men næsten ikke
     strækkes. Et blodlegeme har ca. 135 µm² membran om 94 µm³ indhold
     (Evans & Fung 1972); samme membran som kugle rummer 148 µm³. Den kan
     altså fylde sig til ca. 1,57 × normalt volumen, før den springer.
     Det svarer til 154 mmol/L ≈ 0,45 % NaCl, hvor omkring halvdelen af
     blodlegemerne sprænges i forsøg. */
  blod:   { navn: 'Rødt blodlegeme', b: 0.4, spraeng: 1.57, stivhed: 0 },
  /* Cellevæggen giver kun lidt efter: E ≈ 10 MPa = 100 bar. */
  plante: { navn: 'Plantecelle', b: 0.1, spraeng: Infinity, stivhed: 100 },
};

export const nyCelle = (type, start = NORMAL) => ({ type, start, V: 1, sprunget: false });

export const indeni = c => {
  const { b } = CELLER[c.type];
  return c.start * (1 - b) / (c.V - b);
};
/* Turgortryk i bar: væggen presser kun igen, når cellen fylder den ud. */
export const turgor = c => CELLER[c.type].stivhed * Math.max(0, c.V - 1);

/* Nettostrøm af vand i mmol/L «drivkraft»: + ind i cellen, − ud. */
export const drivkraft = (c, ude) => c.sprunget ? 0 : indeni(c) - ude - turgor(c) / RT;

export function skridt(c, ude, dt) {
  const n = Math.max(1, Math.ceil(dt / 0.01));
  for (let i = 0; i < n && !c.sprunget; i++) {
    c.V += FART * drivkraft(c, ude) * dt / n;
    if (c.V >= CELLER[c.type].spraeng) { c.V = CELLER[c.type].spraeng; c.sprunget = true; }
  }
  return c;
}

/* Væsken udenfor i forhold til en normal celle, før vandet flytter sig. */
export function tonicitet(ude, start = NORMAL) {
  if (Math.abs(ude - start) <= ISO_GRAENSE) return 'iso';
  return ude < start ? 'hypo' : 'hyper';
}
export const iRo = (c, ude) => c.sprunget || Math.abs(drivkraft(c, ude)) < 6;

/* Saltvand med samme antal partikler: 58,44 g NaCl giver 2 mol partikler. */
export const procentNaCl = mmol => mmol / 2 * 58.44 / 10000;
