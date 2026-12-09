// Browsertest af fanen «Stamtavler» i biologi/arvelighed.html.
//
//   node værktøj/stamtavler-browser.mjs
//
// Går alle seks familier igennem i de tre laptopstørrelser, eleverne bruger
// (1280×577, 1366×625, 1536×730): forkert og rigtig arvegang, forkert og
// rigtig genotype på hver person med «?» — skiftevis trukket med musen, klikket
// person og så genotype, og klikket genotype og så person. Fanen er trin for trin (én familie pr.
// trin). Hele vejen tjekkes, at figuren, knapperne, teksten og trinlinjen ligger
// inden for vinduet uden rulning, at trinlinjen står stille, og at der ingen
// prikker (bærere) er, før eleven har sat genotypen. En familie gennemgås med
// tastaturet alene.
// Skærmbilleder lægges i værktøj/ud/. Kræver Playwright (se pladstjek.mjs) og
// en server på port 8777 (python3 -m http.server 8777).
import { chromium } from 'playwright';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { TAVLER } from '../biologi/arvelighed/stamtavle-data.js';
import { lavTavle, muligeGenotyper, genotypeValg, ARVEGANGE, ARV_NAVN } from '../biologi/arvelighed/stamtavle-model.js';

const PORT = +(process.env.PORT || 8777);
const UD = fileURLToPath(new URL('./ud/', import.meta.url));
fs.mkdirSync(UD, { recursive: true });
const SKAERME = [{ w: 1280, h: 577 }, { w: 1366, h: 625 }, { w: 1536, h: 730 }];
const URL_ = o => `http://localhost:${PORT}/biologi/arvelighed.html#niveau=c&del=stamtavler${o ? '&o=' + o : ''}`;

let fejl = 0;
const geno = (page, g) => page.locator(`#del-stamtavler .t-styring button[data-geno="${g}"]`);
const person = (page, id) => page.locator(`#t-fig .person.aaben[data-id="${id}"]`);
/* træk genotypen g hen på personen id med musen */
async function traek(page, g, id){
  const k = await geno(page, g).boundingBox(), p = await person(page, id).locator('.klik').boundingBox();
  await page.mouse.move(k.x + k.width / 2, k.y + k.height / 2);
  await page.mouse.down();
  await page.mouse.move(p.x + p.width / 2, p.y + p.height / 2, { steps: 8 });
  tjek(await page.locator('.t-traek').count() === 1, `træk: genotypen følger ikke musen hen til ${id}`);
  tjek(await page.locator(`#t-fig .person.over[data-id="${id}"]`).count() === 1, `træk: ${id} lyser ikke op under genotypen`);
  await page.mouse.up();
  tjek(await page.locator('.t-traek').count() === 0, 'træk: kopien bliver hængende efter slip');
  tjek(await page.locator('#t-fig .over').count() === 0, 'træk: personen lyser stadig op efter slip');
}
/* et træk, der slippes et sted uden personer: intet sker, og kopien forsvinder */
async function traekVaek(page, g){
  const k = await geno(page, g).boundingBox();
  await page.mouse.move(k.x + k.width / 2, k.y + k.height / 2);
  await page.mouse.down();
  await page.mouse.move(k.x - 150, k.y + 140, { steps: 6 });
  await page.mouse.move(20, 20, { steps: 6 });
  await page.mouse.up();
  tjek(await page.locator('.t-traek').count() === 0, 'træk: kopien bliver hængende efter slip uden for personerne');
}
/* sæt genotypen på en af tre måder */
async function saet(page, g, id, maade){
  if (maade === 0) return traek(page, g, id);
  if (maade === 1){ await person(page, id).click(); await geno(page, g).click(); return; }
  await geno(page, g).click();
  await person(page, id).click();
}
const tjek = (ok, tekst) => { if (!ok){ fejl++; console.log('    ✗ ' + tekst); } };

const browser = await chromium.launch();
const konsol = [];

