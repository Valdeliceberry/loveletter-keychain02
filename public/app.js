'use strict';
const app = document.getElementById('app');
const SVG = 'http://www.w3.org/2000/svg';

const CARTE = { antica: '#6b2238', fiori: '#8b2aa0', cuori: '#a81e4a', azzurra: '#2c58bd', quaderno: '#1d3f8f', quadretti: '#24524a', notte: '#ffe9a8', mare: '#0a5560', tramonto: '#7a1f3d', kraft: '#3b2414' };
const NOMI_CARTE = { antica: 'Antica', fiori: 'Fiori', cuori: 'Cuori', azzurra: 'Bigliettino', quaderno: 'Quaderno', quadretti: 'Quadretti', notte: 'Notte stellata', mare: 'Mare', tramonto: 'Tramonto', kraft: 'Carta da pacchi' };
const FONT = { macchina: 'Macchina da scrivere', penna: 'A penna', corsivo: 'Corsivo', scuola: 'Quaderno', libro: 'Libro', allegro: 'Allegro' };
const COLORI = ['#6b2238', '#c22f52', '#f0649a', '#8b2aa0', '#2c58bd', '#0a7a80', '#2f7d3b', '#f2b01e', '#3b2414', '#111111', '#ffffff', '#ffe9a8'];
const FACCINE = ['❤️', '😘', '😍', '🥰', '😊', '😂', '🤪', '😎', '🥺', '😴', '🤗', '💋', '🌹', '🌸', '🌻', '🐻', '🐱', '🐶', '🦋', '⭐', '🌙', '🌈', '🍕', '🎈', '✨', '💍'];
const SPESSORI = { Fine: 3, Media: 6, Grossa: 12 };

