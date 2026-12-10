// Fanen «Quiz»: 16 spørgsmål til de fem faner, fire af dem med en lille figur
// (krydsningsskema, to stamtavler og en blodtypeprøve). De forkerte svar er
// typiske misforståelser, fx at dominant betyder almindelig, at 3:1 betyder
// præcis ét af fire børn, og at codominans er en blanding. Quizzen kører i den
// fælles motor i ../faelles/quiz.js; det rigtige svar står først i svar.
import { startQuiz as startFaellesQuiz } from '../faelles/quiz.js';
import { ny, stamtegn } from './figur.js';

const STREG = { stroke: '#17211F', 'stroke-width': 2.5, 'stroke-linejoin': 'round' };
const OPHAV = { mor: '#F7A8BF', far: '#8FD0F2' };

/* alleler i kursiv som i resten af siden */
const al = s => `<i class="al">${s}</i>`;
const IA = 'I<sup>A</sup>', IB = 'I<sup>B</sup>';
const X = a => `X<sup>${al(a)}</sup>`;

const EMNER = {
  begreber:   { navn: 'Begreberne', link: '#niveau=c' },
  forloeb:    { navn: 'Nedarvningen', link: '#niveau=c&del=forloeb' },
  skema:      { navn: 'Krydsningsskema', link: '#niveau=c&del=skema' },
  stamtavler: { navn: 'Stamtavler', link: '#niveau=c&del=stamtavler' },
  blodtyper:  { navn: 'Blodtyper', link: '#niveau=c&del=blodtyper' }
};

const PROCENT = ['0 %', '25 %', '50 %', '75 %', '100 %'];