async function maal(page, hvor, skaerm){
  const m = await page.evaluate(() => {
    const b = s => document.querySelector('#del-stamtavler ' + s).getBoundingClientRect();
    const fig = b('#t-fig'), stv = b('.tr-kontrol'), tk = b('.tr-svar'), nav = b('.bg-nav');
    return {
      figTop: fig.top, figBund: fig.bottom, stvBund: stv.bottom, tekstBund: tk.bottom, navBund: nav.bottom,
      scrollX: document.documentElement.scrollWidth - innerWidth, scrollY: window.scrollY
    };
  });
  tjek(m.figTop >= 0, `${hvor}: figuren ligger over vinduet`);
  tjek(m.stvBund <= skaerm.h && m.tekstBund <= skaerm.h && m.navBund <= skaerm.h,
    `${hvor}: knapper, tekst eller trinlinje ligger under vinduets kant (knapper ${Math.round(m.stvBund)}, tekst ${Math.round(m.tekstBund)}, trinlinje ${Math.round(m.navBund)} af ${skaerm.h})`);
  tjek(m.scrollX <= 0, `${hvor}: siden kan rulles vandret (${m.scrollX} px)`);
  tjek(m.scrollY === 0, `${hvor}: siden er rullet`);
  if (process.env.HOEJDE) console.log('   ', Math.round(m.navBund), hvor);
  return m;
}

