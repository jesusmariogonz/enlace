const st = require('./_store');
const LIM = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').slice(0, n);
module.exports = async (req, res) => {
  res.setHeader('cache-control', 'no-store');
  if (!st.enabled()) return res.status(503).json({ error: 'sin_almacenamiento' });
  try {
    if (req.method === 'GET') return res.status(200).json({ cases: await st.listCases() });
    if (req.method === 'POST') {
      const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      const canal = ['Digital', 'Promotor'].includes(b.canal) ? b.canal : 'Digital';
      const folio = await st.nextFolio(canal === 'Promotor' ? 'CM-PR' : 'CM-WEB');
      const rec = await st.addCase({ id: b.id ? LIM(b.id, 24).replace(/\W/g, "") : undefined,
        folio, canal, srv: LIM(b.srv, 30), nombre: LIM(b.nombre, 60), loc: LIM(b.loc, 80), rol: LIM(b.rol, 20), nec: LIM(b.nec, 240),
        acc: (Array.isArray(b.acc) ? b.acc : []).slice(0, 8).map(x => LIM(x, 40)),
        ok: (Array.isArray(b.ok) ? b.ok : []).slice(0, 12).map(x => LIM(x, 60)),
        pend: (Array.isArray(b.pend) ? b.pend : []).slice(0, 12).map(x => LIM(x, 60)),
        estado: 'Pendiente de revisión', prio: 'Sin definir', hist: [], creado: new Date().toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Mexico_City' }), via: 'web'
      });
      return res.status(200).json({ folio: rec.folio, id: rec.id });
    }
    res.status(405).end();
  } catch (e) { res.status(500).json({ error: String(e.message || e).slice(0, 120) }); }
};