export const SPOERGSMAAL = [
  {
    emne: 'begreber', spm: 'Hvad er en allel?',
    svar: ['En udgave af et gen',
           'Et kromosom fra den ene forælder',
           'Den egenskab, man kan se, fx hudfarven',
           'Det enzym, genet koder for'],
    hvorfor: `Et gen kan findes i flere udgaver, alleler. ${al('A')} giver tyrosinase, der virker; ${al('a')} giver tyrosinase, der ikke virker. Begge sidder samme sted på kromosomet.`
  },
  {
    emne: 'begreber', spm: 'Hvad er forskellen på genotype og fænotype?',
    svar: ['Genotypen er de to alleler, fænotypen er den egenskab, der ses',
           'Genotypen er den egenskab, der ses, fænotypen er de to alleler',
           'Genotypen kommer fra mor, fænotypen fra far',
           'Det er to ord for det samme'],
    hvorfor: `Genotypen er allelerne, fx ${al('Aa')}. Fænotypen er det, man kan se eller måle, fx at personen danner pigment. ${al('AA')} og ${al('Aa')} har forskellig genotype, men samme fænotype.`
  },
  {
    emne: 'begreber', spm: `Hvad betyder det, at ${al('A')} er dominant over ${al('a')}?`,
    svar: [`Én ${al('A')} er nok til, at det ses: ${al('Aa')} ligner ${al('AA')}`,
           `${al('A')} er den mest almindelige allel i befolkningen`,
           `${al('A')} fortrænger ${al('a')}, så ${al('a')} forsvinder fra cellen`,
           `${al('A')} bliver oftere givet videre til børnene end ${al('a')}`],
    hvorfor: `Dominant handler kun om, hvad der ses hos en heterozygot. Det siger intet om, hvor almindelig allelen er: ekstra fingre er dominant, men sjælden. ${al('a')} er stadig i cellen og gives videre til halvdelen af kønscellerne.`
  },
  {
    emne: 'forloeb', spm: 'Hvor mange alleler for ét gen er der i en ægcelle eller en sædcelle?',
    svar: ['Én', 'To', 'Fire', 'Det afhænger af, om allelen er dominant'],
    hvorfor: 'Kønscellen får kun ét kromosom fra hvert par og dermed én allel. Ved befrugtningen bliver det to igen: én fra mor og én fra far. Det er Mendels 1. lov.'
  },
  {
    emne: 'forloeb', spm: 'Mor og far har ikke albinisme, men de får et barn med albinisme. Hvilke genotyper har forældrene?',
    svar: [`Begge er ${al('Aa')}`, `Begge er ${al('AA')}`, `Mor er ${al('Aa')}, far er ${al('AA')}`, `Begge er ${al('aa')}`],
    hvorfor: `Barnet er ${al('aa')} og har fået ét ${al('a')} fra hver forælder. Forældrene danner pigment, så de har også et ${al('A')}. Begge er ${al('Aa')}: bærere.`
  },
  {
    emne: 'forloeb', spm: 'Hvorfor er rødgrøn farveblindhed meget mere almindelig hos drenge end hos piger?',
    svar: [`En dreng har kun ét X, så ét ${al('a')} er nok`,
           'Genet sidder på Y-kromosomet',
           'En dreng får sit X fra sin far',
           'Allelen er dominant hos drenge og recessiv hos piger'],
    hvorfor: `Genet sidder på X. En dreng har ét X fra sin mor og et Y uden genet, så ${X('a')}Y er farveblind. En pige skal have ${X('a')} på begge sine X.`
  },
  {
    emne: 'skema', spm: `Skemaet viser mor ${al('Aa')} og far ${al('aa')}. Hvor stor er chancen for, at et barn får albinisme?`,
    figur: 'skema', svar: ['50 %', '25 %', '75 %', '0 %'], orden: PROCENT.slice(0, 4),
    hvorfor: `To af de fire felter er ${al('aa')}. Felterne er lige sandsynlige, så chancen er 2 af 4 = 50 % for hvert barn.`
  },
  {
    emne: 'skema', spm: `To forældre er begge ${al('Aa')}. Hvor stor en andel af børnene forventes at være bærere (${al('Aa')})?`,
    svar: ['50 %', '25 %', '75 %', '100 %'], orden: PROCENT.slice(1),
    hvorfor: `Skemaet har 1 ${al('AA')}, 2 ${al('Aa')} og 1 ${al('aa')}. To af fire felter er ${al('Aa')}: 50 %. De 75 % er alle, der danner pigment: ${al('AA')} og de to ${al('Aa')}.`
  },
  {
    emne: 'skema', spm: `To forældre er begge ${al('Aa')} og får fire børn. Hvad kan man sige om, hvor mange af dem der får albinisme?`,
    svar: ['Hvert barn har en risiko på 25 %, så det kan være alt fra 0 til 4',
           'Præcis ét af de fire børn får albinisme',
           'Får det første barn albinisme, får de tre næste det ikke',
           'Ingen af dem, for forældrene har det ikke selv'],
    hvorfor: '3:1 er det forhold, man forventer blandt mange børn. Hver befrugtning er en ny chance på 25 %, og de tidligere børn ændrer ikke på den. I en familie med fire børn bliver det præcis 3 og 1 i kun ca. 42 % af tilfældene.'
  },
  {
    emne: 'stamtavler', spm: 'To forældre uden egenskaben får en datter med den. Hvilken arvegang passer?',
    figur: 'stam-rec', svar: ['Recessiv', 'Dominant', 'X-bunden recessiv', 'Alle tre'],
    orden: ['Dominant', 'Recessiv', 'X-bunden recessiv', 'Alle tre'],
    hvorfor: `Dominant passer ikke: så skulle en af forældrene have egenskaben. X-bunden recessiv passer heller ikke: datteren skulle have ${X('a')} fra sin far, og så havde han den selv. Altså recessiv, og begge forældre er ${al('Aa')}.`
  },
  {
    emne: 'stamtavler', spm: 'Egenskaben er dominant. Hvilken genotype har faren?',
    figur: 'stam-dom', svar: [al('Aa'), al('AA'), al('aa')], orden: [al('AA'), al('Aa'), al('aa')],
    hvorfor: `Faren har egenskaben, så han har mindst ét ${al('A')}. Datteren uden egenskaben er ${al('aa')} og har fået et ${al('a')} fra ham. Altså ${al('Aa')}.`
  },
  {
    emne: 'stamtavler', spm: 'Egenskaben er X-bunden recessiv. En mand med egenskaben får børn med en kvinde, der ikke er bærer. Hvem af børnene får egenskaben?',
    svar: ['Ingen, men alle døtrene bliver bærere',
           'Alle sønnerne',
           'Halvdelen af sønnerne',
           'Alle børnene'],
    hvorfor: `Sønnerne får fars Y og mors ${X('A')}: de er raske. Døtrene får fars ${X('a')} og mors ${X('A')}: ${X('A')}${X('a')}, bærere uden egenskaben.`
  },
  {
    emne: 'blodtyper', spm: `Mor er ${al(IA + 'i')}, og far er ${al(IB + 'i')}. Hvilke blodtyper kan deres børn få?`,
    svar: ['A, B, AB og 0', 'Kun A og B', 'Kun AB', 'A, B og AB, men ikke 0'],
    hvorfor: `Skemaet har ${al(IA + IB)} (AB), ${al(IA + 'i')} (A), ${al(IB + 'i')} (B) og ${al('ii')} (0): alle fire, hver med 25 %.`
  },
  {
    emne: 'blodtyper', spm: `Hvad betyder det, at ${al(IA)} og ${al(IB)} er codominante?`,
    svar: [`Begge ses hos en person med ${al(IA + IB)}: der er både A- og B-antigen`,
           `${al(IA)} vinder over ${al(IB)}, så personen får type A`,
           'De giver en blanding: et antigen midt imellem A og B',
           `De er begge recessive i forhold til ${al('i')}`],
    hvorfor: `Hos ${al(IA + IB)} laver begge alleler deres enzym, så der sidder både A- og B-antigen på blodlegemet: type AB. Ingen af dem skjuler den anden, og der er ingen blanding.`
  },
  {
    emne: 'blodtyper', spm: 'Kan en mor med type AB få et barn med type 0?',
    svar: [`Nej, barnet får altid ${al(IA)} eller ${al(IB)} fra hende`,
           'Ja, hvis faren har type 0',
           'Ja, med 25 % sandsynlighed',
           'Ja, hvis barnet er en dreng'],
    hvorfor: `Type 0 er ${al('ii')}, og barnet skal have et ${al('i')} fra hver forælder. Mor er ${al(IA + IB)} og har intet ${al('i')}.`
  },
  {
    emne: 'blodtyper', spm: 'Prøven viser, hvor blodet klumper. Hvilken blodtype er det?',
    figur: 'proeve', svar: ['A+', 'B+', 'A−', 'AB+'], orden: ['A+', 'A−', 'B+', 'AB+'],
    hvorfor: 'Klumper med anti-A: der er A-antigen. Ingen klumper med anti-B: intet B-antigen. Klumper med anti-D: RhD-positiv. Altså A+.'
  }
];

