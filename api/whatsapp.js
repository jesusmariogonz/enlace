// Webhook de WhatsApp Cloud API (número de PRUEBA del equipo; no es del DIF).
// Conversación guiada por reglas, sin IA. La IA no decide nada y no se prometen apoyos.
const crypto = require('crypto');
const st = require('./_store');

const LOCS = ['Huixquilucan de Degollado (cabecera)', 'Santa Cruz Ayotuxco', 'San Francisco Ayotuxco', 'El Hielo', 'San Francisco Dos Ríos', 'La Magdalena Chichicaspa', 'Jesús del Monte', 'San Fernando', 'Santiago Yancuitlalpan', 'Zacamulpa'];
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const LOCKEY = [['hielo', 'El Hielo'], ['santa cruz', 'Santa Cruz Ayotuxco'], ['san francisco ayotuxco', 'San Francisco Ayotuxco'], ['dos rios', 'San Francisco Dos Ríos'], ['chichicaspa', 'La Magdalena Chichicaspa'], ['magdalena', 'La Magdalena Chichicaspa'], ['jesus del monte', 'Jesús del Monte'], ['san fernando', 'San Fernando'], ['yancuitlalpan', 'Santiago Yancuitlalpan'], ['zacamulpa', 'Zacamulpa'], ['cabecera', 'Huixquilucan de Degollado (cabecera)'], ['degollado', 'Huixquilucan de Degollado (cabecera)'], ['ayotuxco', null]];
const RX = {
  movilidad: /llevar|transporte|veh[ií]culo|traslad|no puede(n)? (ir|salir|caminar)|doctor|cita|camion|camión/,
  psico: /triste|ansiedad|decaíd|deprim|psic|ánimo|sola\b|llorar/,
  accesibilidad: /rampa|silla de ruedas|andadera|bast[oó]n|discapacidad|ciego|sordo|banqueta/,
  alimento: /comida|despensa|hambre|comedor|desayun|alimento/,
  salud: /m[eé]dico|medicina|clinica|clínica|consulta|enferm|presi[oó]n|az[uú]car/,
  soledad: /vive sola|solo en casa|nadie (la|lo) visita|soledad|convivir/,
  cuidadores: /cuido|cuidadora|cuidar|agotad|descanso/,
  juridica: /pensi[oó]n|testamento|terreno|escritura|custodia|divorcio|abogado|denunci/
};
const NAME = { movilidad: 'Movilidad y traslado', psico: 'Bienestar emocional', accesibilidad: 'Accesibilidad y ayudas funcionales', alimento: 'Apoyo alimentario', salud: 'Salud', soledad: 'Soledad y convivencia', cuidadores: 'Apoyo a cuidadores', juridica: 'Orientación jurídica' };
const SRV = { movilidad: 'traslado', psico: 'psico', accesibilidad: 'apoyo_funcional', alimento: 'comedor', salud: 'medica', soledad: 'clubes', cuidadores: 'psico', juridica: 'juridica' };
const classify = t => { let best = null, bs = 0; for (const [k, r] of Object.entries(RX)) { const m = t.toLowerCase().match(new RegExp(r.source, 'g')); const n = m ? m.length : 0; if (n > bs) { bs = n; best = k; } } return best; };
const findLoc = t => { const n = norm(t); for (const [k, v] of LOCKEY) if (n.includes(k)) return v; return null; };
const RIESGO = /(me quiero morir|quiero morirme|suicid|me pega|me golpe|violencia|emergencia|me amenaza|ya no quiero vivir)/i;
const NOTA = 'Esto es una demostración con un número de prueba del Equipo 3. No es del DIF y no aprueba ningún apoyo.';
const AYUDA = 'Si hay riesgo inmediato, llame al 911.\n\n';

