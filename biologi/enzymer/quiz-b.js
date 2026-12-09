// B-quizzen: spørgsmål om de seks B-faner og figurerne til dem. Figurerne
// tegnes af de samme modeller som fanerne. Svaret står først i svar-listen.
import { ny } from './reaktion.js';
import { TEMP, hastighed as tempHastighed } from './model-b.js';
import { optaget } from './model-konc.js';
import { hastighed as haemHastighed, uden } from './model-haemning.js';
import { profil, EA_UDEN, EA_MED, DG, YMIN, YMAKS } from './model-virkemaade.js';

export const EMNER_B = {
  temp:    { navn: 'Temperatur', link: '#niveau=b' },
  ph:      { navn: 'pH', link: '#niveau=b&del=ph' },
  konc:    { navn: 'Koncentration', link: '#niveau=b&del=konc' },
  haem:    { navn: 'Hæmning', link: '#niveau=b&del=haem' },
  virk:    { navn: 'Virkemåde', link: '#niveau=b&del=virk' },
  forsoeg: { navn: 'Forsøg', link: '#niveau=b&del=forsoeg' }
};

export const SPOERGSMAAL_B = [
  {
    emne: 'temp', spm: 'Hvorfor går reaktionen meget hurtigere ved 30 °C end ved 20 °C?',
    svar: ['Langt flere sammenstød har energi nok til, at reaktionen sker',
           'Aktiveringsenergien bliver halveret, når det bliver varmere',
           'Det aktive sted bliver større, så der er plads til to substrater',
           'Hvert enzym får flere aktive steder'],
    hvorfor: 'Sammenstødene bliver kun lidt hyppigere. Det afgørende er, at flere af dem har energi nok til at komme over aktiveringsenergien.'
  },
  {
    emne: 'temp', spm: 'Samme enzym er målt i forsøg på 1, 10 og 60 minutter. Hvilken kurve er fra forsøget på 1 minut?',
    figur: 'varighed', svar: ['C', 'A', 'B'], orden: ['A', 'B', 'C'],
    hvorfor: 'Varig skade tager tid. I et kort forsøg når enzymerne at arbejde, før de ødelægges, så optimum ligger højest.'
  },
  {
    emne: 'ph', spm: 'Lidt fra optimum har næsten alle enzymer stadig formen, men hastigheden er faldet. Hvorfor?',
    svar: ['Sidegrupper i det aktive sted har ikke længere den rette ladning',
           'Substratet er denatureret og passer ikke mere',
           'Enzymet har brugt alle sine H⁺ op',
           'Varmebevægelser har revet det aktive sted i stykker'],
    hvorfor: 'Sidegrupperne optager eller afgiver H⁺. Så binder eller spalter det aktive sted dårligere, selv om foldningen er intakt.'
  },
  {
    emne: 'ph', spm: 'Hvordan kan et meget forkert pH ødelægge enzymets tertiærstruktur?',
    svar: ['Mange sidegrupper skifter ladning, så ionbindinger i foldningen brydes',
           'H⁺ klipper peptidbindingerne, så aminosyrerne falder fra hinanden',
           'Substratet sætter sig fast og presser enzymet ud af form',
           'Syren varmer enzymet op, til det denaturerer'],
    hvorfor: 'Ionbindinger er med til at holde foldningen. Mister sidegrupperne deres ladning, brydes de. Rækkefølgen af aminosyrer er uændret.'
  },
  {
    emne: 'konc', spm: 'Hvorfor giver mere substrat næsten ingen forskel i punkt B?',
    figur: 'maetning',
    svar: ['Næsten alle aktive steder er optaget',
           'Næsten alle substratmolekyler sidder i et aktivt sted',
           'Enzymerne er ved at være brugt op',
           'Substratet begynder at virke som hæmmer'],
    hvorfor: 'Det er mætning. Det er de aktive steder, der er optaget: der er stadig masser af frit substrat, som venter på en plads.'
  },
  {
    emne: 'konc', spm: 'Der er rigeligt substrat. Hvad sker der med hastigheden, hvis antallet af enzymer fordobles?',
    svar: ['Den bliver cirka dobbelt så stor',
           'Den er uændret, for enzymerne var allerede mættede',
           'Den bliver cirka halvt så stor, for enzymerne må dele substratet',
           'Den bliver cirka fire gange så stor'],
    hvorfor: 'Ved mætning er enzymet den begrænsende faktor. Dobbelt så mange enzymer giver dobbelt så mange aktive steder.'
  },
  {
    emne: 'haem', spm: 'A er uden hæmmer. Hvilken kurve viser de samme enzymer med en varig hæmmer?',
    figur: 'haemmer', svar: ['C', 'B'], orden: ['B', 'C'],
    hvorfor: 'En varig hæmmer slukker nogle enzymer for altid, så loftet falder. Ved den konkurrerende (B) kan meget substrat næsten hente det tabte.'
  },
  {
    emne: 'haem', spm: 'Hvorfor kan meget substrat næsten ophæve virkningen af en konkurrerende hæmmer?',
    svar: ['Hæmmeren slipper igen, og så vinder substratet oftest den ledige plads',
           'Substratet nedbryder hæmmeren, så den forsvinder',
           'Enzymet danner nye aktive steder til substratet',
           'Hæmmeren flytter om på en plads uden for det aktive sted'],
    hvorfor: 'Substrat og hæmmer kæmper om de samme aktive steder. Jo flere substratmolekyler pr. hæmmer, jo oftere vinder substratet.'
  },
  {
    emne: 'virk', spm: 'Hvilken pil viser aktiveringsenergien, når enzymet er med?',
    figur: 'energi', svar: ['B', 'A', 'C'], orden: ['A', 'B', 'C'],
    hvorfor: 'Aktiveringsenergien går fra substratet op til toppen. C er den frigivne energi, og den er den samme med og uden enzym.'
  },
  {
    emne: 'virk', spm: 'Hvorfor sænker det barrieren, at det aktive sted ændrer form, når substratet binder?',
    svar: ['Lommen trækker substratet mod overgangstilstanden',
           'Lommen giver substratet mere energi, end reaktionen kræver',
           'Lommen sænker produkternes energi, så der frigives mere',
           'Lommen holder substratet helt stift, så intet kan flytte sig'],
    hvorfor: 'Lommen passer bedst til den ustabile mellemform. En stiv lås, der kun passer til substratet, holder fast uden at gøre reaktionen lettere.'
  },
  {
    emne: 'virk', spm: 'NAD⁺ binder løst til et enzym og forlader det igen. Hvad kaldes sådan en cofaktor?',
    svar: ['Coenzym', 'Prostetisk gruppe', 'Metalion', 'Hæmmer'],
    hvorfor: 'Et coenzym er et lille organisk molekyle, der binder løst. En prostetisk gruppe sidder fast hele tiden, fx hæm.'
  },
  {
    emne: 'forsoeg', spm: 'En elev måler spytamylase ved 20 °C og pH 5 og ved 40 °C og pH 7. Det går hurtigst i det sidste glas. Hvad viser det om temperaturen?',
    svar: ['Ingenting, for pH er ændret samtidig',
           'At enzymets optimum er 40 °C',
           'At højere temperatur gør reaktionen hurtigere',
           'At pH ikke har nogen betydning'],
    hvorfor: 'Ændrer man to ting på én gang, kan man ikke vide, hvad der gav forskellen. Kun den uafhængige variabel må ændres.'
  },
  {
    emne: 'forsoeg', spm: 'Hvorfor skal et forsøg med spytamylase og stivelse have et glas uden spyt?',
    svar: ['Det viser, om stivelsen forsvinder af sig selv',
           'Det viser, hvor hurtigt amylasen kan arbejde',
           'Det giver flere gentagelser og dermed mindre spredning',
           'Det sikrer, at temperaturen er ens i alle glas'],
    hvorfor: 'Et kontrolglas uden enzym viser, hvad der sker af sig selv. Så ved man, at forskellen skyldes enzymet.'
  },
  {
    emne: 'forsoeg', spm: 'Amylasen virker hurtigere ved pH 7 end ved pH 2. Hvad skal der til for at vise, at optimum ligger omkring pH 7?',
    svar: ['Målinger ved pH-værdier på begge sider af 7',
           'Flere gentagelser ved pH 2 og pH 7',
           'Et kontrolglas uden stivelse',
           'En højere temperatur i begge glas'],
    hvorfor: 'Et optimum er en top. Den kan kun ses, hvis der også er målt på den anden side, fx ved pH 8 og 9.'
  }
];

