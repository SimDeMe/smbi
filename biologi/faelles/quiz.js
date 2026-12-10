// Fælles quizmotor (bruges af Enzymer og Arvelighed): ét spørgsmål ad gangen med
// forklaring efter hvert svar, prikker for hvert svar og et resultat pr. emne
// med link tilbage til den fane, der skal ses igen.
//
// saet = { niveau: { emner, spm, tegn } }, hvor emner er { id: { navn, link } },
// spm er en liste af { emne, spm, svar, hvorfor, figur?, orden? } og tegn(svg,
// figur) tegner figuren til et spørgsmål. Det rigtige svar står først i svar;
// rækkefølgen blandes, medmindre orden er sat. spm, svar og hvorfor er html
// (fx kursive alleler), så de skal være sidens egne tekster.
//
// Siden skal have elementerne q-nr, q-prikker, q-spil, q-spm, q-figur, q-svar,
// q-forklaring, q-naeste, q-slut, q-point, q-emner og q-forfra. Hvert niveau
// huskes, når eleven går til en anden fane eller skifter niveau.

const el = id => document.getElementById(id);

const bland = liste => {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--){
    const j = Math.floor(Math.random() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
};

export function startQuiz(saet){
  const gemt = {};                            // hvor langt eleven er på hvert niveau
  const forfra = () => ({ nr: 0, svar: [], orden: null, slut: false });
  let niveau = null, t = null;

  const spm = () => saet[niveau].spm;
  const rigtige = () => t.svar.map((s, i) => s === spm()[i].svar[0]);
  // længden af den synlige tekst, ikke af html'en
  const laengde = html => html.replace(/<[^>]+>/g, '').length;

  function visSpoergsmaal(){
    const q = spm()[t.nr];
    el('q-slut').hidden = true;
    el('q-spil').hidden = false;
    el('q-nr').textContent = `Spørgsmål ${t.nr + 1} af ${spm().length} · ${saet[niveau].emner[q.emne].navn}`;
    el('q-spm').innerHTML = q.spm;
    const svg = el('q-figur');
    svg.toggleAttribute('hidden', !q.figur);
    if (q.figur) saet[niveau].tegn(svg, q.figur);

    const boks = el('q-svar');
    boks.textContent = '';
    boks.classList.toggle('korte', q.svar.every(s => laengde(s) < 12));
    t.orden ||= q.orden || bland(q.svar);
    t.orden.forEach(svar => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'q-knap';
      b.innerHTML = svar;
      b.addEventListener('click', () => besvar(svar));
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
    el('q-svar').querySelectorAll('button').forEach((b, i) => {
      b.setAttribute('aria-disabled', 'true');
      if (t.orden[i] === q.svar[0]) b.dataset.dom = 'rigtig';
      else if (t.orden[i] === valgt) b.dataset.dom = 'forkert';
    });
    el('q-forklaring').innerHTML = (valgt === q.svar[0] ? 'Rigtigt. ' : 'Ikke helt. ') + q.hvorfor;
    el('q-naeste').classList.remove('skjult');
  }

  function besvar(svar){
    if (t.svar.length > t.nr) return;         // kun første svar tæller
    t.svar.push(svar);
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
    for (const [id, emne] of Object.entries(saet[niveau].emner)){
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