// Máquina de pasos por reglas. Se reconstruye reproduciendo los mensajes anteriores.
function step(s, text) {
  const t = text.trim(), tl = norm(t);
  if (s.phase === 'send') s.phase = 'done';
  if (s.phase === 'done') { if (/^(hola|nuevo|reiniciar|empezar|inicio)/.test(tl)) { Object.assign(s, { phase: 'need', nec: null, cat: null, loc: null }); return 'Hola. Soy el asistente de demostración de Enlace Claro. Cuénteme con sus palabras qué necesita usted o su familia. No escriba nombres completos, domicilios ni teléfonos.'; } return 'Su solicitud ya quedó registrada. Si quiere hacer otra, escriba "nuevo".'; }
  if (s.phase === 'need') {
    s.risk = RIESGO.test(t);
    if (t.length < 4 || /^(hola|buenas|buenos dias|buen dia|hey|ayuda)\W*$/.test(tl)) return 'Hola. Soy el asistente de demostración de Enlace Claro. Cuénteme con sus palabras qué necesita usted o su familia. No escriba nombres completos, domicilios ni teléfonos.';
    s.nec = t.slice(0, 240); s.cat = classify(t); const l = findLoc(t); if (l) s.loc = l;
    const pre = (s.risk ? AYUDA : '') + (s.cat ? `Entendí que se trata de: ${NAME[s.cat]}. Una persona del DIF lo confirmará.\n` : 'Gracias por contármelo. Una persona del DIF revisará de qué se trata.\n');
    if (s.loc) { s.phase = 'confirm'; return pre + resumen(s); }
    s.phase = 'loc'; return pre + '¿En qué localidad vive? Por ejemplo: El Hielo, Santa Cruz Ayotuxco o la cabecera.';
  }
  if (s.phase === 'loc') {
    const l = findLoc(t); if (!l) return 'No identifiqué la localidad. Escriba solo el nombre, por ejemplo: El Hielo, Santa Cruz Ayotuxco, Zacamulpa o la cabecera.';
    s.loc = l; s.phase = 'confirm'; return resumen(s);
  }
  if (s.phase === 'confirm') {
    if (/^(si|sí|s|ok|claro|enviar|envialo|envíalo|correcto)\b/.test(tl)) { s.phase = 'send'; return null; }
    if (/^(no|corregir|cambiar)\b/.test(tl)) { s.phase = 'need'; s.nec = null; s.cat = null; s.loc = null; return 'Sin problema. Cuénteme de nuevo qué necesita.'; }
    return 'Responda SÍ para enviarlo a revisión o NO para corregirlo.';
  }
  return 'Escriba "nuevo" para empezar.';
}
const resumen = s => `Resumen:\n• Necesidad: ${s.nec}\n• Categoría sugerida: ${s.cat ? NAME[s.cat] : 'por definir'}\n• Localidad: ${s.loc}\n\n¿Lo envío para revisión de una persona del DIF? Responda SÍ o NO.`;

async function send(to, body) {
  const r = await fetch(`https://graph.facebook.com/v21.0/${process.env.WA_PHONE_ID}/messages`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.WA_TOKEN}` }, body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'text', text: { body: body.slice(0, 3800) } }) });
  if (!r.ok) console.error('wa send', r.status, (await r.text()).slice(0, 200));
}

async function handle(from, msgId, text) {
  const key = st.hash(from);                       // no se guarda el teléfono
  const prefix = `wa/${key}/`;
  const hist = (await st.listPrefix(prefix, 200)).sort((a, b) => (a.pathname < b.pathname ? -1 : 1));
  const recs = (await Promise.all(hist.map(b => st.readJson(b.pathname)))).filter(Boolean);
  if (recs.some(r => r.id === msgId)) return;      // reintento de Meta: ya lo atendimos
  const s = { phase: 'need', nec: null, cat: null, loc: null, risk: false };
  for (const r of recs) step(s, r.text);
  await st.writeJson(`${prefix}${st.pad(Date.now())}-${msgId.slice(-8).replace(/\W/g, '')}.json`, { id: msgId, text: text.slice(0, 500) });
  let reply = step(s, text);
  if (s.phase === 'send') {
    const folio = await st.nextFolio('EC-WA');
    await st.addCase({ folio, canal: 'Digital', srv: SRV[s.cat] || 'traslado', loc: s.loc, rol: 'familiar', nec: s.nec, acc: [], ok: [], pend: [], estado: 'Pendiente de revisión', prio: 'Sin definir', hist: [], via: 'whatsapp', creado: new Date().toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Mexico_City' }) });
    s.phase = 'done';
    reply = `Listo. Su número de folio es ${folio}.\n\nQué sigue:\n1. Una persona del DIF revisa lo que usted contó.\n2. Si falta algo, el DIF decide cómo pedírselo.\n3. También puede acudir en persona al DIF: 55 8284 1740.\n\nNo se promete ningún traslado, cita o apoyo. ${NOTA}\nPara hacer otra solicitud, escriba "nuevo".`;
  }
  if (reply) await send(from, reply);
}

module.exports = async (req, res) => {
  if (req.method === 'GET') {                       // verificación del webhook por Meta
    const q = req.query || {};
    if (q['hub.mode'] === 'subscribe' && process.env.WA_VERIFY_TOKEN && q['hub.verify_token'] === process.env.WA_VERIFY_TOKEN) return res.status(200).send(q['hub.challenge']);
    return res.status(403).send('forbidden');
  }
  if (req.method !== 'POST') return res.status(405).end();
  try {
    const raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    if (st.enabled() && process.env.WA_TOKEN && process.env.WA_PHONE_ID) {
      const msgs = (((body.entry || [])[0] || {}).changes || [])[0]?.value?.messages || [];
      for (const m of msgs) {
        if (m.type === 'text' && m.text && m.text.body) await handle(m.from, m.id, m.text.body);
        else if (m.from) await send(m.from, 'Por ahora solo puedo leer mensajes de texto. Escríbame con sus palabras qué necesita.');
      }
    }
  } catch (e) { console.error('wa', e); }
  res.status(200).end();                            // siempre 200 para que Meta no reintente en bucle
};
