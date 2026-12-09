// Browsertest af fanen «Stamtavler» i biologi/arvelighed.html.
//
//   node værktøj/stamtavler-browser.mjs
//
// Går alle seks familier igennem i de tre laptopstørrelser, eleverne bruger
// (1280×577, 1366×625, 1536×730): forkert og rigtig arvegang, forkert og
// rigtig genotype på hver markeret person. Fanen er trin for trin (én familie pr.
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
    tjek(await page.locator('#t-fig [role="radio"]').count() === Object.keys(def.spoerg).length, `${ved}: de markerede personer skal være valgbare`);
    tjek(await prikker() === 0, `${ved}: prikker, før en genotype er sat`);
    if (skaerm.w === 1366 && def.id === 'farveblind') await page.screenshot({ path: UD + 'stamtavler_genotype.png' });

    // genotyper: først en forkert (hvis der er en), så den rigtige
    let rigtige = 0;
    for (const id of Object.keys(def.spoerg)){
      const p = t.person.get(id);
      const valg = genotypeValg(def.arv, p), svar = [...mulige[id]][0];
      tjek(await page.locator('#del-stamtavler .t-hvem').innerText() === id, `${ved}: ${id} skulle være den valgte person`);
      const forkert = valg.findIndex(g => g !== svar), rigtig = valg.indexOf(svar);
      await page.locator('#del-stamtavler .t-styring button').nth(forkert).click();
      let tekst = await page.locator('#del-stamtavler .tr-svar').innerText();
      tjek(tekst.includes(id) && /er ikke/.test(tekst), `${ved}: ingen forklaring på forkert genotype for ${id}`);
      tjek(await page.locator('#del-stamtavler .t-styring [data-nej]').count() === 1, `${ved}: den forkerte genotype for ${id} skal være markeret`);
      m = await maal(page, `${ved}, forkert genotype ${id}`, skaerm);
      hoejde.min = Math.min(hoejde.min, m.navBund); hoejde.max = Math.max(hoejde.max, m.navBund);
      const foer = await prikker();
      await page.locator('#del-stamtavler .t-styring button').nth(rigtig).click();
      rigtige++;
      tekst = await page.locator('#del-stamtavler .tr-svar').innerText();
      tjek(tekst.startsWith(id), `${ved}: forklaringen på ${id} skulle komme`);
      const nu = await prikker();
      const skalVaereBaerer = def.arv !== 'dominant' && !p.syg && svar.includes('a');
      tjek(nu - foer === (skalVaereBaerer ? 1 : 0), `${ved}: ${id} (${svar}) skulle ${skalVaereBaerer ? '' : 'ikke '}få en prik`);
      m = await maal(page, `${ved}, rigtig genotype ${id}`, skaerm);
      hoejde.min = Math.min(hoejde.min, m.navBund); hoejde.max = Math.max(hoejde.max, m.navBund);
    }
    tjek(await page.locator(`#del-stamtavler .bg-trin button.loest[aria-label*="${def.navn}"]`).count() === 1, `${ved}: ✓ mangler, når alt er løst`);
    tjek(await page.locator('#t-fig [role="radio"]').count() === 0, `${ved}: personerne skal ikke kunne vælges, når alt er sat`);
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
    tjek(await page.locator('#del-stamtavler .t-hvem').count() === 1, 'tastatur: arvegangen blev ikke valgt med Enter');
    tjek(await page.evaluate(() => document.querySelector('#del-stamtavler .tr-kontrol').contains(document.activeElement)), 'tastatur: fokus forsvandt, da genotyperne kom frem');
    // Shift+Tab fra genotypeknapperne går til den valgte person; piletaster skifter person
    const fokusId = () => page.evaluate(() => document.activeElement.getAttribute('data-id'));
    for (let i = 0; i < 6 && !await fokusId(); i++) await page.keyboard.press('Shift+Tab');
    const foerste = await fokusId();
    tjek(foerste === Object.keys(def.spoerg)[0], `tastatur: Shift+Tab skulle nå den valgte person, men nåede ${foerste}`);
    await page.keyboard.press('ArrowRight');
    const anden = await page.evaluate(() => [document.activeElement.getAttribute('data-id'), document.activeElement.getAttribute('aria-checked')]);
    tjek(anden[0] === Object.keys(def.spoerg)[1] && anden[1] === 'true', `tastatur: pil højre skulle vælge ${Object.keys(def.spoerg)[1]}, men gav ${anden}`);
    tjek(await page.locator('#del-stamtavler .t-hvem').innerText() === Object.keys(def.spoerg)[1], 'tastatur: genotypeknapperne følger ikke den valgte person');
    await page.screenshot({ path: UD + 'stamtavler_tastatur.png' });
    await page.keyboard.press('ArrowLeft');
    tjek(await fokusId() === Object.keys(def.spoerg)[0], 'tastatur: pil venstre skulle gå tilbage til første person');
    // Tab til genotypeknapperne og svar på alle personerne med Enter, mens fokus bliver i rækken
    await page.keyboard.press('Tab');
    let sidste = null;
    for (const id of Object.keys(def.spoerg)){
      const p = t.person.get(id), valg = genotypeValg(def.arv, p), svar = [...mulige[id]][0];
      const hvem = await page.locator('#del-stamtavler .t-hvem').innerText();
      tjek(hvem === id, `tastatur: skulle sætte genotype på ${id}, men ${hvem} er valgt`);
      const index = await page.evaluate(() => [...document.querySelectorAll('#del-stamtavler .t-styring button')].indexOf(document.activeElement));
      tjek(index >= 0, `tastatur: fokus stod ikke på en knap før svaret på ${id}`);
      const maal_ = valg.indexOf(svar);
      for (let i = 0; i < Math.abs(maal_ - index); i++) await page.keyboard.press(maal_ > index ? 'Tab' : 'Shift+Tab');
      await page.keyboard.press('Enter');
      sidste = id;
    }
    tjek(await page.locator(`#del-stamtavler .bg-trin button.loest[aria-label*="${def.navn}"]`).count() === 1, `tastatur: familien blev ikke løst med tastaturet alene (sidste svar ${sidste})`);
  }
  await ctx.close();
}

tjek(konsol.length === 0, 'fejl i konsollen: ' + konsol.join(' | '));
await browser.close();
console.log(fejl ? `\n${fejl} fejl` : '\nAlt i orden');
process.exit(fejl ? 1 : 0);