/* ── figurer ─────────────────────────────────────────── */

function tekst(svg, x, y, t, klasse = 'etik', anker = 'middle'){
  return ny(svg, 'text', { x, y, class: klasse, 'text-anchor': anker }, t);
}

/* krydsningsskema Aa × aa: mors ægceller ud for rækkerne, fars sædceller over kolonnerne */
function skema(svg){
  svg.setAttribute('viewBox', '0 0 400 226');
  svg.setAttribute('aria-label', 'Krydsningsskema. Mor Aa giver ægceller med A og a, far aa giver sædceller med a og a. Felterne: Aa, Aa, aa og aa.');
  tekst(svg, 268, 18, 'sædceller fra far (aa)');
  tekst(svg, 64, 122, 'ægceller', 'etik', 'middle');
  tekst(svg, 64, 142, 'fra mor (Aa)', 'etik', 'middle');
  const mor = ['A', 'a'], far = ['a', 'a'];
  far.forEach((a, j) => {
    ny(svg, 'circle', { cx: 222 + j * 92, cy: 44, r: 17, fill: OPHAV.far, ...STREG });
    tekst(svg, 222 + j * 92, 51, a, 'allel');
  });
  mor.forEach((a, i) => {
    ny(svg, 'circle', { cx: 148, cy: 104 + i * 80, r: 17, fill: OPHAV.mor, ...STREG });
    tekst(svg, 148, 111 + i * 80, a, 'allel');
    far.forEach((b, j) => {
      ny(svg, 'rect', { x: 179 + j * 92, y: 70 + i * 80, width: 86, height: 72, rx: 10, fill: '#FFFFFF', ...STREG });
      tekst(svg, 222 + j * 92, 115 + i * 80, a + b, 'geno');
    });
  });
}

