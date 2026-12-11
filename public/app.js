'use strict';
const app = document.getElementById('app');
const SVG = 'http://www.w3.org/2000/svg';

const CARTE = { antica: '#6b2238', fiori: '#8b2aa0', cuori: '#a81e4a', azzurra: '#2c58bd', quaderno: '#1d3f8f', quadretti: '#24524a', notte: '#ffe9a8', mare: '#0a5560', tramonto: '#7a1f3d', kraft: '#3b2414' };
const NOMI_CARTE = { antica: 'Antica', fiori: 'Fiori', cuori: 'Cuori', azzurra: 'Bigliettino', quaderno: 'Quaderno', quadretti: 'Quadretti', notte: 'Notte stellata', mare: 'Mare', tramonto: 'Tramonto', kraft: 'Carta da pacchi' };
const FONT = { macchina: 'Macchina da scrivere', penna: 'A penna', corsivo: 'Corsivo', scuola: 'Quaderno', libro: 'Libro', allegro: 'Allegro' };
const COLORI = ['#6b2238', '#c22f52', '#f0649a', '#8b2aa0', '#2c58bd', '#0a7a80', '#2f7d3b', '#f2b01e', '#3b2414', '#111111', '#ffffff', '#ffe9a8'];
const FACCINE = ['❤️', '😘', '😍', '🥰', '😊', '😂', '🤪', '😎', '🥺', '😴', '🤗', '💋', '🌹', '🌸', '🌻', '🐻', '🐱', '🐶', '🦋', '⭐', '🌙', '🌈', '🍕', '🎈', '✨', '💍'];
const SPESSORI = { Fine: 3, Media: 6, Grossa: 12 };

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
  try { await aggiorna(); } catch (e) { return e.stato === 401 ? senzaInvito() : mostra('errore', el('h1', {}, 'Non riesco a collegarmi'), el('button', { class: 'primario', onclick: casa }, 'Riprova')); }
  disegnaCasa();
}
function disegnaCasa() {
  const ricevute = stato.lettere.filter((l) => !l.mia);
  const inviate = stato.lettere.filter((l) => l.mia);
  const chiuse = ricevute.filter((l) => !l.aperta).length;
  const titolo = chiuse === 1 ? `${stato.altro} ti ha scritto una lettera` : chiuse ? `${chiuse} lettere di ${stato.altro} ti aspettano` : `Ciao ${stato.io}`;
  mostra('casa',
    el('h1', {}, titolo),
    chiuse ? el('p', { class: 'nota' }, 'Avvicina il portachiavi al telefono per aprire.') : null,
    el('button', { class: 'primario largo', onclick: componi }, `Scrivi a ${stato.altro}`),
    riquadroNotifiche(),
    el('h2', {}, 'Per te'),
    ricevute.length ? el('div', { class: 'buste' }, ...ricevute.map(busta)) : el('p', { class: 'nota' }, `Qui arriveranno le lettere di ${stato.altro}.`),
    ...(inviate.length ? [el('h2', {}, 'Scritte da te'), el('div', { class: 'buste' }, ...inviate.map(busta))] : []),
  );
}
function busta(l) {
  const chiusa = !l.mia && !l.aperta;
  const segno = l.mia ? (l.letta ? 'Letta' : 'Non letta') : chiusa ? 'Chiusa' : l.letta ? '' : 'Da leggere';
  return el('button', { class: 'busta' + (chiusa || (l.mia && !l.letta) ? '' : ' aperta'), 'aria-label': `Lettera del ${quando(l.data)} ${segno}`,
    onclick: () => chiusa ? avvisa('È sigillata: serve il portachiavi.') : l.mia || l.letta ? leggi(l.id) : ceralacca([l.id]) },
    el('span', { class: 'cera' }, '♥'),
    el('span', { class: 'quando' }, el('span', {}, quando(l.data)), el('b', {}, segno)));
}
function senzaInvito() {
  mostra('errore', el('h1', {}, 'Questa app è solo per due persone'), el('p', { class: 'nota' }, 'Apri prima il tuo link di invito su questo telefono, poi torna qui.'));
}

