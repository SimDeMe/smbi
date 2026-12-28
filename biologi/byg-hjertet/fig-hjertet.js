// Hjertet skåret igennem og set forfra, som i lærebøgerne. Hjertets højre side
// ligger derfor til venstre i billedet.
//
// Sådan hænger rør og kamre sammen:
// - Hvert hulrum har kanaler gennem væggen ud til hjertets kant, præcis lige så
//   brede og placeret som karret udenfor. Karrene tegnes BAG væggen, så røret
//   fortsætter ud fra kanalen uden spring.
// - Hulrum, kanaler og rør får samme indre skygge (filteret hj-indre), der følger
//   den samlede form. Derfor ses ingen kant, hvor kanal og rør eller kanal og
//   hulrum mødes.
// - Forkammer og kammer på samme side er ét sammenhængende hulrum, klippet i
//   to ved klapringen. Så er der ingen søm, hvor blodet løber igennem.
// - Rør og hulrum har samme flade farve: rød for iltrigt, blå for iltfattigt blod.
import { glat } from '../../byg-motor/tegn.js';
import { F, defs, stroemPil, lille } from './tegning.js';

const r1 = (v) => Math.round(v * 10) / 10;
const BLAA = { farve: F.iltfattig, kant: F.iltfattigMoerk, lys: F.iltfattigLys };
const ROED = { farve: F.iltrig, kant: F.iltrigMoerk, lys: F.iltrigLys };

/** Blodets bane som flade striber (uden kant). Bruges både i rør og i hulrummenes kanaler. */
const bane = (stykker, farve) => stykker.map(([d, b]) => `<path d="${d}" fill="none" stroke="${farve}" stroke-width="${b}"/>`).join('');
/** Blodkar som rør: mørk kant og blodets farve med samme indre skygge som hulrummene.
 *  Alle kanter tegnes før al farve, så grenene flyder sammen uden søm. */
const kar = (stykker, t) => stykker.map(([d, b]) => `<path d="${d}" fill="none" stroke="${t.kant}" stroke-width="${b + 6}"/>`).join('')
  + `<g filter="url(#hj-indre)">${bane(stykker, t.farve)}</g>`;
/** Et overskåret kar set på skrå: en flad ellipse for enden. v er karrets retning i grader. */
const ende = (x, y, b, v, t) => `<g transform="translate(${x} ${y}) rotate(${v - 90})">
  <ellipse rx="${(b + 6) / 2}" ry="${r1(b * 0.2 + 3)}" fill="${t.farve}" stroke="${t.kant}" stroke-width="3"/>
  <ellipse rx="${r1(b / 2 - 3)}" ry="${r1(b * 0.12)}" fill="${t.kant}" opacity=".7"/></g>`;

// ── Hjertets omrids (muskelvæggen) ──────────────────────────
const omrids = glat([[396, 230], [440, 236], [494, 245], [551, 244], [610, 236], [660, 240], [692, 262],
  [708, 306], [718, 370], [722, 452], [712, 536], [684, 608], [640, 652], [586, 664], [520, 638],
  [460, 612], [400, 574], [358, 532], [328, 500], [316, 440], [314, 370], [316, 310], [330, 262], [360, 238]]);

// ── Hulrummene ──────────────────────────────────────────────
// Højre side: forkammer, klapring, kammer og udløbet op til lungearterien.
const hoejre = glat([[380, 256], [420, 252], [450, 266], [460, 306], [460, 360], [458, 410], [456, 444],
  [468, 456], [474, 420], [474, 330], [474, 290], [477, 266], [511, 266], [514, 290], [516, 350],
  [518, 420], [520, 480], [518, 540], [510, 584], [482, 592], [452, 582], [426, 560], [412, 522],
  [406, 466], [404, 454], [390, 476], [376, 490], [344, 490], [336, 460], [334, 400], [336, 340], [348, 284]]);
// Venstre side: forkammer, klapring, kammer og udløbet op til aorta.
const venstre = glat([[612, 256], [660, 252], [688, 270], [696, 304], [690, 336], [668, 352], [656, 372],
  [670, 392], [678, 440], [674, 520], [654, 584], [622, 616], [594, 612], [574, 576], [562, 510],
  [558, 440], [548, 400], [540, 366], [542, 346], [562, 342], [580, 356], [604, 374], [604, 352],
  [592, 322], [592, 284]]);

