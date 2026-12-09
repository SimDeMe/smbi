// Quiz til sidst: ét spørgsmål ad gangen med forklaring efter hvert svar. Svaret
// står først i listen; rækkefølgen blandes, medmindre orden er sat. C og B har
// hver deres spørgsmål (B's står i quiz-b.js), og hver quiz huskes, når eleven
// går til en anden fane eller skifter niveau.
import { figur, ny } from './reaktion.js';
import { KURVER, hastighed } from './model.js';
import { EMNER_B, SPOERGSMAAL_B, tegnFigurB } from './quiz-b.js';

const el = id => document.getElementById(id);

const EMNER = {
  reaktion: { navn: 'Reaktionen', link: '#niveau=c' },
  temp:     { navn: 'Temperatur', link: '#niveau=c&del=temp' },
  ph:       { navn: 'pH', link: '#niveau=c&del=ph' },
  brug:     { navn: 'Anvendelse', link: '#niveau=c&del=brug' }
};

export const SPOERGSMAAL = [
  {
    emne: 'reaktion', spm: 'Hvad er et enzym?',
    svar: ['Et protein, der får en bestemt reaktion til at gå hurtigere',
           'Et protein, der bliver brugt op, når reaktionen sker',
           'Det stof, der bliver spaltet i en reaktion',
           'Et sukkerstof, der giver cellen energi'],
    hvorfor: 'Enzymer er proteiner. De får reaktionen til at gå meget hurtigere uden selv at blive brugt op.'
  },
  {
    emne: 'reaktion', spm: 'Enzymet her spalter et substrat. Hvilket trin viser figuren?',
    figur: 'ep', svar: ['EP', 'E + S', 'ES', 'E + P'], orden: ['E + S', 'ES', 'EP', 'E + P'],
    hvorfor: 'Bindingen mellem de to dele er væk, så substratet er blevet til to produkter. De sidder stadig i det aktive sted: EP.'
  },
  {
    emne: 'reaktion', spm: 'Hvad sker der med enzymet, når produkterne har sluppet det?',
    svar: ['Det er uændret og kan tage et nyt substrat',
           'Det er brugt op, og cellen må lave et nyt',
           'Det bliver en del af produktet',
           'Det denaturerer og skal foldes igen'],
    hvorfor: 'Enzymet kommer uændret ud af reaktionen. Derfor kan det samme molekyle bruges mange gange.'
  },
  {
    emne: 'temp', spm: 'Hvorfor går en enzymreaktion langsomt ved 5 °C?',
    svar: ['Molekylerne bevæger sig langsomt og støder sjældnere sammen',
           'Enzymet er denatureret af kulden',
           'Det aktive sted lukker sig, når det er koldt',
           'Der bliver brugt mere enzym, når det er koldt'],
    hvorfor: 'Kulde sænker farten, men skader ikke enzymet. Varmes det op igen, virker det.'
  },
  {
    emne: 'temp', spm: 'Hvorfor falder kurven så brat efter toppen?',
    figur: 'temp',
    svar: ['Enzymerne denaturerer, så substratet ikke længere passer',
           'Molekylerne bevæger sig langsommere i varmen',
           'Enzymerne bliver brugt op af de mange reaktioner',
           'Substratet fordamper, når det bliver varmt'],
    hvorfor: 'For høj temperatur ændrer proteinets rumlige form. Det aktive sted passer ikke længere.'
  },
  {
    emne: 'temp', spm: 'Et enzym har været kogt og køles ned til 37 °C. Hvad sker der?',
    svar: ['Det virker stadig ikke, for formen er varigt ændret',
           'Det virker som før, fordi 37 °C er tæt på optimum',
           'Det virker hurtigere end før opvarmningen',
           'Det virker, men kun på et andet substrat'],
    hvorfor: 'Denaturering er som regel varig. Proteinet folder sig ikke tilbage ved afkøling.'
  },
  {
    emne: 'ph', spm: 'Hvilken kurve passer til pepsin fra mavesækken?',
    figur: 'ph', svar: ['A', 'B', 'C'], orden: ['A', 'B', 'C'],
    hvorfor: 'Der er meget surt i mavesækken, og pepsin har pH-optimum omkring 2. B er amylase fra spyttet, C er trypsin fra tyndtarmen.'
  },
  {
    emne: 'ph', spm: 'Pepsin følger maden fra mavesækken (pH 2) ned i tyndtarmen (pH 8). Hvad sker der med det?',
    svar: ['Det mister formen og holder op med at virke',
           'Det virker hurtigere, fordi der er mindre syre',
           'Det virker som før, men nu på fedt',
           'Det bliver lavet om til trypsin'],
    hvorfor: 'Pepsin har optimum omkring pH 2 og denaturerer, når det bliver basisk. I tyndtarmen tager andre enzymer over, fx trypsin.'
  },
  {
    emne: 'brug', spm: 'Hvorfor kan amylase spalte stivelse, men ikke cellulose?',
    svar: ['Det aktive sted passer kun til bindingerne i stivelse',
           'Cellulose er ikke bygget af glukose',
           'Cellulose er et protein og ikke et kulhydrat',
           'Amylase bliver brugt op, før den når cellulosen'],
    hvorfor: 'Begge består af glukose, men glukoserne er bundet forskelligt sammen. Enzymer er specifikke.'
  },
  {
    emne: 'brug', spm: 'Hvilket enzym skal et mejeri bruge for at lave laktosefri mælk?',
    svar: ['Laktase', 'Lipase', 'Protease', 'Amylase'],
    hvorfor: 'Laktase deler laktose til glukose og galaktose. Navnet viser, hvad enzymet virker på.'
  },
  {
    emne: 'brug', spm: 'Hvorfor skal uld ikke vaskes med et vaskemiddel, der indeholder protease?',
    svar: ['Uld er protein, så enzymet kan nedbryde fibrene',
           'Uld er fedt, så enzymet kan opløse fibrene',
           'Protease virker kun, når der er bomuld i vaskemaskinen',
           'Uld får protease til at denaturere'],
    hvorfor: 'Protease spalter proteiner. Den kan ikke se forskel på æggepletten og ulden.'
  }
];

