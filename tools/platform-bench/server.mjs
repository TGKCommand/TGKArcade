// THE STAND-IN SERVER. The game's real server code (submit-mode for Arcade, Realistic and Rally, submit-run for Drift) with a database that lives in this program's memory and is gone when it ends.
// It holds no address, key or password of the real server. Its login tokens are signed with a throwaway secret, which the real server refuses.
import fs from 'fs'; import os from 'os'; import path from 'path'; import crypto from 'crypto'; import { pathToFileURL } from 'url';
export const TODAY = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const b64 = (b) => Buffer.from(b).toString('base64url');
export const SECRET = 'platform-bench-' + crypto.randomBytes(24).toString('hex');
export const token = (sub = 'bench-player') => { const n = Math.floor(Date.now() / 1000), h = b64('{"alg":"HS256","typ":"JWT"}'), p = b64(JSON.stringify({ iss: 'tgk-daily-race', iat: n, exp: n + 6 * 3600, sub })); return h + '.' + p + '.' + crypto.createHmac('sha256', SECRET).update(h + '.' + p).digest('base64url'); };
export async function makeServer(BE, o) {
  const fn = BE + '/supabase/functions/', imp = (f) => import(pathToFileURL(fn + f).href), { handle } = await imp('submit-mode/handler.ts'), cores = { real: (await imp('submit-mode/core_real.js')).default, arcade: (await imp('submit-mode/core_arcade.js')).default, rally: (await imp('submit-mode/core_rally.js')).default }, M = (await imp('submit-mode/modes.js')).default;
  let FILES = {}; try { FILES = (await imp('preview-core/files.ts')).FILES; } catch (e) { }
  const T = {}, st = { d: {}, p: {}, runs: {} };
  // Drift is checked by the older function, which talks to its database itself: the same file, with that one import pointed at a table in memory
  const q = (t) => { const rows = T[t] = T[t] || []; let f = [], op = 'select', val = null, one = false, head = false; const run = () => { const hit = rows.filter((r) => f.every((x) => x(r))); if (t === 'players' && op === 'select') return { data: one ? { id: 'bench-player', banned: false, is_staff: false, coins: 0 } : [], error: null };
      if (op === 'insert') { rows.push(...[].concat(val)); return { data: null, error: null }; } if (op === 'upsert') { [].concat(val).forEach((v) => { const i = rows.findIndex((r) => r.race_date === v.race_date && r.player_id === v.player_id); if (i < 0) rows.push(v); else Object.assign(rows[i], v); }); return { data: null, error: null }; } if (op === 'update') { hit.forEach((r) => Object.assign(r, val)); return { data: null, error: null }; }
      return { data: head ? null : one ? hit[0] || null : hit, error: null, count: hit.length }; };
    const c = { select: (a, b) => { if (b && b.head) head = true; return c; }, insert: (v) => { op = 'insert'; val = v; return c; }, upsert: (v) => { op = 'upsert'; val = v; return c; }, update: (v) => { op = 'update'; val = v; return c; }, eq: (k, v) => { f.push((r) => r[k] === v); return c; }, gt: (k, v) => { f.push((r) => r[k] > v); return c; }, maybeSingle: () => { one = true; return c; }, single: () => { one = true; return c; }, then: (a, b) => Promise.resolve(run()).then(a, b) }; for (const k of ['like', 'limit', 'order', 'neq', 'in', 'is', 'lt', 'gte', 'lte', 'not']) c[k] = () => c; return c; };
  let drift = null; globalThis.__benchClient = () => ({ from: q, rpc: async () => ({ data: null, error: { message: 'bench' } }) });
  globalThis.self = globalThis; globalThis.Deno = { env: { get: (k) => ({ SUPABASE_URL: 'http://memory.invalid', SUPABASE_SERVICE_ROLE_KEY: 'none', SESSION_SECRET: SECRET }[k]) }, serve: (h) => { drift = h; } };
  const src = fs.readFileSync(fn + 'submit-run/index.ts', 'utf8').replace(/^import \{ createClient \} from .*$/m, 'const createClient: any = (globalThis as any).__benchClient;'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bench-')) + '/drift.mts'; if (/^import /m.test(src)) throw new Error('submit-run has a new import: the stand-in must be looked at'); fs.writeFileSync(tmp, src); await import(pathToFileURL(tmp).href);
  const db = { player: async () => ({ banned: false, is_staff: false }), modesPublic: async () => true, rerolls: async () => 0, day: async (d, m) => st.d[d + m] || null, setDay: async (r) => { st.d[r.race_date + r.mode] = r; }, pinDay: async (r) => { st.d[r.race_date + r.mode] = st.d[r.race_date + r.mode] || r; }, par: async (d, m) => st.p[d + m] || null, setPar: async (d, m, ms, key) => { st.p[d + m] = { par_ms: ms, par_key: key }; }, rewardFinish: async () => ({ rewards: [], coins: 0 }), rallyOpen: async () => true, rallyDay: async () => ({ stage: o.stage, sky: 'auto', salt: o.rsalt, attempt: 1, par_ms: 120000 }),
    run: async (d, m, u) => st.runs[d + m + u] || null, saveBest: async (r) => { st.runs[r.race_date + r.mode + r.player_id] = r; return true; }, bumpTries: async () => { }, place: async () => 1, logAttempt: async () => { }, board: async () => [] };
  // the same course every time (o.seed): numbers can only be compared on the same road
  const rand = () => { let a = 0; return () => { a++; return ((a * 2654435761 + o.seed * 40503) >>> 0) % 1000 / 1000; }; };
  const HD = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization,apikey,content-type,x-client-info,prefer' }, J = (s, b) => ({ status: s, contentType: 'application/json', headers: HD, body: JSON.stringify(b) });
  return { HD, memory: { T, st }, async answer(u, method, body, auth) {
      if (method === 'OPTIONS') return { status: 204, headers: HD, body: '' }; let b = {}; try { b = JSON.parse(body || '{}'); } catch (e) { }
      const rq = (p) => new Request('https://stand-in.invalid' + p, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://race.tgkmotorsport.com', ...(auth ? { Authorization: auth } : {}) }, body });
      if (/functions\/v1\/submit-mode/.test(u)) { const r = await handle(rq('/submit-mode'), { secret: SECRET, allowedOrigins: ['https://race.tgkmotorsport.com'], db, cores, M, now: Date.now(), rand: rand(), defer: () => { } }); return { status: r.status, contentType: 'application/json', headers: HD, body: await r.text() }; }
      if (/functions\/v1\/submit-run/.test(u)) { const r = await drift(rq('/submit-run')); return { status: r.status, contentType: 'application/json', headers: HD, body: await r.text() }; }
      if (/functions\/v1\/preview-core/.test(u) && FILES[b.file]) return J(200, { file: b.file, id: FILES[b.file].id, code: FILES[b.file].code });
      if (/rpc\/rally_state/.test(u)) return J(200, { open: true, stage: o.stage, sky: 'auto', date: TODAY() });
      if (/rpc\/drift_course/.test(u)) return J(200, null); if (/functions\/v1\/presence/.test(u)) return J(200, { online: 0 });
      return null; } };
}