// klip langs klapringene: forkammer ovenfor, kammer nedenfor
const klip = `<defs>
  <clipPath id="hj-k-hfk"><path d="M300 140 H470 V446 L404 454 V640 H300Z"/></clipPath>
  <clipPath id="hj-k-hk"><path d="M300 640 H404 V454 L470 446 V140 H560 V700 H300Z"/></clipPath>
  <clipPath id="hj-k-vfk"><rect x="586" y="140" width="200" height="228"/></clipPath>
  <clipPath id="hj-k-vk"><path d="M520 140 H586 V368 H786 V700 H520Z"/></clipPath>
  <clipPath id="hj-k-h"><path d="${hoejre}"/></clipPath>
  <clipPath id="hj-k-hjerte"><path d="${omrids}" transform="translate(518 450) scale(1.012) translate(-518 -450)"/></clipPath>
  <clipPath id="hj-k-v"><path d="${venstre}"/></clipPath>
  <filter id="hj-indre" filterUnits="userSpaceOnUse" x="0" y="0" width="1000" height="700">
    <feComponentTransfer in="SourceAlpha" result="ude"><feFuncA type="table" tableValues="1 0"/></feComponentTransfer>
    <feGaussianBlur in="ude" stdDeviation="5.5"/>
    <feComposite in2="SourceAlpha" operator="in" result="kant"/>
    <feFlood flood-color="#000" flood-opacity=".5"/><feComposite in2="kant" operator="in" result="skygge"/>
    <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="skygge"/></feMerge>
  </filter>
  <radialGradient id="hj-muskel-u" gradientUnits="userSpaceOnUse" cx="460" cy="340" r="430">
    <stop offset="0" stop-color="${F.muskelLys}"/><stop offset=".55" stop-color="${F.muskel}"/><stop offset="1" stop-color="#CF8579"/>
  </radialGradient>
</defs>`;

// Kanalerne gennem væggen: samme midterlinje og bredde som karret udenfor. De stikker
// ud over hjertets kant og klippes af den, så de ender præcis ved kanten.
const kanalerH = [['M395 270 V196', 42], ['M360 470 V610', 40], ['M494 280 V206', 38]];
const kanalerV = [['M551 354 V206', 42], ['M676 280 H746', 22], ['M676 322 H746', 22]];
// Et hulrum med sine kanaler: flad blodfarve og en blød skygge inden for kanten af den samlede form.
const hulrum = (d, kanaler, del, t) => `<g clip-path="url(#hj-k-${del})"><g clip-path="url(#hj-k-hjerte)">
  <g filter="url(#hj-indre)"><path d="${d}" fill="${t.farve}"/>${bane(kanaler, t.farve)}</g></g></g>`;
// klapringen: en svag stiplet linje, der skiller forkammer fra kammer, før klapperne er sat på
const ring = (d, t) => `<path d="${d}" fill="none" stroke="${t.kant}" stroke-width="2.5" stroke-dasharray="5 5" stroke-linecap="round" opacity=".55"/>`;

// ── Skillevæggen mellem kamrene ─────────────────────────────
// Tegnes før kamrene, så de dækker dens sider: det, der ses, er netop muskelen imellem.
const skillevaegSti = 'M506 330 Q528 318 548 340 L556 440 L566 520 Q576 574 600 616 Q556 624 516 594 Q504 560 510 480Z';
const skillevaeg = `<path d="${skillevaegSti}" fill="url(#hj-fibre)" stroke="${F.muskelMoerk}" stroke-width="1.5" stroke-opacity=".6"/>`;

// ── Karrene ─────────────────────────────────────────────────
// Lungearterien: op fra højre kammer, foran aorta, deler sig under aortabuen.
// Grenen til højre lunge løber bag aorta og øvre hulvene.
const laTrunk = 'M494 262 V240 C494 205 540 186 614 180';
const laVenstreGren = 'M614 180 C660 176 712 176 772 178';
const laHoejreGren = 'M614 182 C540 184 420 188 264 192';
const lungearterieBag = kar([[laHoejreGren, 34]], BLAA) + ende(264, 192, 34, 180, BLAA)
  + stroemPil(304, 191, 180) + lille(268, 228, 'til lungen', F.iltfattigMoerk, 'start');