/* lille stamtavle: far og mor øverst, en søn og en datter under */
function stamtavle(svg, far, mor, soen, datter){
  svg.setAttribute('viewBox', '60 16 290 156');
  ny(svg, 'path', { d: 'M168,44 H232 M200,44 V100 M150,100 H250 M150,100 V128 M250,100 V126', fill: 'none', ...STREG });
  stamtegn(ny(svg, 'g', { transform: 'translate(150 44)' }), true, far);
  stamtegn(ny(svg, 'g', { transform: 'translate(250 44)' }), false, mor);
  stamtegn(ny(svg, 'g', { transform: 'translate(150 146)' }), true, soen);
  stamtegn(ny(svg, 'g', { transform: 'translate(250 146)' }), false, datter);
  tekst(svg, 112, 50, 'Far', 'etik', 'end');
  tekst(svg, 288, 50, 'Mor', 'etik', 'start');
  tekst(svg, 112, 152, 'Søn', 'etik', 'end');
  tekst(svg, 288, 152, 'Datter', 'etik', 'start');
}

/* blodtypeprøve: klumper med anti-A og anti-D, jævn med anti-B */
function proeve(svg){
  svg.setAttribute('viewBox', '22 10 316 186');
  svg.setAttribute('aria-label', 'Blodtypeprøve med tre felter. Anti-A: klumper. Anti-B: jævn, ingen klumper. Anti-D: klumper.');
  const klump = { A: true, B: false, D: true };
  ['A', 'B', 'D'].forEach((a, i) => {
    const x = 80 + i * 120, y = 100;
    tekst(svg, x, 30, `anti-${a}`);
    if (klump[a]){
      ny(svg, 'circle', { cx: x, cy: y, r: 48, fill: '#F6D3CF', ...STREG });
      // faste klumper, så figuren er den samme hver gang
      [[-20, -18], [8, -26], [24, -4], [-6, 2], [-26, 14], [12, 20], [-8, 28], [28, 22]].forEach(([dx, dy], k) => {
        for (let n = 0; n < 6; n++){
          const v = n * 1.05 + k, r = 3 + (n % 3) * 1.6;
          ny(svg, 'circle', { cx: x + dx + Math.cos(v) * r, cy: y + dy + Math.sin(v) * r, r: 3.4, fill: '#B9312E' });
        }
      });
    } else {
      ny(svg, 'circle', { cx: x, cy: y, r: 48, fill: '#D9534F', ...STREG });
    }
    tekst(svg, x, 182, klump[a] ? '+ klumper' : '− jævn');
  });
}

function tegnFigur(svg, type){
  svg.textContent = '';
  if (type === 'skema') skema(svg);
  if (type === 'stam-rec'){
    stamtavle(svg, false, false, false, true);
    svg.setAttribute('aria-label', 'Stamtavle: far og mor har ikke egenskaben. Sønnen har den ikke, datteren har den.');
  }
  if (type === 'stam-dom'){
    stamtavle(svg, true, false, true, false);
    svg.setAttribute('aria-label', 'Stamtavle: far har egenskaben, mor har den ikke. Sønnen har den, datteren har den ikke.');
  }
  if (type === 'proeve') proeve(svg);
}

export const startQuiz = () => startFaellesQuiz({ c: { emner: EMNER, spm: SPOERGSMAAL, tegn: tegnFigur } });