for (const skaerm of SKAERME){
  console.log(`\n${skaerm.w}×${skaerm.h}`);
  const ctx = await browser.newContext({ viewport: { width: skaerm.w, height: skaerm.h } });
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error' && !/cloudflare/i.test(m.text() + m.location().url)) konsol.push(m.text()); });
  page.on('pageerror', e => konsol.push(String(e)));
  let hoejde = { min: Infinity, max: 0 };

  for (const def of TAVLER){
    const t = lavTavle(def);
    const mulige = muligeGenotyper(t, def.arv);
    await page.goto(URL_(def.id));
    await page.reload();
    await page.waitForSelector('#t-fig .person');
    const ved = `${def.id}`;
    const prikker = () => page.locator('#t-fig circle[r="6"]').count();

    let m = await maal(page, `${ved}, start`, skaerm);
    tjek(await prikker() === 0, `${ved}: prikker (bærere) vises, før eleven har svaret`);
    hoejde.min = Math.min(hoejde.min, m.navBund); hoejde.max = Math.max(hoejde.max, m.navBund);

    // forkerte arvegange: forklaringen kommer, og ingen er løst endnu
    for (const a of ARVEGANGE.filter(a => a !== def.arv)){
      await page.getByRole('button', { name: ARV_NAVN[a], exact: true }).click();
      const tekst = await page.locator('#del-stamtavler .tr-svar').innerText();
      tjek(tekst.includes(ARV_NAVN[a]) && tekst.includes('passer ikke'), `${ved}: ingen forklaring på at ${ARV_NAVN[a]} ikke passer`);
      tjek(await page.locator('#t-fig .vis').count() > 0, `${ved}: forklaringen peger ikke på nogen personer`);
      tjek(await prikker() === 0, `${ved}: prikker efter forkert arvegang`);
      m = await maal(page, `${ved}, forkert ${a}`, skaerm);
      hoejde.min = Math.min(hoejde.min, m.navBund); hoejde.max = Math.max(hoejde.max, m.navBund);
    }
    tjek(await page.locator('#del-stamtavler [data-nej]').count() === 2, `${ved}: de to forkerte arvegange skal være markeret`);
    tjek(await page.locator(`#del-stamtavler .bg-trin button.loest[aria-label*="${def.navn}"]`).count() === 0, `${ved}: ✓ før opgaven er løst`);

    // rigtig arvegang
    await page.getByRole('button', { name: ARV_NAVN[def.arv], exact: true }).click();
    m = await maal(page, `${ved}, rigtig arvegang`, skaerm);
    hoejde.min = Math.min(hoejde.min, m.navBund); hoejde.max = Math.max(hoejde.max, m.navBund);
    tjek(await page.locator('#t-fig .person.aaben').count() === Object.keys(def.spoerg).length, `${ved}: personerne med ? skal kunne få en genotype`);
    tjek(await page.locator('#t-fig .spm').count() === Object.keys(def.spoerg).length, `${ved}: hver person, der mangler en genotype, skal have et ?`);
    tjek(await prikker() === 0, `${ved}: prikker, før en genotype er sat`);
    if (skaerm.w === 1366 && def.id === 'farveblind') await page.screenshot({ path: UD + 'stamtavler_genotype.png' });

    await traekVaek(page, 'Aa');
    // genotyper: først en forkert, så den rigtige, på skiftende måder
    let nr = 0;
    for (const id of Object.keys(def.spoerg)){
      const p = t.person.get(id), maade = nr++ % 3;
      const valg = genotypeValg(def.arv, p), svar = [...mulige[id]][0];
      const forkert = valg.find(g => g !== svar);
      await saet(page, forkert, id, maade);
      let tekst = await page.locator('#del-stamtavler .tr-svar').innerText();
      tjek(tekst.includes(id) && /er ikke/.test(tekst), `${ved}: ingen forklaring på forkert genotype for ${id} (måde ${maade})`);
      tjek(await page.locator('#t-fig .spm').count() === Object.keys(def.spoerg).length - (nr - 1), `${ved}: ${id} mistede sit ? ved et forkert svar`);
      m = await maal(page, `${ved}, forkert genotype ${id}`, skaerm);
      hoejde.min = Math.min(hoejde.min, m.navBund); hoejde.max = Math.max(hoejde.max, m.navBund);
      // forkert køn ved X-bunden arv: en mand kan ikke være XX og en kvinde ikke XY
      if (def.arv === 'xrec' && maade === 0){
        await traek(page, p.mand ? 'Aa' : 'AY', id);
        tekst = await page.locator('#del-stamtavler .tr-svar').innerText();
        tjek(tekst.includes(p.mand ? 'mand' : 'kvinde'), `${ved}: forkert køn på ${id} forklares ikke: ${tekst}`);
      }
      const foer = await prikker();
      // efter klik på personen er hun stadig valgt: nu er det nok at klikke på genotypen
      if (maade === 1){
        tjek(await page.locator(`#t-fig .person.valgt[data-id="${id}"]`).count() === 1, `${ved}: ${id} er ikke længere valgt efter et forkert svar`);
        await geno(page, svar).click();
      } else await saet(page, svar, id, maade);
      tekst = await page.locator('#del-stamtavler .tr-svar').innerText();
      tjek(tekst.startsWith(id), `${ved}: forklaringen på ${id} skulle komme`);
      tjek(await person(page, id).count() === 0, `${ved}: ${id} har stadig ? efter det rigtige svar`);
      const efter = await prikker();
      const skalVaereBaerer = def.arv !== 'dominant' && !p.syg && svar.includes('a');
      tjek(efter - foer === (skalVaereBaerer ? 1 : 0), `${ved}: ${id} (${svar}) skulle ${skalVaereBaerer ? '' : 'ikke '}få en prik`);
      m = await maal(page, `${ved}, rigtig genotype ${id}`, skaerm);
      hoejde.min = Math.min(hoejde.min, m.navBund); hoejde.max = Math.max(hoejde.max, m.navBund);
    }
    tjek(await page.locator(`#del-stamtavler .bg-trin button.loest[aria-label*="${def.navn}"]`).count() === 1, `${ved}: ✓ mangler, når alt er løst`);
    tjek(await page.locator('#t-fig .person.aaben, #t-fig .spm').count() === 0, `${ved}: ? og valgbare personer skal væk, når alt er sat`);
    await maal(page, `${ved}, færdig`, skaerm);
    if (skaerm.w === 1280 && def.id === 'haemofili') await page.screenshot({ path: UD + 'stamtavler_faerdig.png' });
  }
  console.log(`  trinlinjens underkant: ${Math.round(hoejde.min)}–${Math.round(hoejde.max)} px`);
  tjek(hoejde.max - hoejde.min <= 1, `trinlinjen flytter sig (${Math.round(hoejde.min)}–${Math.round(hoejde.max)} px): siden hopper`);

  // tastaturet alene: en familie fra start til slut
  if (skaerm.w === 1366){
    const def = TAVLER.find(t => t.id === 'haemofili'), t = lavTavle(def), mulige = muligeGenotyper(t, def.arv);
    await page.goto(URL_(def.id));
    await page.reload();
    await page.waitForSelector('#t-fig .person');
    const navne = ARVEGANGE.map(a => ARV_NAVN[a]);
    await page.locator('#del-stamtavler .tr-kontrol button').first().focus();
    for (let i = 0; i < navne.indexOf(ARV_NAVN[def.arv]); i++) await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    tjek(await page.locator('#del-stamtavler .t-styring').count() === 1, 'tastatur: arvegangen blev ikke valgt med Enter');
    tjek(await page.evaluate(() => document.querySelector('#del-stamtavler .tr-kontrol').contains(document.activeElement)), 'tastatur: fokus forsvandt, da genotyperne kom frem');
    const fokusId = () => page.evaluate(() => document.activeElement.getAttribute('data-id'));
    const knapNr = () => page.evaluate(() => [...document.querySelectorAll('#del-stamtavler .t-styring button')].indexOf(document.activeElement));
    const ider = Object.keys(def.spoerg);
    // genotype med Enter, så fokus til personerne, pil til den rigtige og Enter
    for (const [n, id] of ider.entries()){
      const p = t.person.get(id), svar = [...mulige[id]][0];
      // tilbage i genotyperne: fra personerne går Tab videre til knapperne
      for (let i = 0; i < 4 && await knapNr() < 0; i++) await page.keyboard.press('Tab');
      const fra = await knapNr(), til = ['AA', 'Aa', 'aa', 'AY', 'aY'].indexOf(svar);
      tjek(fra >= 0, `tastatur: nåede ikke genotyperne før ${id}`);
      for (let i = 0; i < Math.abs(til - fra); i++) await page.keyboard.press(til > fra ? 'Tab' : 'Shift+Tab');
      await page.keyboard.press('Enter');
      tjek(await page.evaluate(() => !!document.activeElement.closest('#t-fig')), `tastatur: fokus gik ikke til personerne efter genotypen til ${id}`);
      if (n === 0 && ider.length > 1){
        // pilene flytter rundt mellem personerne
        await page.keyboard.press('ArrowRight');
        tjek(await fokusId() === ider[1], 'tastatur: pil højre skulle gå til næste person');
        await page.screenshot({ path: UD + 'stamtavler_tastatur.png' });
        await page.keyboard.press('ArrowLeft');
      }
      for (let i = 0; i < ider.length && await fokusId() !== id; i++) await page.keyboard.press('ArrowRight');
      tjek(await fokusId() === id, `tastatur: nåede ikke ${id} med pilene`);
      await page.keyboard.press('Enter');
      tjek(await page.locator(`#t-fig .person.aaben[data-id="${id}"]`).count() === 0, `tastatur: ${id} fik ikke ${svar}`);
    }
    const sidste = ider.at(-1);
    tjek(await page.locator(`#del-stamtavler .bg-trin button.loest[aria-label*="${def.navn}"]`).count() === 1, `tastatur: familien blev ikke løst med tastaturet alene (sidste svar ${sidste})`);
  }
  await ctx.close();
}

tjek(konsol.length === 0, 'fejl i konsollen: ' + konsol.join(' | '));
await browser.close();
console.log(fejl ? `\n${fejl} fejl` : '\nAlt i orden');
process.exit(fejl ? 1 : 0);
