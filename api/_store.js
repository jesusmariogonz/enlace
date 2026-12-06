// Almacenamiento en Vercel Blob (privado). Cada registro es un archivo propio:
// así las lecturas no quedan en caché y no hay choques al escribir.
const crypto = require('crypto');
let blob;
async function lib() { return blob || (blob = await import('@vercel/blob')); }
const enabled = () => !!process.env.BLOB_READ_WRITE_TOKEN;
const pad = n => String(n).padStart(13, '0');

async function readJson(pathname) {
  const { get } = await lib();
  const r = await get(pathname, { access: 'private' });
  if (!r || r.statusCode !== 200 || !r.stream) return null;
  try { return JSON.parse(await new Response(r.stream).text()); } catch { return null; }
}
async function writeJson(pathname, obj) {
  const { put } = await lib();
  await put(pathname, JSON.stringify(obj), { access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true });
}
async function listPrefix(prefix, limit = 200) {
  const { list } = await lib();
  const out = []; let cursor;
  do {
    const r = await list({ prefix, limit: Math.min(1000, limit - out.length), cursor });
    out.push(...r.blobs); cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor && out.length < limit);
  return out;
}
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 14);

async function addCase(c) {
  const id = c.id || crypto.randomBytes(5).toString('hex');
  const rec = { ...c, id, creadoMs: Date.now() };
  await writeJson(`cases/${pad(rec.creadoMs)}-${id}.json`, rec);
  return rec;
}
async function listCases() {
  const bl = (await listPrefix('cases/', 200)).sort((a, b) => (a.pathname < b.pathname ? 1 : -1)).slice(0, 100);
  const all = await Promise.all(bl.map(b => readJson(b.pathname)));
  return all.filter(Boolean);
}
async function nextFolio(prefix) {
  const n = (await listPrefix('cases/', 1000)).length + 1;
  return `${prefix}-${String(n).padStart(4, '0')}`;
}
module.exports = { enabled, readJson, writeJson, listPrefix, hash, addCase, listCases, nextFolio, pad };
