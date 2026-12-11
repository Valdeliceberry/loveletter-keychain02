// Punto d'ingresso su Vercel (vedi "rewrites" in vercel.json).
import { neon } from '@neondatabase/serverless';
import { creaApp } from '../lib/app.js';

let app;
export default {
  fetch(req) {
    if (!app) {
      const sql = neon(process.env.DATABASE_URL);
      app = creaApp({ query: (t, p) => sql.query(t, p), segreti: JSON.parse(process.env.SEGRETI), sicuro: true });
    }
    const u = new URL(req.url);
    return app(req, u.searchParams.get('percorso') ?? u.pathname);
  },
};