/* ── Figurer ───────────────────────────────────────────── */
const B = 420, H = 150, V = 34, T = 18, N = 34;
const X = andel => V + andel * (B - V - 14);
const bund = H - N;

function akser(svg, xtitel, ytitel){
  ny(svg, 'path', { d: `M${V},${T - 6} L${V},${bund} L${B - 8},${bund}`, class: 'akse' });
  ny(svg, 'text', { x: (V + B) / 2, y: H - 3, class: 'titel', 'text-anchor': 'middle' }, xtitel);
  const midt = (T + bund) / 2;
  ny(svg, 'text', { x: 12, y: midt, class: 'titel', 'text-anchor': 'middle',
    transform: `rotate(-90 12 ${midt})` }, ytitel);
}

function tal(svg, min, max, spring){
  for (let x = min; x <= max; x += spring){
    ny(svg, 'text', { x: X((x - min) / (max - min)), y: bund + 14, class: 'tik', 'text-anchor': 'middle' }, String(x));
  }
}

function kurve(svg, min, max, f, Y, klasse){
  let d = '';
  for (let n = 0; n <= 160; n++){
    const x = min + (max - min) * n / 160;
    d += (n ? 'L' : 'M') + X(n / 160).toFixed(1) + ' ' + Y(f(x)).toFixed(1);
  }
  ny(svg, 'path', { d, class: 'kurve ' + klasse });
}

