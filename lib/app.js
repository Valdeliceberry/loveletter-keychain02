// Le lettere chiuse non escono mai da qui senza il tap sul portachiavi.
// `query(sql, parametri)` restituisce le righe: Neon online, PGlite sul computer.
import { randomBytes } from 'node:crypto';
import * as webpush from 'web-push';

const NOMI = { giulia: 'Giulia', leo: 'Leo' };
const altro = (chi) => (chi === 'giulia' ? 'leo' : 'giulia');
const adesso = () => new Date().toISOString();
const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS lettere (id text PRIMARY KEY, da text NOT NULL, data text NOT NULL, aperta text, letta text, foglio text NOT NULL)',
  'CREATE TABLE IF NOT EXISTS push (endpoint text PRIMARY KEY, chi text NOT NULL, p256dh text NOT NULL, auth text NOT NULL)',
];

function json(stato, dati) {
  return Response.json(dati, { status: stato, headers: { 'Cache-Control': 'no-store' } });
}
class Rifiuto extends Error {}
async function corpo(req) {
  if (!(req.headers.get('content-type') || '').startsWith('application/json')) throw new Rifiuto('formato');
  const t = await req.text();
  if (t.length > 1_500_000) throw new Rifiuto('troppo grande');
  let v;
  try { v = JSON.parse(t); } catch { throw new Rifiuto('formato'); }
  if (!v || typeof v !== 'object') throw new Rifiuto('formato');
  return v;
}
function pulisci(d) {
  const testo = String(d.testo ?? '').slice(0, 20000);
  const num = (x) => Math.round(Number(x) * 10) / 10 || 0;
  const str = (x) => String(x ?? '').slice(0, 20);
  const segni = (Array.isArray(d.segni) ? d.segni : []).filter(Boolean).slice(0, 2000).map((s) => s.e
    ? { e: str(s.e), x: num(s.x), y: num(s.y), s: num(s.s) }
    : { c: str(s.c), w: num(s.w), p: (Array.isArray(s.p) ? s.p : []).slice(0, 4000).map(num) });
  return { testo, segni, carta: str(d.carta), font: str(d.font), colore: str(d.colore), altezza: Math.min(Math.max(num(d.altezza), 480), 20000) };
}

export function creaApp({ query, segreti, sicuro }) {
  let pronto;
  const prepara = () => (pronto ??= (async () => { for (const s of SCHEMA) await query(s, []); })().catch((e) => { pronto = null; throw e; }));

  function chiE(req) {
    const m = /(?:^|;\s*)sessione=([\w-]+)/.exec(req.headers.get('cookie') || '');
    return m && Object.keys(NOMI).find((k) => segreti[k].invito === m[1]);
  }

  async function notifica(chi) {
    // La notifica non contiene mai il testo della lettera.
    const msg = JSON.stringify({ title: `Una lettera da ${NOMI[altro(chi)]} 💌`, body: 'Avvicina il portachiavi per leggerla.' });
    const vapidDetails = { subject: 'https://example.com', ...segreti.vapid };
    const dispositivi = await query('SELECT * FROM push WHERE chi = $1', [chi]);
    await Promise.all(dispositivi.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, msg, { vapidDetails, timeout: 5000, urgency: 'high' });
      } catch (e) {
        if (e.statusCode === 404 || e.statusCode === 410) await query('DELETE FROM push WHERE endpoint = $1', [s.endpoint]);
        else console.error('Notifica non inviata:', e.statusCode || e.message);
      }
    }));
  }

  async function smista(req, percorso) {
    if (percorso.startsWith('/entra/')) {
      const t = percorso.slice(7);
      const headers = { Location: '/', 'Cache-Control': 'no-store' };
      if (Object.keys(NOMI).some((k) => segreti[k].invito === t)) {
        headers['Set-Cookie'] = `sessione=${t}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${sicuro ? '; Secure' : ''}`;
      }
      return new Response(null, { status: 302, headers });
    }

    const io = chiE(req);
    if (!io) return json(401, { errore: 'accesso' });
    await prepara();
    const rotta = `${req.method} ${percorso}`;

    if (rotta === 'GET /api/stato') {
      const righe = await query("SELECT id, da, data, aperta, letta, foglio::json->>'carta' AS carta FROM lettere ORDER BY data DESC", []);
      return json(200, {
        io: NOMI[io], altro: NOMI[altro(io)], vapid: segreti.vapid.publicKey,
        lettere: righe.map((l) => ({ id: l.id, mia: l.da === io, data: l.data, aperta: !!l.aperta, letta: !!l.letta, carta: l.da === io || l.aperta ? l.carta : null })),
      });
    }
    if (req.method === 'GET' && percorso.startsWith('/api/lettera/')) {
      const [l] = await query('SELECT * FROM lettere WHERE id = $1', [percorso.slice(13)]);
      if (!l) return json(404, { errore: 'non trovata' });
      if (l.da !== io && !l.aperta) return json(403, { errore: 'chiusa' });
      if (l.da !== io && !l.letta) await query('UPDATE lettere SET letta = $1 WHERE id = $2', [adesso(), l.id]);
      return json(200, { ...JSON.parse(l.foglio), data: l.data, mia: l.da === io });
    }
    if (rotta === 'POST /api/lettere') {
      const foglio = pulisci(await corpo(req));
      if (!foglio.testo.trim() && !foglio.segni.length) return json(400, { errore: 'vuota' });
      await query('INSERT INTO lettere (id, da, data, foglio) VALUES ($1, $2, $3, $4)', [randomBytes(18).toString('base64url'), io, adesso(), JSON.stringify(foglio)]);
      // la lettera è già salva: un problema con la notifica non deve farla sembrare persa
      await notifica(altro(io)).catch((e) => console.error('Notifica non inviata:', e.message));
      return json(201, { ok: true });
    }
    if (rotta === 'POST /api/tap') {
      const b = await corpo(req);
      if (b.token !== segreti[io].portachiavi) return json(403, { errore: 'portachiavi' });
      const righe = await query('UPDATE lettere SET aperta = $1 WHERE da <> $2 AND aperta IS NULL RETURNING id', [adesso(), io]);
      return json(200, { sbloccate: righe.map((r) => r.id) });
    }
    if (rotta === 'POST /api/push') {
      const s = await corpo(req);
      if (!/^https:\/\//.test(s.endpoint || '') || !s.keys?.p256dh || !s.keys?.auth) return json(400, { errore: 'formato' });
      await query(`INSERT INTO push (endpoint, chi, p256dh, auth) VALUES ($1, $2, $3, $4)
        ON CONFLICT (endpoint) DO UPDATE SET chi = $2, p256dh = $3, auth = $4`, [String(s.endpoint), io, String(s.keys.p256dh), String(s.keys.auth)]);
      return json(200, { ok: true });
    }
    return json(404, { errore: 'non trovata' });
  }

  return async (req, percorso) => {
    try { return await smista(req, percorso); } catch (e) {
      if (e instanceof Rifiuto) return json(400, { errore: e.message });
      console.error(e);
      return json(500, { errore: 'interno' });
    }
  };
}