const lungearterieForan = kar([[laTrunk + laVenstreGren.replace('M614 180', ''), 38]], BLAA) + ende(772, 178, 38, 0, BLAA)
  + stroemPil(522, 208, -42) + stroemPil(740, 177, 0)
  + lille(714, 152, 'til lungen', F.iltfattigMoerk, 'start');

// Aorta: op fra venstre kammer, buen over og ned bag hjertet.
const aortaSti = 'M551 262 V150 C551 92 584 74 622 74 C664 74 684 104 684 150 V300';
const aorta = kar([['M588 96 L580 26', 20], ['M624 90 V22', 18], ['M660 98 L676 28', 18], [aortaSti, 42]], ROED)
  + ende(580, 26, 20, -96, ROED) + ende(624, 22, 18, -90, ROED) + ende(676, 28, 18, -77, ROED)
  + stroemPil(612, 74, 0) + stroemPil(684, 236, 90)
  + lille(694, 30, 'til hoved og arme', F.iltrigMoerk, 'start');

// Hulvenerne: øvre fra hoved og arme, nedre fra underkroppen.
const hulvener = kar([['M395 24 V250', 42], ['M360 690 V520', 40]], BLAA) + ende(395, 24, 42, 90, BLAA)
  + stroemPil(395, 130, 90) + stroemPil(360, 626, -90)
  + lille(426, 34, 'fra hoved og arme', F.iltfattigMoerk, 'start') + lille(392, 668, 'fra underkroppen', F.iltfattigMoerk, 'start');

// Lungevenerne: to fra venstre lunge; dem fra højre lunge går bag hjertet og ses ikke.
const lvOver = 'M772 270 C744 270 734 280 712 280 H680';
const lvUnder = 'M772 334 C744 334 734 322 712 322 H680';
const lungevener = kar([[lvOver, 22], [lvUnder, 22]], ROED) + ende(772, 270, 22, 180, ROED) + ende(772, 334, 22, 180, ROED)
  + stroemPil(746, 271, 180) + stroemPil(746, 333, 180)
  + lille(726, 366, 'fra lungen', F.iltrigMoerk, 'start');

// ── Klapperne ───────────────────────────────────────────────
const sejl = (x, y, v) => `<path d="M${x} ${y} q${v * 6} 22 ${v * 2} 46 q${v * 8} -4 ${v * 18} -34 q${-v * 4} -8 ${-v * 20} -12Z"
  fill="${F.klap}" stroke="${F.klapKant}" stroke-width="2" stroke-linejoin="round"/>`;
const sejlklapper = sejl(408, 452, 1) + sejl(454, 446, -1) + sejl(607, 364, 1) + sejl(655, 364, -1);
// papillærmusklerne vokser op fra kammerets bund; foden går i ét med væggen
const papil = (x, y) => `<path d="M${x - 17} ${y + 44} Q${x - 12} ${y + 2} ${x} ${y - 16} Q${x + 12} ${y + 2} ${x + 17} ${y + 44}Z" fill="url(#hj-muskel-u)"/>
  <path d="M${x - 17} ${y + 44} Q${x - 12} ${y + 2} ${x} ${y - 16} Q${x + 12} ${y + 2} ${x + 17} ${y + 44}" fill="none" stroke="${F.muskelMoerk}" stroke-width="2"/>`;
const traadSti = [[[410, 498], [418, 490]], [450, 542], [[452, 492], [444, 484]], [490, 554],
  [[609, 410], [618, 402]], [600, 556], [[653, 410], [644, 402]], [648, 532]];
let traadD = '';
for (let i = 0; i < traadSti.length; i += 2) for (const [x, y] of traadSti[i]) traadD += `M${x} ${y} L${traadSti[i + 1][0]} ${traadSti[i + 1][1]} `;
const senetraade = `<g clip-path="url(#hj-k-h)">${papil(450, 556) + papil(490, 568)}</g>`
  + `<g clip-path="url(#hj-k-v)">${papil(600, 570) + papil(648, 546)}</g>`
  + `<path d="${traadD}" stroke="#FBF3DC" stroke-width="2.4" stroke-linecap="round" fill="none"/>
     <path d="${traadD}" stroke="${F.klapKant}" stroke-width=".8" stroke-linecap="round" fill="none"/>`;
