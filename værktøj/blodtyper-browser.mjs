// Browsertest af fanen «Blodtyper» i biologi/arvelighed.html.
//
//   node værktøj/blodtyper-browser.mjs
//
// Går alle ti trin igennem i de tre laptopstørrelser (1280×577, 1366×625,
// 1536×730): forkerte svar giver en forklaring, rigtige svar giver ✓ i
// trinlinjen. Hele vejen tjekkes, at figuren, knapperne, teksten og trinlinjen
// ligger inden for vinduet uden rulning, at der ingen vandret rulning er, og at
// trinlinjen står samme sted i alle trin og samme sted som i de andre faner.
// Opgaven med de seks genotyper løses med tastaturet alene, og piletasterne
// bladrer. Stamtavlernes sidste trin skal føre videre til blodtyperne.
// Skærmbilleder lægges i værktøj/ud/. Kræver Playwright (se pladstjek.mjs) og
// en server på port 8777 (python3 -m http.server 8777).
import { chromium } from 'playwright';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { blodtype } from '../biologi/arvelighed/blodtype-model.js';

const PORT = +(process.env.PORT || 8777);
const UD = fileURLToPath(new URL('./ud/', import.meta.url));
fs.mkdirSync(UD, { recursive: true });
const SKAERME = [{ w: 1280, h: 577 }, { w: 1366, h: 625 }, { w: 1536, h: 730 }];
const URL_ = hash => `http://localhost:${PORT}/biologi/arvelighed.html#niveau=c&${hash}`;

let fejl = 0;
const tjek = (ok, tekst) => { if (!ok){ fejl++; console.log('    ✗ ' + tekst); } };

const browser = await chromium.launch();
const konsol = [];

/* hvor trinlinjen står i en fane, og om alt er inden for vinduet */
async function maal(page, del, hvor, skaerm){
  const m = await page.evaluate(del => {
    const rod = document.querySelector('#del-' + del);
    const b = s => rod.querySelector(s).getBoundingClientRect();
    const fig = b('.tr-figur, .bg-scene'), nav = b('.bg-nav');
    const bund = ['.tr-kontrol', '.tr-svar', '.tr-ekstra', '.bg-tekst']
      .map(s => rod.querySelector(s)).filter(Boolean).map(e => e.getBoundingClientRect().bottom);
    return {
      figTop: fig.top, sideBund: Math.max(0, ...bund), navBund: nav.bottom,
      scrollX: document.documentElement.scrollWidth - innerWidth, scrollY: window.scrollY
    };
  }, del);
  tjek(m.figTop >= 0, `${hvor}: figuren ligger over vinduet`);
  tjek(m.sideBund <= m.navBund - 8 && m.navBund <= skaerm.h,
    `${hvor}: sidefelt eller trinlinje ligger under kanten (sidefelt ${Math.round(m.sideBund)}, trinlinje ${Math.round(m.navBund)} af ${skaerm.h})`);
  tjek(m.scrollX <= 0, `${hvor}: siden kan rulles vandret (${m.scrollX} px)`);
  tjek(m.scrollY === 0, `${hvor}: siden er rullet`);
  return m;
}

const kontrol = page => page.locator('#del-blodtyper .tr-kontrol');
const svar = page => page.locator('#del-blodtyper .tr-svar').innerText();
/* knappen med teksten t i kontrolfeltet (✕ på forkerte svar ses bort fra) */
const knap = (page, t) => kontrol(page).getByRole('button', { name: t, exact: true });
const loest = async (page, i) => (await page.locator('#del-blodtyper .bg-trin button').nth(i).getAttribute('class')).includes('loest');