// ---------- notifiche ----------
function riquadroNotifiche() {
  if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window) || Notification.permission === 'granted') return null;
  if (Notification.permission === 'denied') return el('div', { class: 'riquadro' }, 'Le notifiche sono bloccate. Puoi riattivarle dalle impostazioni di questo sito in Chrome.');
  return el('div', { class: 'riquadro' },
    el('p', {}, `Vuoi sapere subito quando ${stato.altro} ti scrive?`),
    el('button', { class: 'secondario', onclick: async () => {
      try { if (await Notification.requestPermission() === 'granted') { await iscrivi(); avvisa('Notifiche attive.'); } }
      catch { avvisa('Non sono riuscita ad attivare le notifiche. Riprova.'); }
      casa();
    } }, 'Attiva le notifiche'));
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
  const pannello = el('div'); const schede = el('div', { class: 'schede', role: 'tablist' });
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
    Scrivi: () => [
      scelte(Object.keys(FONT), d.font, (f) => { d.font = f; applica(); }, (f) => { const b = el('button', { class: 'carattere' }, FONT[f]); b.style.fontFamily = f; return b; }),
      colori(d.colore || CARTE[d.carta], (c) => { d.colore = c; applica(); }),
    ],
    Carta: () => [scelte(Object.keys(CARTE), d.carta, (c) => { d.carta = c; d.colore = ''; applica(); }, (c) => el('button', { class: `campione c-${c}`, 'aria-label': NOMI_CARTE[c], title: NOMI_CARTE[c] }))],
    Disegna: () => {
      const extra = el('div');
      const mostraExtra = () => extra.replaceChildren(...(p.attrezzo === 'penna' ? [colori(p.colore, (c) => { p.colore = c; })]
        : p.attrezzo === 'faccine' ? [scelte(FACCINE, p.faccina, (f) => { p.faccina = f; }, (f) => el('button', { class: 'faccina' }, f))] : []));
      mostraExtra();
      const attrezzi = scelte(['penna', 'faccine', 'gomma'], p.attrezzo, (a) => { p.attrezzo = a; mostraExtra(); }, (a) => el('button', { class: 'carattere' }, { penna: 'Penna', faccine: 'Faccine', gomma: 'Gomma' }[a]));
      const misure = scelte(Object.keys(SPESSORI), Object.keys(SPESSORI).find((k) => SPESSORI[k] === p.spessore), (k) => { p.spessore = SPESSORI[k]; }, (k) => el('button', {}, k));
      misure.append(el('button', { onclick: () => { d.segni.pop(); ridisegna(); salva(); } }, 'Annulla'));
      return [attrezzi, extra, misure];
    },
  };
  function apriScheda(nome) {
    foglio.classList.toggle('disegna', nome === 'Disegna');
    if (nome === 'Disegna') area.blur();
    schede.replaceChildren(...Object.keys(SCHEDE).map((s) => el('button', { role: 'tab', 'aria-selected': String(s === nome), onclick: () => apriScheda(s) }, s)));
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
    el('div', { class: 'barra' }, el('button', { onclick: indietro }, '← Indietro'), el('button', { class: 'primario', onclick: invia }, 'Sigilla e invia')),
    cornice, el('div', { class: 'strumenti' }, schede, pannello));
  apriScheda('Scrivi'); ridisegna(); cresci();
  document.fonts.ready.then(cresci);
}

// ---------- leggere ----------
function ceralacca(ids) {
  entra();
  mostra('busta', el('div', { class: 'barra' }, el('button', { onclick: indietro }, '← Indietro')),
    el('div', { class: 'centro' },
      el('h1', {}, `Da ${stato.altro}, per te`),
      el('button', { class: 'busta grande', 'aria-label': 'Apri la lettera', onclick: () => leggi(ids[0], true) }, el('span', { class: 'cera' }, '♥')),
      el('p', { class: 'nota' }, 'Tocca la ceralacca per aprire'),
      ids.length > 1 ? el('p', { class: 'nota' }, `Ce n'è più di una: le altre ti aspettano nella pagina iniziale.`) : null));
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

  const azione = el('button', { onclick: () => (azione.dataset.s ? completa() : scrivi()) });
  mostra('leggi', el('div', { class: 'barra' }, el('button', { onclick: indietro }, '← Indietro'), azione), cornice,
    el('p', { class: 'nota centro' }, `${l.mia ? 'Scritta da te' : 'Da ' + stato.altro}, ${quando(l.data)}`));
  fermaAnimazione = () => { turno++; };

  function completa() {
    turno++; scritto.textContent = l.testo; futuro.textContent = ''; cur.hidden = true;
    svg.replaceChildren(...l.segni.map(disegnaSegno));
    delete azione.dataset.s; azione.textContent = 'Rivedi scrivere';
  }
  async function scrivi() {
    const mio = ++turno; const vivo = () => mio === turno;
    azione.dataset.s = 1; azione.textContent = 'Mostra tutta';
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