// lommeklapperne: tre små lommer ved udgangen til lungearterien og aorta (to ses)
const lomme = (x, y) => `<path transform="translate(${x} ${y})" d="M-20 0 Q-10 -15 0 -2 Q10 -15 20 0 Q10 6 0 4 Q-10 6 -20 0Z"
  fill="${F.klap}" stroke="${F.klapKant}" stroke-width="2" stroke-linejoin="round"/>`;
const lommeklapper = lomme(494, 276) + lomme(551, 348);

// ── Sidste lag: træk et blodlegeme gennem hjertet ──────────
// Blodet kommer gennem hjertet to gange. Turen gennem lungen er ikke tegnet: cellen
// forsvinder ud ad lungearterien og kommer ind igen gennem lungevenerne.
const vaegFejl = 'Skillevæggen holder hjertets to sider adskilt. Der er ingen åbning, så iltfattigt og iltrigt blod blandes ikke.';
const sejlFejl = 'Sejlklappen lukker, når kammeret trækker sig sammen. Senetrådene holder den, så den ikke slår op i forkammeret.';
const lommeFejl = 'Lommeklappen lukker, når kammeret slapper af. Lommerne fyldes med blod og presses sammen, så blodet ikke løber tilbage.';
const rejse = {
  opgave: 'Træk blodlegemet gennem hjertet i den rigtige retning, hele vejen ud i kroppen. Eller vælg vejen her:',
  start: 'hulvene', slut: ['hoved', 'underkrop'], ilt: 75,
  knuder: {
    hulvene: { x: 395, y: 44, rum: [373, 44, 0], navn: 'den øvre hulvene', tekst: 'Blodlegemet kommer fra hoved og arme, hvor det har afleveret ilt. Træk det ind i hjertet.' },
    hfk: { x: 398, y: 372, rum: [356, 356, -20], navn: 'højre forkammer', tekst: 'Højre forkammer: blodet fra kroppen samles her.' },
    hk: { x: 468, y: 532, rum: [462, 510, -25], navn: 'højre hjertekammer', tekst: 'Højre hjertekammer: når det trækker sig sammen, lukker sejlklappen, og blodet presses op.' },
    stamme: { x: 614, y: 181, rum: [572, 174, 22], navn: 'lungearterien', tekst: 'Lungearterien deler sig: én gren til hver lunge.' },
    lungeV: { x: 762, y: 178, rum: [756, 172, -4], navn: 'venstre lunge' },
    lungeH: { x: 276, y: 192, rum: [274, 193, -60], navn: 'højre lunge' },
    lungevene: { x: 766, y: 270, rum: [762, 284, -28], navn: 'lungevenen', tekst: 'Nu er blodlegemet iltrigt. Træk det ind i hjertet igen.' },
    vfk: { x: 642, y: 302, rum: [664, 322, -30], navn: 'venstre forkammer', tekst: 'Venstre forkammer: det iltrige blod fra lungerne kommer ind her.' },
    vk: { x: 615, y: 500, rum: [624, 500, -25], navn: 'venstre hjertekammer', tekst: 'Venstre hjertekammer: den tykkeste væg, for herfra pumpes blodet ud i hele kroppen.' },
    aorta: { x: 551, y: 232, rum: [553, 250, -22], navn: 'aorta', tekst: 'Aorta: herfra fordeles blodet til hele kroppen.' },
    hoved: { x: 581, y: 40, rum: [566, 38, -37], navn: 'en arterie til hoved og arme', tekst: 'Blodlegemet er på vej op til hoved og arme med ilt.' },
    underkrop: { x: 684, y: 296, rum: [676, 232, -110], navn: 'aorta bag hjertet', tekst: 'Blodlegemet er på vej ned til resten af kroppen med ilt.' },
  },
  veje: [
    { fra: 'hulvene', til: 'hfk', sti: 'M395 44 V320 Q395 350 398 372', valg: 'ned gennem hulvenen', rum: [[373, 44, 0], [372, 200, -6], [368, 300, -12], [356, 356, -20]],
      baglaens: { valg: 'tilbage op i hulvenen', fejl: 'Hulvenerne fører blodet ind i hjertet. Trykket bagfra holder hele tiden blodet på vej mod hjertet.' } },
    { fra: 'hfk', sti: 'M398 372 Q370 440 362 540', valg: 'ned i den nedre hulvene', rum: [[356, 356, -20], [346, 420, -18], [340, 470, -16], [336, 560, -15]],
      fejl: 'Den nedre hulvene fører også blod ind i hjertet, nedefra. Blodet kan ikke løbe den vej ud.' },
    { fra: 'hfk', sti: 'M398 372 L600 320', valg: 'over i venstre forkammer', rum: [[356, 356, -20], [640, 322, -30]], fejl: vaegFejl },
    { fra: 'hfk', til: 'hk', sti: 'M398 372 Q426 420 434 452 Q444 502 468 532', valg: 'ned gennem sejlklappen', klap: [434, 450], klapRum: [405, 424, -16],
      rum: [[356, 356, -20], [405, 424, -16], [438, 468, -20], [462, 510, -25]],
      baglaens: { valg: 'tilbage op i højre forkammer', fejl: sejlFejl } },
    { fra: 'hk', sti: 'M468 532 L620 520', valg: 'over i venstre hjertekammer', rum: [[462, 510, -25], [620, 505, -25]], fejl: vaegFejl },
    { fra: 'hk', til: 'stamme', sti: 'M468 532 Q492 480 494 400 V240 C494 205 540 186 614 181', valg: 'op gennem lommeklappen', klap: [494, 274], klapRum: [482, 280, 0], pumpeslag: true,
      rum: [[462, 510, -25], [472, 420, -15], [478, 340, -6], [483, 284, 0], [488, 240, 8], [512, 204, 22], [544, 182, 27], [572, 174, 22]],
      baglaens: { valg: 'tilbage ned i højre kammer', fejl: lommeFejl } },
    { fra: 'stamme', til: 'lungeV', sti: 'M614 181 C660 176 712 176 762 178', valg: 'ud til venstre lunge', rum: [[572, 174, 22], [640, 167, 12], [700, 167, 2], [756, 172, -4]] },
    { fra: 'stamme', til: 'lungeH', sti: 'M614 181 C540 184 420 188 276 192', valg: 'ud til højre lunge', rum: [[572, 174, 22], [566, 188, -60], [520, 192, -90], [440, 191, -90], [350, 191, -80], [274, 193, -60]] },
    { fra: 'lungeV', til: 'lungevene', spring: true, ilt: [75, 98], undervejs: 'Blodlegemet er ude i lungen og løber gennem kapillærerne om alveolerne …',
      tekst: 'I lungen har blodlegemet afgivet CO₂ og optaget O₂.' },
    { fra: 'lungeH', til: 'lungevene', spring: true, ilt: [75, 98], undervejs: 'Blodlegemet er ude i lungen og løber gennem kapillærerne om alveolerne …',
      tekst: 'I lungen har blodlegemet afgivet CO₂ og optaget O₂. (Lungevenerne fra højre lunge ligger bag hjertet, så det kommer ind her.)' },
    { fra: 'lungevene', til: 'vfk', sti: 'M766 270 C744 270 734 280 712 280 H662 Q642 280 642 302', valg: 'ind gennem lungevenen', rum: [[762, 284, -28], [735, 287, -32], [700, 298, -36], [664, 322, -30]] },
    { fra: 'vfk', sti: 'M642 302 L440 340', valg: 'over i højre forkammer', rum: [[664, 322, -30], [380, 345, -20]], fejl: vaegFejl },
    { fra: 'vfk', til: 'vk', sti: 'M642 302 Q634 334 632 368 Q627 440 615 500', valg: 'ned gennem sejlklappen', klap: [632, 368], klapRum: [636, 386, -20],
      rum: [[664, 322, -30], [636, 386, -20], [624, 440, -22], [624, 500, -25]],
      baglaens: { valg: 'tilbage op i venstre forkammer', fejl: sejlFejl } },
    { fra: 'vk', sti: 'M615 500 L460 520', valg: 'over i højre hjertekammer', rum: [[624, 500, -25], [470, 505, -25]], fejl: vaegFejl },
    { fra: 'vk', til: 'aorta', sti: 'M615 500 Q580 450 562 404 Q551 380 551 340 V232', valg: 'op gennem lommeklappen', klap: [551, 348], klapRum: [558, 340, -4], pumpeslag: true,
      rum: [[624, 500, -25], [592, 430, -18], [566, 370, -6], [556, 330, -5], [553, 285, -15], [553, 250, -22]],
      baglaens: { valg: 'tilbage ned i venstre kammer', fejl: lommeFejl } },
    { fra: 'aorta', til: 'hoved', sti: 'M551 232 V150 C551 118 562 102 586 96 L581 40', valg: 'op mod hoved og arme', rum: [[553, 250, -22], [552, 170, -34], [562, 118, -38], [574, 84, -42], [566, 38, -37]] },
    { fra: 'aorta', til: 'underkrop', sti: 'M551 232 V150 C551 92 584 74 622 74 C664 74 684 104 684 150 V296', valg: 'over buen og ned i kroppen', rum: [[553, 250, -22], [552, 170, -34], [566, 110, -38], [606, 78, -46], [650, 92, -60], [672, 140, -78], [676, 232, -110]] },
  ],
  opsummering: 'Blodet løb gennem højre side til lungerne og gennem venstre side ud i kroppen. Klapperne åbnede sig fremad og lukkede bagud, og skillevæggen holdt de to sider adskilt. Inde i hjertet ændrede iltmætningen sig ikke; den steg i lungerne.',
};