const ICONE = {
  menu: '<path d="M4 8h16M4 15h10"/>', piu: '<path d="M12 5v14M5 12h14"/>', avanti: '<path d="m9 5 7 7-7 7"/>', indietro: '<path d="m15 5-7 7 7 7"/>', chiudi: '<path d="M6 6l12 12M18 6 6 18"/>',
  busta: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>', invia: '<path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/>', campana: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20h4"/>', aiuto: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.7M12 16.8v.1"/>',
  testo: '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>', foglio: '<path d="M6 3h8l4 4v14H6zM14 3v4h4"/>', penna: '<path d="m4 20 1-5L16 4l4 4L9 19z"/>', faccine: '<circle cx="12" cy="12" r="9"/><path d="M8 14s1.500 2.500 4 2.500 4-2.500 4-2.500M9 9.500v.1M15 9.500v.1"/>', gomma: '<path d="m4 15 9-10 7 6-8 9H8zM9 9.500l7 6"/>', annulla: '<path d="M8 5 4 9l4 4M4 9h10a5 5 0 0 1 0 10h-4"/>', rivedi: '<path d="M8 5l11 7-11 7z"/>', salta: '<path d="M5 5l9 7-9 7zM18 5v14"/>',
};
function ico(nome) {
  const t = document.createElement('template');
  t.innerHTML = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONE[nome]}</svg>`;
  return t.content.firstChild;
}

let stato = null;
let vista = 'casa';
let fermaAnimazione = null;

// ---------- attrezzi ----------
function el(tag, attr = {}, ...figli) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attr)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'class') n.className = v;
    else if (v === true) n.setAttribute(k, '');
    else if (v !== false && v != null) n.setAttribute(k, v);
  }
  n.append(...figli.filter((f) => f != null));
  return n;
}
async function chiedi(metodo, url, dati) {
  const r = await fetch(url, { method: metodo, headers: dati ? { 'Content-Type': 'application/json' } : {}, body: dati && JSON.stringify(dati) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.errore || 'rete'), { stato: r.status });
  return j;
}
function avvisa(t) {
  const a = document.getElementById('avviso');
  a.textContent = t; a.classList.add('su');
  clearTimeout(avvisa.t); avvisa.t = setTimeout(() => a.classList.remove('su'), 3500);
}
const quando = (iso) => new Date(iso).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' });
const aspetta = (ms) => new Promise((r) => setTimeout(r, ms));
function mostra(nome, ...nodi) {
  if (fermaAnimazione) { fermaAnimazione(); fermaAnimazione = null; }
  vista = nome; app.replaceChildren(...nodi.filter(Boolean)); scrollTo(0, 0);
}
// il tasto indietro di Android riporta alla pagina iniziale
function entra() { if (!history.state?.dentro) history.pushState({ dentro: true }, '', '/'); }
function indietro() { if (history.state?.dentro) history.back(); else casa(); }
addEventListener('popstate', () => casa());

// ---------- foglio ----------
function disegnaSegno(s) {
  let n;
  if (s.e) {
    n = document.createElementNS(SVG, 'text');
    n.textContent = s.e;
    n.setAttribute('x', s.x); n.setAttribute('y', s.y); n.setAttribute('font-size', s.s);
    n.setAttribute('text-anchor', 'middle'); n.setAttribute('dominant-baseline', 'central');
  } else {
    n = document.createElementNS(SVG, 'path');
    n.setAttribute('fill', 'none'); n.setAttribute('stroke', s.c); n.setAttribute('stroke-width', s.w);
    n.setAttribute('stroke-linecap', 'round'); n.setAttribute('stroke-linejoin', 'round');
    n.setAttribute('d', tracciato(s.p));
  }
  return n;
}
function tracciato(p) {
  let d = `M${p[0]} ${p[1]}`;
  if (p.length < 4) return d + `l.1 0`;
  for (let i = 2; i < p.length; i += 2) d += `L${p[i]} ${p[i + 1]}`;
  return d;
}
function creaFoglio(dati, contenuto) {
  const svg = document.createElementNS(SVG, 'svg');
  const foglio = el('div', {}, contenuto, svg);
  const cornice = el('div', { class: 'cornice' }, foglio);
  function vesti() {
    const carta = CARTE[dati.carta] ? dati.carta : 'antica';
    foglio.className = `foglio c-${carta}` + (foglio.classList.contains('disegna') ? ' disegna' : '');
    foglio.style.color = dati.colore || CARTE[carta];
    foglio.style.fontFamily = `${FONT[dati.font] ? dati.font : 'macchina'}, serif`;
  }
  function misura() {
    const k = cornice.clientWidth / 360;
    foglio.style.transform = `scale(${k})`;
    cornice.style.height = foglio.offsetHeight * k + 'px';
  }
  const ro = new ResizeObserver(misura); ro.observe(cornice); ro.observe(foglio);
  if (dati.altezza) foglio.style.minHeight = dati.altezza + 'px';
  vesti();
  return { cornice, foglio, svg, vesti };
}

// ---------- casa ----------
async function aggiorna() { stato = await chiedi('GET', '/api/stato'); }
async function casa() {
  try { await aggiorna(); } catch (e) { return e.stato === 401 ? senzaInvito() : mostra('errore', el('div', { class: 'pagina' }, el('h1', {}, 'Non riesco a collegarmi'), el('br'), el('button', { class: 'primario', onclick: casa }, 'Riprova'))); }
  disegnaCasa();
}
function disegnaCasa() {
  const ricevute = stato.lettere.filter((l) => !l.mia);
  const inviate = stato.lettere.filter((l) => l.mia);
  const chiuse = ricevute.filter((l) => !l.aperta).length;
  const daLeggere = ricevute.some((l) => l.aperta && !l.letta);
  const sotto = chiuse === 1 ? `${stato.altro} ti ha scritto: avvicina il portachiavi per leggere.`
    : chiuse ? `${chiuse} lettere ti aspettano: avvicina il portachiavi.` : daLeggere ? `Hai ancora qualcosa da leggere di ${stato.altro}.` : 'Nessuna lettera da aprire, per ora.';
  mostra('casa',
    el('div', { class: 'testa' },
      el('div', { class: 'barra' }, el('button', { class: 'tondo nudo', 'aria-label': 'Menu', onclick: apriMenu }, ico('menu'))),
      el('h1', {}, `Ciao ${stato.io}`),
      el('p', { class: 'nota' }, sotto),
      el('button', { class: 'pillola', onclick: componi },
        el('span', { class: 'facce', 'aria-hidden': 'true' }, faccia(stato.io), faccia(stato.altro)),
        `Scrivi a ${stato.altro}`,
        el('span', { class: 'piu' }, ico('piu'))),
      riquadroNotifiche()),
    el('div', { class: 'foglietto' },
      ...sezione('Per te', ricevute, `Qui arriveranno le lettere di ${stato.altro}.`),
      ...sezione('Scritte da te', inviate, 'La tua prima lettera apparirà qui.')));
}
const faccia = (nome) => el('span', { class: 'faccia' }, nome[0]);
function sezione(titolo, lettere, vuoto) {
  return [
    el('div', { class: 'titolo' }, el('h2', {}, titolo),
      lettere.length ? el('button', { 'aria-label': `Vedi tutte: ${titolo}`, onclick: () => tutte(titolo, lettere) }, ico('avanti')) : null),
    el('div', { class: 'striscia' }, ...(lettere.length ? lettere.slice(0, 8).map(scheda) : [el('div', { class: 'carta vuota' }, vuoto)])),
  ];
}
function tutte(titolo, lettere, vuoto = 'Ancora nessuna lettera.') {
  entra();
  mostra('tutte',
    el('div', { class: 'testa' }, el('div', { class: 'barra' }, tastoIndietro()), el('h1', {}, titolo)),
    el('div', { class: 'foglietto' }, el('div', { class: 'griglia' }, ...(lettere.length ? lettere.map(scheda) : [el('p', { class: 'nota' }, vuoto)]))));
}
const tastoIndietro = () => el('button', { class: 'tondo', 'aria-label': 'Indietro', onclick: indietro }, ico('indietro'));
function scheda(l) {
  const chiusa = !l.mia && !l.aperta;
  const daAprire = !l.mia && l.aperta && !l.letta;
  const segno = l.mia ? (l.letta ? 'Letta' : 'Non ancora letta') : chiusa ? 'Sigillata' : daAprire ? 'Da leggere' : 'Letta';
  const aspetto = chiusa || daAprire ? 'sigillata' : `c-${CARTE[l.carta] ? l.carta : 'antica'}`;
  return el('button', { class: 'carta ' + aspetto,
    onclick: () => chiusa ? avvisa('È sigillata: serve il portachiavi.') : daAprire ? ceralacca([l.id]) : leggi(l.id) },
    el('span', { class: 'cera', 'aria-hidden': 'true' }, '♥'),
    el('span', { class: 'etichetta' }, el('b', {}, segno), quando(l.data)));
}
function apriMenu() {
  const m = document.getElementById('menu');
  const voce = (icona, testo, fai) => el('button', { class: 'voce', onclick: () => { m.close(); fai(); } }, ico(icona), testo);
  m.replaceChildren(
    el('button', { class: 'chiudi', 'aria-label': 'Chiudi', onclick: () => m.close() }, ico('chiudi')),
    el('div', { class: 'chi' }, faccia(stato.io), `Ciao ${stato.io}`),
    voce('penna', `Scrivi a ${stato.altro}`, componi),
    voce('busta', 'Lettere per te', () => tutte('Per te', stato.lettere.filter((l) => !l.mia))),
    voce('invia', 'Scritte da te', () => tutte('Scritte da te', stato.lettere.filter((l) => l.mia))),
    voce('campana', 'Notifiche', attivaNotifiche),
    voce('aiuto', 'Come funziona', aiuto));
  m.onclick = (e) => { if (e.target === m) m.close(); };
  m.showModal();
}
function aiuto() {
  const d = document.getElementById('dialogo');
  d.replaceChildren(el('h2', {}, 'Come funziona'),
    el('p', {}, `Quando ${stato.altro} ti scrive, ricevi una notifica. La lettera resta sigillata finché non avvicini il tuo portachiavi al telefono. Dopo puoi rileggerla quando vuoi.`),
    el('div', { class: 'barra' }, el('span'), el('button', { class: 'primario', onclick: () => d.close() }, 'Ho capito')));
  d.showModal();
}
function senzaInvito() {
  mostra('errore', el('div', { class: 'pagina' }, el('h1', {}, 'Questa app è solo per due persone'), el('p', { class: 'nota' }, 'Apri prima il tuo link di invito su questo telefono, poi torna qui.')));
}

// ---------- notifiche ----------
const puoNotificare = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
function riquadroNotifiche() {
  if (!puoNotificare() || Notification.permission !== 'default') return null;
  return el('button', { class: 'avvisi', role: 'switch', 'aria-checked': 'false', onclick: attivaNotifiche },
    `Avvisami quando ${stato.altro} mi scrive`, el('span', { class: 'levetta' }));
}
async function attivaNotifiche() {
  if (!puoNotificare()) return avvisa('Qui le notifiche non sono disponibili.');
  if (Notification.permission === 'denied') return avvisa('Sono bloccate: riattivale dalle impostazioni di Chrome.');
  try {
    if (await Notification.requestPermission() !== 'granted') return;
    await iscrivi(); avvisa('Notifiche attive.');
    if (vista === 'casa') disegnaCasa();
  } catch { avvisa('Non sono riuscito ad attivarle. Riprova.'); }
}
async function iscrivi() {
  const reg = await navigator.serviceWorker.ready;
  const chiave = Uint8Array.from(atob(stato.vapid.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const s = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chiave });
  await chiedi('POST', '/api/push', s.toJSON());
}

// ---------- scrivere ----------
function componi() {
  entra();
  const chiave = 'bozza-' + stato.io;
  let d = { testo: '', segni: [], carta: 'antica', font: 'macchina', colore: '' };
  try { d = { ...d, ...JSON.parse(localStorage.getItem(chiave)) }; } catch {}
  delete d.altezza;
  const salva = () => localStorage.setItem(chiave, JSON.stringify(d));

  const area = el('textarea', { placeholder: `Caro/a ${stato.altro},`.replace('Caro/a', stato.altro === 'Leo' ? 'Caro' : 'Cara'), maxlength: 20000, 'aria-label': 'Testo della lettera' });
  area.value = d.testo;
  const { cornice, foglio, svg, vesti } = creaFoglio(d, area);
  const cresci = () => { area.style.height = 'auto'; area.style.height = area.scrollHeight + 'px'; };
  area.addEventListener('input', () => { d.testo = area.value; cresci(); salva(); });

  // disegno
  const p = { attrezzo: 'penna', colore: '#c22f52', spessore: 6, faccina: '❤️' };
  const ridisegna = () => svg.replaceChildren(...d.segni.map(disegnaSegno));
  let corrente = null, nodo = null, gomma = false;
  const punto = (e) => {
    const r = svg.getBoundingClientRect(); const k = 360 / foglio.getBoundingClientRect().width;
    return [(e.clientX - r.left) * k, (e.clientY - r.top) * k].map((n) => Math.round(n * 10) / 10);
  };
  function cancellaSotto([x, y]) {
    const vicino = (s) => {
      if (s.e) return Math.hypot(s.x - x, s.y - y) < s.s * .6;
      for (let i = 0; i < s.p.length; i += 2) if (Math.hypot(s.p[i] - x, s.p[i + 1] - y) < 9 + s.w) return true;
      return false;
    };
    const n = d.segni.length; d.segni = d.segni.filter((s) => !vicino(s));
    if (d.segni.length !== n) ridisegna();
  }
  svg.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary) return;
    const q = punto(e);
    if (p.attrezzo === 'faccine') { corrente = { e: p.faccina, x: q[0], y: q[1], s: p.spessore * 4 + 16 }; }
    else if (p.attrezzo === 'gomma') { gomma = true; cancellaSotto(q); }
    else corrente = { c: p.colore, w: p.spessore, p: q };
    if (corrente) { nodo = disegnaSegno(corrente); svg.append(nodo); }
    svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener('pointermove', (e) => {
    if (!e.isPrimary) return;
    if (gomma) return cancellaSotto(punto(e));
    if (!corrente) return;
    const q = punto(e);
    if (corrente.e) { [corrente.x, corrente.y] = q; nodo.setAttribute('x', q[0]); nodo.setAttribute('y', q[1]); }
    else if (corrente.p.length < 4000) { corrente.p.push(...q); nodo.setAttribute('d', tracciato(corrente.p)); }
  });
  svg.addEventListener('pointerup', (e) => {
    if (!e.isPrimary) return;
    if (corrente) d.segni.push(corrente);
    corrente = nodo = null; gomma = false; salva();
  });
  svg.addEventListener('pointercancel', () => { nodo?.remove(); corrente = nodo = null; gomma = false; salva(); });

  // pannello strumenti
  const pannello = el('div'); const schede = el('div', { class: 'fila capsule' });
  const fila = (...b) => el('div', { class: 'fila' }, ...b);
  function scelte(opzioni, attuale, scegli, crea) {
    const f = fila();
    for (const o of opzioni) {
      const b = crea(o); b.setAttribute('aria-pressed', o === attuale);
      b.addEventListener('click', () => { for (const x of f.children) x.setAttribute('aria-pressed', x === b); scegli(o); });
      f.append(b);
    }
    return f;
  }
  const colori = (attuale, scegli) => scelte(COLORI, attuale, scegli, (c) => { const b = el('button', { class: 'colore', 'aria-label': 'Colore ' + c }); b.style.background = c; return b; });
  const applica = () => { vesti(); cresci(); salva(); };
  const SCHEDE = {
    Testo: () => [
      scelte(Object.keys(FONT), d.font, (f) => { d.font = f; applica(); }, (f) => { const b = el('button', { class: 'carattere' }, FONT[f]); b.style.fontFamily = f; return b; }),
      colori(d.colore || CARTE[d.carta], (c) => { d.colore = c; applica(); }),
    ],
    Carta: () => [scelte(Object.keys(CARTE), d.carta, (c) => { d.carta = c; d.colore = ''; applica(); }, (c) => el('button', { class: `campione c-${c}`, 'aria-label': NOMI_CARTE[c], title: NOMI_CARTE[c] }))],
    Penna: () => [colori(p.colore, (c) => { p.colore = c; }), misure()],
    Faccine: () => [scelte(FACCINE, p.faccina, (f) => { p.faccina = f; }, (f) => el('button', { class: 'faccina' }, f)), misure()],
    Gomma: () => [el('p', { class: 'nota centro' }, 'Passa il dito su un disegno per cancellarlo.')],
  };
  function misure() {
    return scelte(Object.keys(SPESSORI), Object.keys(SPESSORI).find((k) => SPESSORI[k] === p.spessore), (k) => { p.spessore = SPESSORI[k]; }, (k) => el('button', { class: 'carattere' }, k));
  }
  const ICONA_SCHEDA = { Testo: 'testo', Carta: 'foglio', Penna: 'penna', Faccine: 'faccine', Gomma: 'gomma' };
  function apriScheda(nome) {
    const disegna = nome !== 'Testo' && nome !== 'Carta';
    foglio.classList.toggle('disegna', disegna);
    if (disegna) { p.attrezzo = nome.toLowerCase(); area.blur(); }
    schede.replaceChildren(
      ...Object.keys(SCHEDE).map((s) => el('button', { class: 'capsula', 'aria-pressed': String(s === nome), onclick: () => apriScheda(s) }, el('i', {}, ico(ICONA_SCHEDA[s])), s)),
      el('button', { class: 'capsula', onclick: () => { d.segni.pop(); ridisegna(); salva(); } }, el('i', {}, ico('annulla')), 'Annulla'));
    pannello.replaceChildren(...SCHEDE[nome]());
  }

  function invia() {
    if (!d.testo.trim() && !d.segni.length) return avvisa('La lettera è ancora vuota.');
    const dlg = document.getElementById('dialogo');
    const conferma = el('button', { class: 'primario', onclick: async () => {
      conferma.disabled = true;
      try {
        await chiedi('POST', '/api/lettere', { ...d, altezza: foglio.offsetHeight });
        localStorage.removeItem(chiave); dlg.close(); avvisa(`Lettera inviata a ${stato.altro}.`); indietro();
      } catch { conferma.disabled = false; dlg.close(); avvisa('Non è partita. La bozza è salva, riprova.'); }
    } }, 'Invia');
    dlg.replaceChildren(el('h2', {}, `La sigillo?`), el('p', {}, `${stato.altro} riceverà una notifica e potrà leggerla solo col portachiavi.`),
      el('div', { class: 'barra' }, el('button', { onclick: () => dlg.close() }, 'Non ancora'), conferma));
    dlg.showModal();
  }

  mostra('scrivi',
    el('div', { class: 'pagina' },
      el('div', { class: 'barra', style: 'margin-bottom: 16px' }, tastoIndietro(), el('button', { class: 'primario', onclick: invia }, 'Sigilla e invia')),
      cornice),
    el('div', { class: 'strumenti' }, pannello, schede));
  apriScheda('Testo'); ridisegna(); cresci();
  document.fonts.ready.then(cresci);
}

// ---------- leggere ----------
function ceralacca(ids) {
  entra();
  mostra('busta',
    el('div', { class: 'pagina', style: 'flex: none' }, tastoIndietro()),
    el('div', { class: 'arrivo' }, el('button', { class: 'busta', 'aria-label': 'Apri la lettera', onclick: () => leggi(ids[0], true) }, el('span', { class: 'cera' }, '♥'))),
    el('div', { class: 'foglietto basso' },
      el('h1', {}, `Da ${stato.altro}, per te`),
      el('p', { class: 'nota' }, ids.length > 1 ? "Ce n'è più di una: le altre ti aspettano nella pagina iniziale." : 'Il portachiavi ha sciolto il sigillo.'),
      el('button', { class: 'primario largo', onclick: () => leggi(ids[0], true) }, 'Apri la lettera')));
}
async function leggi(id, anima = false) {
  entra();
  // l'audio va creato durante il tocco
  const suoni = Array.from({ length: 4 }, () => { const a = new Audio('/tic.mp3'); a.preservesPitch = false; return a; });
  let l;
  try { l = await chiedi('GET', '/api/lettera/' + encodeURIComponent(id)); } catch { return avvisa('Non riesco ad aprirla. Riprova.'); }
  const scritto = el('span'), futuro = el('span', { class: 'futuro' }), cur = el('span', { class: 'cursore', 'aria-hidden': 'true' }, '|');
  const testo = el('div', { class: 'testo' }, scritto, cur, futuro);
  const { cornice, svg } = creaFoglio(l, testo);
  let turno = 0;

  const azione = el('button', { class: 'tondo', onclick: () => (azione.dataset.s ? completa() : scrivi()) });
  const imposta = (icona, testo) => { azione.replaceChildren(ico(icona)); azione.setAttribute('aria-label', testo); azione.title = testo; };
  mostra('leggi',
    el('div', { class: 'pagina' }, el('div', { class: 'barra', style: 'margin-bottom: 16px' }, tastoIndietro(), azione), cornice),
    el('div', { class: 'foglietto basso' },
      el('h2', {}, l.mia ? `Per ${stato.altro}` : `Da ${stato.altro}`),
      el('p', { class: 'nota' }, quando(l.data)),
      l.mia ? null : el('button', { class: 'primario largo', onclick: () => { if (history.state?.dentro) history.replaceState(null, '', '/'); componi(); } }, 'Rispondi')));
  fermaAnimazione = () => { turno++; };

  function completa() {
    turno++; scritto.textContent = l.testo; futuro.textContent = ''; cur.hidden = true;
    svg.replaceChildren(...l.segni.map(disegnaSegno));
    delete azione.dataset.s; imposta('rivedi', 'Rivedi mentre si scrive');
  }
  async function scrivi() {
    const mio = ++turno; const vivo = () => mio === turno;
    azione.dataset.s = 1; imposta('salta', 'Mostra tutta');
    svg.replaceChildren(); cur.hidden = false; scritto.textContent = ''; futuro.textContent = l.testo;
    await document.fonts.ready; await aspetta(500);
    const lettere = [...new Intl.Segmenter('it').segment(l.testo)].map((s) => s.segment);
    let fatto = '';
    for (let i = 0; i < lettere.length; i++) {
      if (!vivo()) return;
      const c = lettere[i]; fatto += c;
      scritto.textContent = fatto; futuro.textContent = l.testo.slice(fatto.length);
      let pausa;
      if (c === ',') pausa = 300;
      else if ('.!?;:'.includes(c)) pausa = 500;
      else {
        pausa = 60 + Math.random() * 30;
        const a = suoni[i % suoni.length];
        a.currentTime = 0; a.volume = pausa / 600; a.playbackRate = .9 + Math.random() * .2;
        a.play().catch(() => {});
      }
      await aspetta(pausa);
    }
    cur.hidden = true;
    // dopo le parole, i disegni si tracciano da soli
    const ritmo = Math.min(1, 12 / Math.max(1, l.segni.length));
    for (const s of l.segni) {
      if (!vivo()) return;
      const n = disegnaSegno(s); svg.append(n);
      if (s.e) { n.animate([{ opacity: 0 }, { opacity: 1 }], 250); await aspetta(250 * ritmo); }
      else {
        const lung = n.getTotalLength(); const t = Math.min(900, 120 + lung * 2) * ritmo;
        n.animate([{ strokeDasharray: lung, strokeDashoffset: lung }, { strokeDasharray: lung, strokeDashoffset: 0 }], t);
        await aspetta(t);
      }
    }
    if (vivo()) completa();
  }
  if (anima && !matchMedia('(prefers-reduced-motion: reduce)').matches) scrivi(); else completa();
}

// ---------- avvio ----------
async function avvio() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  const tap = /^\/t\/([\w-]+)$/.exec(location.pathname);
  history.replaceState(null, '', '/');
  try { await aggiorna(); } catch { return casa(); }
  if (tap) {
    try {
      await chiedi('POST', '/api/tap', { token: tap[1] });
      await aggiorna();
      const daLeggere = stato.lettere.filter((l) => !l.mia && l.aperta && !l.letta).reverse().map((l) => l.id);
      if (daLeggere.length) return ceralacca(daLeggere);
      avvisa('Nessuna lettera nuova, per ora.');
    } catch (e) { avvisa(e.stato === 403 ? 'Questo non è il tuo portachiavi.' : 'Non ha funzionato. Riprova il tap.'); }
  }
  disegnaCasa();
  if ('Notification' in window && Notification.permission === 'granted') iscrivi().catch(() => {});
}
async function controlla() {
  if (vista !== 'casa' || document.hidden || !stato) return;
  const prima = JSON.stringify(stato.lettere);
  try { await aggiorna(); } catch { return; }
  if (vista === 'casa' && JSON.stringify(stato.lettere) !== prima) disegnaCasa();
}
setInterval(controlla, 20000);
document.addEventListener('visibilitychange', controlla);
avvio();