for (const skaerm of SKAERME){
  console.log(`\n${skaerm.w}×${skaerm.h}`);
  const ctx = await browser.newContext({ viewport: { width: skaerm.w, height: skaerm.h } });
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error' && !/cloudflare/i.test(m.text() + m.location().url)) konsol.push(m.text()); });
  page.on('pageerror', e => konsol.push(String(e)));

  // de andre faner: hvor står trinlinjen?
  const andre = {};
  for (const del of ['begreber', 'forloeb', 'skema', 'stamtavler']){
    await page.goto(URL_(del === 'begreber' ? '' : 'del=' + del));
    await page.reload();
    await page.waitForTimeout(150);
    andre[del] = (await maal(page, del, del, skaerm)).navBund;
  }

  // stamtavlernes sidste trin fører videre
  await page.goto(URL_('del=stamtavler&s=8'));
  await page.waitForTimeout(100);
  const videre = page.locator('#del-stamtavler .bg-nav > button').last();
  tjek((await videre.innerText()).includes('Blodtyper'), 'stamtavlernes sidste trin fører ikke til blodtyperne');
  await videre.click();
  await page.waitForTimeout(100);
  tjek(page.url().includes('del=blodtyper'), 'knappen fører ikke til blodtyperne');
  tjek(await page.locator('#del-blodtyper').isVisible(), 'blodtyperne vises ikke');

  const navne = [];
  const maalTrin = async hvor => { const m = await maal(page, 'blodtyper', hvor, skaerm); navne.push(m.navBund); return m; };

  await page.reload();
  await page.waitForSelector('#b-fig *');
  await maalTrin('1');
  await page.screenshot({ path: `${UD}blodtyper-${skaerm.w}-1.png` });

  // 2 og 3: tre alleler; prøv alle seks kombinationer
  await page.keyboard.press('Tab');
  await page.locator('#del-blodtyper .bg-nav > button').last().click();
  await maalTrin('2');
  await page.locator('#del-blodtyper .bg-nav > button').last().click();
  for (const m of ['A', 'B', 'i']) for (const f of ['A', 'B', 'i']){
    await page.getByRole('button', { name: `Allel fra mor: ${m === 'i' ? 'lille i' : 'I ' + m}`, exact: true }).click();
    await page.getByRole('button', { name: `Allel fra far: ${f === 'i' ? 'lille i' : 'I ' + f}`, exact: true }).click();
    const t = await page.locator('#b-fig').getAttribute('aria-label');
    const g = [m, f].sort((a, b) => 'ABi'.indexOf(a) - 'ABi'.indexOf(b)).join('');
    tjek(t.includes(`Type ${blodtype(g)}`), `3: ${m} og ${f} skal give type ${blodtype(g)} (${t})`);
    await maalTrin(`3, ${m}${f}`);
  }
  tjek((await page.locator('#del-blodtyper .tr-ekstra').innerText()).includes('6 af 6'), '3: optællingen af genotyper passer ikke');
  await page.screenshot({ path: `${UD}blodtyper-${skaerm.w}-3.png` });

  // 4: de seks genotyper; et forkert svar på hver, så det rigtige
  await page.locator('#del-blodtyper .bg-nav > button').last().click();
  await maalTrin('4, start');
  for (let n = 0; n < 6; n++){
    const g = await page.locator('#b-fig .b-kort.valgt').getAttribute('data-geno');
    const forkert = ['A', 'B', 'AB', '0'].find(t => t !== blodtype(g));
    await knap(page, `Type ${forkert}`).click();
    tjek((await svar(page)).startsWith(`Ikke type ${forkert}.`), `4: ingen forklaring på type ${forkert} for ${g}`);
    await maalTrin(`4, ${g} forkert`);
    tjek(!(await loest(page, 3)), '4: ✓ før alle kort er løst');
    await knap(page, `Type ${blodtype(g)}`).click();
  }
  tjek(await loest(page, 3), '4: ingen ✓ efter de seks kort');
  tjek(await page.locator('#b-fig .b-kort.loest').count() === 6, '4: ikke alle kort viser blodtypen');
  await maalTrin('4, løst');
  await page.screenshot({ path: `${UD}blodtyper-${skaerm.w}-4.png` });

  // 5: Iᴬi × Iᴮi
  await page.locator('#del-blodtyper .bg-nav > button').last().click();
  for (const n of ['2', '3']){
    await knap(page, n).click();
    tjek((await svar(page)).includes('Prøv igen'), `5: ingen forklaring på ${n}`);
    await maalTrin(`5, ${n}`);
  }
  await knap(page, '4').click();
  tjek(await loest(page, 4), '5: ingen ✓');
  tjek((await page.locator('#b-fig').getAttribute('aria-label')).includes('type 0'), '5: skemaet viser ikke blodtyperne');
  await maalTrin('5, løst');
  await page.screenshot({ path: `${UD}blodtyper-${skaerm.w}-5.png` });

  // 6: A × A
  await page.locator('#del-blodtyper .bg-nav > button').last().click();
  await maalTrin('6, start');
  await kontrol(page).getByRole('button', { name: 'Nej, aldrig' }).click();
  tjek((await svar(page)).includes('ii'), '6: ingen forklaring på «nej»');
  await maalTrin('6, nej');
  await kontrol(page).getByRole('button', { name: /begge/ }).click();
  await knap(page, '50 %').click();
  tjek((await svar(page)).includes('Prøv igen'), '6: ingen forklaring på 50 %');
  await maalTrin('6, 50 %');
  await knap(page, '25 %').click();
  tjek(await loest(page, 5), '6: ingen ✓');
  await maalTrin('6, løst');
  await page.screenshot({ path: `${UD}blodtyper-${skaerm.w}-6.png` });

  // 7: AB × 0
  await page.locator('#del-blodtyper .bg-nav > button').last().click();
  await maalTrin('7, start');
  await page.screenshot({ path: `${UD}blodtyper-${skaerm.w}-7a.png` });
  for (const t of ['AB eller 0', 'A, B, AB eller 0', 'Kun AB']){
    await knap(page, t).click();
    tjek((await svar(page)).includes('Prøv igen'), `7: ingen forklaring på «${t}»`);
    await maalTrin(`7, ${t}`);
  }
  await knap(page, 'A eller B').click();
  tjek(await loest(page, 6), '7: ingen ✓');
  await maalTrin('7, løst');

  // 8: rhesus
  await page.locator('#del-blodtyper .bg-nav > button').last().click();
  await page.getByRole('button', { name: 'Allel fra far: lille d', exact: true }).click();
  await page.getByRole('button', { name: 'Allel fra mor: lille d', exact: true }).click();
  tjek((await page.locator('#b-fig').getAttribute('aria-label')).includes('RhD−'), '8: dd skal give RhD−');
  await maalTrin('8, dd');
  await page.getByRole('button', { name: 'Allel fra mor: stort D', exact: true }).click();
  tjek((await page.locator('#b-fig').getAttribute('aria-label')).includes('RhD+'), '8: Dd skal give RhD+');
  await maalTrin('8, Dd');
  await page.screenshot({ path: `${UD}blodtyper-${skaerm.w}-8.png` });

  // 9: prøven (AB−), så en ny prøve
  await page.locator('#del-blodtyper .bg-nav > button').last().click();
  await knap(page, 'A').click();
  tjek((await svar(page)).includes('Anti-B klumper'), '9: ingen forklaring på A');
  await maalTrin('9, A');
  await knap(page, 'AB').click();
  await knap(page, 'RhD+').click();
  tjek((await svar(page)).includes('Anti-D'), '9: ingen forklaring på RhD+');
  await knap(page, 'RhD−').click();
  tjek(await loest(page, 8), '9: ingen ✓');
  tjek((await svar(page)).includes('AB−'), '9: svaret viser ikke AB−');
  await maalTrin('9, løst');
  await page.screenshot({ path: `${UD}blodtyper-${skaerm.w}-9.png` });
  await page.getByRole('button', { name: 'Ny prøve' }).click();
  tjek(await knap(page, 'AB').isVisible(), '9: «Ny prøve» starter ikke forfra');
  tjek(await page.getByRole('button', { name: 'Ny prøve' }).count() === 0, '9: «Ny prøve» bliver stående');
  await maalTrin('9, ny prøve');

  // 10: prøv selv, og adressen husker forældrene
  await page.locator('#del-blodtyper .bg-nav > button').last().click();
  await page.getByRole('button', { name: 'Mor: I A, I B, type AB', exact: true }).click();
  await page.getByRole('button', { name: 'Far: lille i, lille i, type 0', exact: true }).click();
  tjek(/m=AB/.test(page.url()) && /f=ii/.test(page.url()), `10: adressen husker ikke forældrene (${page.url()})`);
  tjek(/50\s%\stype A/.test(await svar(page)) && /50\s%\stype B/.test(await svar(page)), '10: forventet fordeling for AB × ii');
  await maalTrin('10');
  await page.screenshot({ path: `${UD}blodtyper-${skaerm.w}-10.png` });
  await page.reload();
  await page.waitForSelector('#b-fig *');
  tjek((await page.locator('#b-fig').getAttribute('aria-label')).includes('Mor I A, I B'), '10: forældrene kommer ikke igen fra adressen');

  const min = Math.min(...navne), max = Math.max(...navne);
  tjek(max - min <= 1, `trinlinjen flytter sig mellem trinene (${Math.round(min)}-${Math.round(max)})`);
  for (const [del, y] of Object.entries(andre)){
    tjek(Math.abs(y - min) <= 1, `trinlinjen står ${Math.round(min - y)} px fra ${del}`);
  }
  console.log(`  trinlinjen: ${Math.round(min)} px (de andre faner ${Object.values(andre).map(Math.round).join(', ')})`);

  // tastaturet alene: opgaven med de seks genotyper og piletasterne
  if (skaerm.w === 1366){
    await page.close();
    const p2 = await ctx.newPage();
    await p2.bringToFront();
    await p2.goto(URL_('del=blodtyper&s=4'));
    await p2.waitForSelector('#b-fig .b-kort');
    // Tab ind i figuren: det markerede kort har fokus, Enter vælger
    await p2.locator('#del-blodtyper .bg-trin button').nth(3).focus();
    let fundet = false;
    for (let n = 0; n < 30 && !fundet; n++){
      await p2.keyboard.press('Tab');
      fundet = await p2.evaluate(() => document.activeElement.classList.contains('b-kort'));
    }
    tjek(fundet, 'tastatur: kortene i figuren kan ikke nås med Tab');
    // svar på alle seks kort: Tab eller Skift+Tab hen til den rigtige knap og Enter
    const typeNr = () => p2.evaluate(() => ['A', 'B', 'AB', '0'].indexOf((document.activeElement.getAttribute('aria-label') || '').replace('Type ', '')));
    for (let n = 0; n < 6; n++){
      const g = await p2.locator('#b-fig .b-kort.valgt').getAttribute('data-geno');
      const maal = ['A', 'B', 'AB', '0'].indexOf(blodtype(g));
      for (let k = 0; k < 12 && await typeNr() < 0; k++) await p2.keyboard.press('Tab');
      let nu = await typeNr();
      while (nu >= 0 && nu !== maal){
        await p2.keyboard.press(nu < maal ? 'Tab' : 'Shift+Tab');
        nu = await typeNr();
      }
      tjek(nu === maal, `tastatur: knappen Type ${blodtype(g)} kan ikke nås`);
      if (nu !== maal) break;
      await p2.keyboard.press('Enter');
    }
    tjek(await loest(p2, 3), 'tastatur: opgaven blev ikke løst');
    const paaNaeste = () => document.activeElement.tagName === 'BUTTON' && /Næste/.test(document.activeElement.textContent);
    await p2.waitForFunction(paaNaeste, null, { timeout: 2000 }).catch(() => {});
    const fokus = await p2.evaluate(() => document.activeElement.tagName + ' ' + document.activeElement.textContent.slice(0, 30));
    tjek(/^BUTTON Næste/.test(fokus), `tastatur: fokus står ikke på Næste efter opgaven (${fokus})`);
    await p2.keyboard.press('Enter');
    await p2.waitForURL(/s=5/, { timeout: 2000 }).catch(() => {});
    tjek(p2.url().includes('s=5'), 'tastatur: Næste fører ikke til trin 5');
    await p2.keyboard.press('ArrowLeft');
    tjek(p2.url().includes('s=4'), 'tastatur: venstre pil fører ikke tilbage');
    await p2.close();
  }
  await ctx.close();
}

await browser.close();
if (konsol.length){ fejl += konsol.length; console.log('\nKonsolfejl:\n  ' + konsol.join('\n  ')); }
console.log(fejl ? `\n${fejl} fejl` : '\nAlt i orden');
process.exit(fejl ? 1 : 0);