export default {
  id: 'hjerte',
  navn: 'Hjertet',
  intro: 'Hjertet skåret igennem og set forfra. Hjertets højre side ligger derfor til venstre i billedet. Blå er iltfattigt blod, rød er iltrigt.',
  vb: [1000, 680],
  boks: [238, 42],
  mobilBredde: 720,
  lag: [
    { navn: 'Fire hulrum og en væg', ord: ['hoejreForkammer', 'hoejreKammer', 'venstreForkammer', 'venstreKammer', 'skillevaeg'] },
    { navn: 'Karrene ind og ud', ord: ['hulvener', 'lungearterie', 'lungevener', 'aorta'], ekstra: ['kranspulsaare'],
      ekstraFejl: { kranspulsaare: 'Kranspulsårerne ligger uden på hjertet og forsyner selve hjertemusklen. Ingen af pladserne peger på dem.' } },
    { navn: 'Klapperne holder retningen', ord: ['sejlklapper', 'lommeklapper', 'senetraade'] },
    { navn: 'Send blodet gennem hjertet', ord: [], rejse },
  ],
  // 3D-hjertet (hjerte-visning.js): strømpile og små tekster (`fraVinkel`: skjult, når hjertet er drejet længere til venstre). `rum` her og ved pladser, knuder og
  // veje er [x, y, z] i figurens enheder med z mod beskueren; uden 3D bruges x, y, maal og sti.
  rum: {
    pile: [
      { ord: 'hulvener', fra: [373, 128, 12], til: [373, 158, 12] }, { ord: 'hulvener', fra: [334, 606, 10], til: [334, 576, 10] },
      { ord: 'lungearterie', fra: [340, 191, -58], til: [308, 192, -48] }, { ord: 'lungearterie', fra: [512, 204, 46], til: [534, 188, 50] },
      { ord: 'lungearterie', fra: [704, 167, 20], til: [738, 170, 18] },
      { ord: 'aorta', fra: [552, 152, -10], til: [554, 126, -12] }, { ord: 'aorta', fra: [676, 196, -76], til: [676, 226, -84] },
      { ord: 'lungevener', fra: [762, 284, -12], til: [732, 288, -14] }, { ord: 'lungevener', fra: [762, 349, -12], til: [732, 344, -14] },
      { ord: 'lungevener', fra: [254, 278, -76], til: [280, 280, -82], fraVinkel: -.15 }, { ord: 'lungevener', fra: [254, 342, -80], til: [280, 343, -86], fraVinkel: -.15 },
      { ord: 'hoejreForkammer', fra: [356, 356, -12], til: [372, 388, -12] }, { ord: 'hoejreKammer', fra: [474, 392, -6], til: [477, 360, -4] },
      { ord: 'venstreForkammer', fra: [656, 322, -12], til: [647, 354, -12] }, { ord: 'venstreKammer', fra: [590, 432, -8], til: [577, 402, -4] },
    ],
    tekster: [
      { ord: 'hulvener', ved: [406, 40, -18], linjer: ['fra hoved', 'og arme'] }, { ord: 'hulvener', ved: [368, 668, -18], linjer: ['fra underkroppen'] },
      { ord: 'lungearterie', ved: [262, 236, -62], linjer: ['til lungen'] }, { ord: 'lungearterie', ved: [690, 138, 0], linjer: ['til lungen'] },
      { ord: 'aorta', ved: [682, 26, -60], linjer: ['til hoved', 'og arme'] }, { ord: 'lungevener', ved: [782, 358, -28], linjer: ['fra lungen'] },
    ],
  },
  // Rækkefølgen er dybden: karrene bag hjertet først, så væggen, hulrummene med deres kanaler og klapperne.
  dele: [
    { ord: 'lungearterie', svg: lungearterieBag },
    { ord: 'aorta', svg: aorta },
    { ord: 'hulvener', svg: hulvener },
    { ord: 'lungevener', svg: lungevener },
    { ord: 'lungearterie', svg: lungearterieForan },
    { ord: null, svg: defs + klip + `<path d="${omrids}" fill="url(#hj-muskel-u)" stroke="${F.muskelMoerk}" stroke-width="3"/>` },
    { ord: 'skillevaeg', svg: skillevaeg },
    { ord: 'hoejreForkammer', svg: hulrum(hoejre, kanalerH, 'hfk', BLAA) + ring('M403 455 L464 445', BLAA) + stroemPil(412, 330, 90, F.iltfattigLys) },
    { ord: 'hoejreKammer', svg: hulrum(hoejre, kanalerH, 'hk', BLAA) + stroemPil(497, 380, -90, F.iltfattigLys) },
    { ord: 'venstreForkammer', svg: hulrum(venstre, kanalerV, 'vfk', ROED) + ring('M603 368 L662 368', ROED) + stroemPil(640, 330, 95, F.iltrigLys) },
    { ord: 'venstreKammer', svg: hulrum(venstre, kanalerV, 'vk', ROED) + stroemPil(554, 420, -98, F.iltrigLys) },
    { ord: 'senetraade', svg: senetraade },
    { ord: 'sejlklapper', svg: sejlklapper },
    { ord: 'lommeklapper', svg: lommeklapper },
  ],
  pladser: [
    // venstre kolonne
    { ord: 'hulvener', x: 121, y: 60, maal: [395, 76], rum: [372, 84, 6],
      omr: `<path d="M395 24 V250 M360 680 V540" fill="none" stroke-width="62"/>`,
      fejl: { aorta: 'Aorta udgår fra venstre hjertekammer. De her kar er blå og fører blodet fra kroppen ind i hjertet.',
              lungevener: 'Lungevenerne kommer fra lungerne. De her kar kommer oppe- og nedefra, altså fra kroppen.' } },
    { ord: 'lungearterie', x: 121, y: 162, maal: [300, 192], rum: [300, 192, -46],
      omr: `<path d="${laTrunk} ${laVenstreGren} ${laHoejreGren}" fill="none" stroke-width="50"/>`,
      fejl: { lungevener: 'Følg pilene: blodet i det her kar løber væk fra hjertet, ud mod lungen.',
              aorta: 'Aorta er rød og går til kroppen. Det her blå kar kommer fra højre hjertekammer.' } },
    { ord: 'hoejreForkammer', x: 121, y: 270, maal: [376, 300], rum: [338, 322, -14],
      omr: `<path d="${hoejre}" clip-path="url(#hj-k-hfk)"/>`,
      fejl: { venstreForkammer: 'Husk, at hjertet ses forfra: hjertets højre side står til venstre i billedet.',
              hoejreKammer: 'Kamrene er de store rum forneden. Her er det rummet øverst, som hulvenerne munder ud i.' } },
    { ord: 'lommeklapper', x: 121, y: 380, maal: [480, 278], rum: [482, 281, -12],
      omr: `<circle cx="494" cy="274" r="26"/><circle cx="551" cy="346" r="26"/>`,
      fejl: { sejlklapper: 'Sejlklapperne sidder mellem forkammer og kammer. Pladsen peger på udgangen fra kammeret til en arterie.' } },
    { ord: 'hoejreKammer', x: 121, y: 490, maal: [470, 530], rum: [480, 470, -10],
      omr: `<path d="${hoejre}" clip-path="url(#hj-k-hk)"/>`,
      fejl: { venstreKammer: 'Hjertet ses forfra, så højre side står til venstre. Se også væggen: den her er tynd.',
              hoejreForkammer: 'Forkamrene ligger øverst. Det her rum ligger nederst og pumper blodet ud i lungearterien.' } },
    { ord: 'skillevaeg', x: 121, y: 600, maal: [536, 540], rum: [556, 500, 0],
      omr: `<path d="${skillevaegSti}"/>`,
      fejl: { venstreKammer: 'Pladsen peger på muskelvæggen mellem de to kamre, ikke på hulrummet.' } },
    // højre kolonne
    { ord: 'aorta', x: 879, y: 60, maal: [640, 76], rum: [640, 84, -32],
      omr: `<path d="${aortaSti}" fill="none" stroke-width="62"/>`,
      fejl: { lungearterie: 'Karret er rødt og udgår fra venstre hjertekammer. Det fører iltrigt blod ud til hele kroppen.',
              hulvener: 'Følg pilene: blodet løber væk fra hjertet. Venerne fører blod ind i hjertet.' } },
    { ord: 'venstreForkammer', x: 879, y: 214, maal: [664, 280], rum: [648, 308, -10],
      omr: `<path d="${venstre}" clip-path="url(#hj-k-vfk)"/>`,
      fejl: { hoejreForkammer: 'Husk, at hjertet ses forfra: hjertets venstre side står til højre i billedet.',
              venstreKammer: 'Kamrene er de store rum forneden. Det her rum modtager blodet fra lungevenerne.' } },
    { ord: 'lungevener', x: 879, y: 307, maal: [756, 302], rum: [740, 285, -17],
      omr: `<path d="${lvOver} ${lvUnder}" fill="none" stroke-width="40"/>`,
      fejl: { lungearterie: 'Karrene er røde og fører blodet ind i hjertet. Iltrigt blod kommer tilbage fra lungerne.',
              hulvener: 'Hulvenerne munder ud i højre forkammer. De her kar fører iltrigt blod ind i venstre forkammer.' } },
    { ord: 'sejlklapper', x: 879, y: 400, maal: [660, 390], rum: [618, 402, -32],
      omr: `<rect x="398" y="438" width="70" height="64" rx="16"/><rect x="598" y="358" width="66" height="60" rx="16"/>`,
      fejl: { lommeklapper: 'Lommeklapperne sidder ved udgangen til arterierne. Her sidder klappen mellem forkammer og kammer.',
              senetraade: 'Senetrådene er de tynde snore. Pladsen peger på de flige, de holder fast i.' } },
    { ord: 'senetraade', x: 879, y: 498, maal: [650, 480], rum: [609, 480, -28],
      omr: `<rect x="404" y="482" width="100" height="92" rx="20"/><rect x="590" y="404" width="68" height="168" rx="20"/>`,
      fejl: { sejlklapper: 'Klapperne er de lyse flige foroven. Pladsen peger på de tynde snore, der holder dem.',
              skillevaeg: 'Skillevæggen er den stribede muskel mellem kamrene. Pladsen peger på de tynde snore inde i kammeret.' } },
    { ord: 'venstreKammer', x: 879, y: 600, maal: [630, 560], rum: [660, 602, -6],
      omr: `<path d="${venstre}" clip-path="url(#hj-k-vk)"/>`,
      fejl: { hoejreKammer: 'Hjertet ses forfra, så venstre side står til højre. Se også muskelvæggen: den her er tykkest.',
              venstreForkammer: 'Forkamrene ligger øverst. Det her rum ligger nederst og pumper blodet ud i aorta.' } },
  ],
};