const bogstav = (svg, x, y, b) => ny(svg, 'text', { x, y, class: 'bogstav', 'text-anchor': 'middle' }, b);

const FIGURER = {
  varighed(svg){
    akser(svg, 'Temperatur (°C)', 'Hastighed');
    tal(svg, 0, 80, 10);
    const Y = v => bund - v / 105 * (bund - T);
    [60, 10, 1].forEach((minutter, i) => {
      const f = t => tempHastighed(TEMP, t, minutter);
      kurve(svg, 0, 80, f, Y, 'k' + i);
      // bogstavet står ved den faldende side, hvor kurverne er skilt ad
      let t = TEMP.optimum[minutter];
      while (f(t) > f(TEMP.optimum[minutter]) / 2) t += 0.2;
      bogstav(svg, X(t / 80) + 9, Y(f(t)) + 3, 'ABC'[i]);
    });
    return 'Graf med tre kurver over hastighed mod temperatur. A har toppen ved den laveste temperatur, B ved en højere og C ved den højeste.';
  },
  maetning(svg){
    akser(svg, 'Substratkoncentration', 'Hastighed');
    const Y = v => bund - v / 9 * (bund - T);
    const f = s => optaget(8, s);
    kurve(svg, 0, 40, f, Y, 'k0');
    [[4, 'A'], [35, 'B']].forEach(([s, navn]) => {
      ny(svg, 'circle', { cx: X(s / 40), cy: Y(f(s)), r: 5, class: 'punkt' });
      bogstav(svg, X(s / 40) - 2, Y(f(s)) - 10, navn);
    });
    return 'Graf: hastigheden stiger brat med substratkoncentrationen og flader så ud. Punkt A ligger på den stejle del, punkt B på den flade.';
  },
  haemmer(svg){
    akser(svg, 'Substratkoncentration', 'Hastighed');
    const Y = v => bund - v / 8.4 * (bund - T);
    [uden, s => haemHastighed('k', s, 8), s => haemHastighed('v', s, 4)].forEach((f, i) => {
      kurve(svg, 0, 40, f, Y, 'k' + i);
      bogstav(svg, X(1) + 9, Y(f(40)) + 5, 'ABC'[i]);
    });
    return 'Graf med tre kurver over hastighed mod substratkoncentration. A stiger hurtigst. B stiger langsommere, men nærmer sig A. C flader ud ved omkring halvdelen af A.';
  },
  energi(svg){
    akser(svg, 'Reaktionens forløb', 'Energi');
    const Y = e => bund - (e - YMIN) / (YMAKS - YMIN) * (bund - T + 8);
    ny(svg, 'path', { d: `M${V},${Y(0)} L${X(1)},${Y(0)} M${X(0.62)},${Y(DG)} L${X(1)},${Y(DG)}`, class: 'hjaelp' });
    kurve(svg, 0, 1, profil(EA_UDEN).energi, Y, 'k2 hel');
    kurve(svg, 0, 1, profil(EA_MED).energi, Y, 'k0 stiplet');
    [['uden enzym', 'k2 hel'], ['med enzym', 'k0 stiplet']].forEach(([navn, klasse], i) => {
      const y = T + 4 + 17 * i;
      ny(svg, 'path', { d: `M${X(0.68)},${y} h22`, class: 'kurve ' + klasse });
      ny(svg, 'text', { x: X(0.68) + 28, y: y + 4, class: 'tik' }, navn);
    });
    const pil = (andel, fra, til, navn, dx, y) => {
      const x = X(andel), a = Y(fra), b = Y(til), r = b < a ? 6 : -6;
      ny(svg, 'path', { d: `M${x},${a} L${x},${b} M${x - 4},${b + r} L${x},${b} L${x + 4},${b + r}`, class: 'pil' });
      bogstav(svg, x + dx, y ?? (a + b) / 2 + 5, navn);
    };
    pil(0.45, 0, EA_UDEN, 'A', -9);
    pil(0.54, 0, EA_MED, 'B', 9);
    pil(0.93, 0, DG, 'C', 0, Y(0) - 5);
    return 'Energiprofil uden og med enzym. Pil A går fra substratets niveau op til toppen uden enzym, pil B op til toppen med enzym, og pil C fra substratets niveau ned til produkternes.';
  }
};

export function tegnFigurB(svg, type){
  svg.textContent = '';
  svg.setAttribute('viewBox', `0 0 ${B} ${H}`);
  svg.setAttribute('aria-label', FIGURER[type](svg));
}