const bland = liste => {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--){
    const j = Math.floor(Math.random() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
};

/* ── Figurer til de spørgsmål, der har en ─────────────── */
function tegnFigur(svg, type){
  svg.textContent = '';
  if (type === 'ep'){
    svg.setAttribute('viewBox', '40 80 320 232');
    svg.setAttribute('aria-label', 'Enzym med et blåt og et gult stof i det aktive sted. Der er ingen binding mellem dem.');
    figur(svg, false, 5)(2, 'ned');
    return;
  }
  const B = 420, H = 150, V = 34, T = 18, N = 34;
  svg.setAttribute('viewBox', `0 0 ${B} ${H}`);
  const ids = type === 'temp' ? ['temp'] : ['pepsin', 'amylase', 'trypsin'];
  const k0 = KURVER[ids[0]];
  const X = x => V + (x - k0.min) / (k0.max - k0.min) * (B - V - 10);
  const Y = v => H - N - v / 100 * (H - N - T);
  ny(svg, 'path', { d: `M${V},${T - 6} L${V},${Y(0)} L${B - 10},${Y(0)}`, class: 'akse' });
  for (let x = k0.min; x <= k0.max; x += type === 'temp' ? 10 : 1){
    ny(svg, 'text', { x: X(x), y: Y(0) + 14, class: 'tik', 'text-anchor': 'middle' }, String(x));
  }
  ny(svg, 'text', { x: (V + B) / 2, y: H - 3, class: 'titel', 'text-anchor': 'middle' }, k0.akse);
  ny(svg, 'text', { x: 12, y: (T + Y(0)) / 2, class: 'titel', 'text-anchor': 'middle',
    transform: `rotate(-90 12 ${(T + Y(0)) / 2})` }, 'Hastighed');
  ids.forEach((id, i) => {
    const k = KURVER[id];
    let d = '';
    for (let n = 0; n <= 160; n++){
      const x = k.min + (k.max - k.min) * n / 160;
      d += (n ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(hastighed(k, x)).toFixed(1);
    }
    ny(svg, 'path', { d, class: 'kurve k' + i });
    // B og C ligger tæt: bogstaverne rykkes til hver sin side
    if (type === 'ph') ny(svg, 'text', { x: X(k.optimum) + [0, -9, 9][i], y: T - 4, class: 'bogstav', 'text-anchor': 'middle' }, 'ABC'[i]);
  });
  svg.setAttribute('aria-label', type === 'temp'
    ? 'Graf: hastigheden stiger jævnt med temperaturen til en top omkring 37 til 40 grader og falder så brat.'
    : 'Graf med tre kurver over hastighed mod pH. A har sin top ved pH 2, B ved pH 7 og C ved pH 8.');
}

const SAET = {
  c: { emner: EMNER, spm: SPOERGSMAAL, tegn: tegnFigur },
  b: { emner: EMNER_B, spm: SPOERGSMAAL_B, tegn: tegnFigurB }
};

export function startQuiz(){
  const gemt = {};                            // hvor langt eleven er på hvert niveau
  const forfra = () => ({ nr: 0, svar: [], orden: null, slut: false });
  let niveau = null, t = null;

  const spm = () => SAET[niveau].spm;
  const rigtige = () => t.svar.map((s, i) => s === spm()[i].svar[0]);

  function visSpoergsmaal(){
    const q = spm()[t.nr];
    el('q-slut').hidden = true;
    el('q-spil').hidden = false;
    el('q-nr').textContent = `Spørgsmål ${t.nr + 1} af ${spm().length} · ${SAET[niveau].emner[q.emne].navn}`;
    el('q-spm').textContent = q.spm;
    const svg = el('q-figur');
    svg.toggleAttribute('hidden', !q.figur);
    if (q.figur) SAET[niveau].tegn(svg, q.figur);

    const boks = el('q-svar');
    boks.textContent = '';
    boks.classList.toggle('korte', q.svar.every(s => s.length < 12));
    t.orden ||= q.orden || bland(q.svar);
    t.orden.forEach(tekst => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'q-knap';
      b.textContent = tekst;
      b.addEventListener('click', () => besvar(tekst));
      boks.appendChild(b);
    });
    el('q-forklaring').textContent = '';
    el('q-naeste').classList.add('skjult');
    el('q-naeste').textContent = t.nr === spm().length - 1 ? 'Se resultatet' : 'Næste ›';
    if (t.svar.length > t.nr) visDom();
    visPrikker();
  }

  function visDom(){
    const q = spm()[t.nr], valgt = t.svar[t.nr];
    el('q-svar').querySelectorAll('button').forEach(b => {
      b.setAttribute('aria-disabled', 'true');
      if (b.textContent === q.svar[0]) b.dataset.dom = 'rigtig';
      else if (b.textContent === valgt) b.dataset.dom = 'forkert';
    });
    el('q-forklaring').textContent = (valgt === q.svar[0] ? 'Rigtigt. ' : 'Ikke helt. ') + q.hvorfor;
    el('q-naeste').classList.remove('skjult');
  }

  function besvar(tekst){
    if (t.svar.length > t.nr) return;         // kun første svar tæller
    t.svar.push(tekst);
    visDom();
    visPrikker();
    el('q-naeste').focus({ preventScroll: true });
  }

  function visPrikker(){
    const r = rigtige();
    el('q-prikker').textContent = '';
    spm().forEach((_, i) => {
      const li = document.createElement('li');
      if (i < r.length){
        li.className = r[i] ? 'rigtig' : 'forkert';
        li.textContent = r[i] ? '✓' : '✗';
      }
      if (i === t.nr) li.classList.add('nu');
      el('q-prikker').appendChild(li);
    });
  }

  function visResultat(){
    const r = rigtige();
    el('q-spil').hidden = true;
    el('q-slut').hidden = false;
    el('q-nr').textContent = 'Resultat';
    el('q-point').textContent = `Du svarede rigtigt på ${r.filter(Boolean).length} af ${spm().length}`;
    const liste = el('q-emner');
    liste.textContent = '';
    for (const [id, emne] of Object.entries(SAET[niveau].emner)){
      const mine = spm().map((q, i) => q.emne === id ? r[i] : null).filter(x => x !== null);
      const ok = mine.filter(Boolean).length;
      const li = document.createElement('li');
      const navn = document.createElement('strong');
      navn.textContent = emne.navn;
      li.append(navn, ` ${ok} af ${mine.length}`);
      if (ok < mine.length){
        const a = document.createElement('a');
        a.href = emne.link;
        a.textContent = 'Se det igen';
        li.append(a);
      }
      liste.appendChild(li);
    }
    visPrikker();
  }

  el('q-naeste').addEventListener('click', () => {
    if (t.nr === spm().length - 1){
      t.slut = true;
      visResultat();
      el('q-point').focus({ preventScroll: true });
      return;
    }
    t.nr++;
    t.orden = null;
    visSpoergsmaal();
    el('q-spm').focus({ preventScroll: true });
  });
  el('q-forfra').addEventListener('click', () => {
    t = gemt[niveau] = forfra();
    visSpoergsmaal();
    el('q-spm').focus({ preventScroll: true });
  });

  return {
    vis(valgt){
      if (valgt === niveau) return;
      niveau = valgt;
      t = gemt[niveau] ||= forfra();
      if (t.slut) visResultat();
      else visSpoergsmaal();
    }
  };
}
