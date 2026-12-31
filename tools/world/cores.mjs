// The four driving cores, loaded from where the game and the server keep them. Nothing is changed in them.
import fs from 'fs'; import crypto from 'crypto'; import { createRequire } from 'module';
export const GAME = process.env.GAME_DIR || new URL('../..', import.meta.url).pathname, BE = process.env.BE || '/home/claude/tgkarcade-backend', FN = BE + '/supabase/functions/submit-mode/';
const text = (f) => fs.readFileSync(f, 'utf8'), sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
export const TGKGround = createRequire(import.meta.url)(GAME + '/assets/world-shared/ground.js');
// patch: a change made to the text in memory only, for a test that has to look inside a core
export function core(which, patch = (s) => s) {
  if (which === 'drift') { const s = text(GAME + '/index.html'), g = s.indexOf('var GRAIL2 ='), a = s.lastIndexOf('var TGKCore = (function', g), b = patch(s.slice(a, s.indexOf('\n})();', g) + 6)); return { C: new Function(b + ';return TGKCore')(), sha: sha(b) }; }
  if (which === 'rally') { const e = text(GAME + '/assets/rally/engine.js'), st = text(GAME + '/assets/rally/stages.js'), b = patch(e); const r = new Function('window', 'globalThis', b + '\n' + st.replace(/^window\.TGKRallyStages/m, 'var TGKRallyStages = window.TGKRallyStages') + ';return {C:TGKCore,R:TGKRally,G:TGKRallyStages}')({}, {}); return { ...r, sha: sha(e) }; }
  const b = patch(text(FN + (which === 'real' ? 'core_real.js' : 'core_arcade.js'))), s = b.replace(/export default (\w+);[^]*$/, 'return $1;'); return { C: new Function(s)(), sha: sha(b) }; }
let M = null; export async function modes() { return M || (M = (await import(FN + 'modes.js')).default || (await import(FN + 'modes.js'))); }
/** a course of each game, as the game itself makes it */
export async function course(E, game, c) { if (game === 'drift') return E.C.generateTrack(c.date, c.salt ? { drift: 1, dsalt: c.salt } : { drift: 1 }); if (game === 'rally') return E.R.course(E.C, c.key, c.date, c.salt, c.at || 1); return (await modes()).course(E.C, game, c.date, c.salt, c.at || 0); }
/** one fingerprint of everything in a course or a car, to prove that nothing was written to it */
export function print(o) { const seen = new Map(), h = crypto.createHash('sha256'); let n = 0; (function w(v, k) { h.update(k + ':'); if (v === null || v === undefined || typeof v === 'boolean') h.update(String(v)); else if (typeof v === 'number') h.update(Number.isNaN(v) ? 'NaN' : Object.is(v, -0) ? '-0' : String(v)); else if (typeof v === 'string') h.update(v); else if (typeof v === 'function') h.update('f'); else { if (seen.has(v)) { h.update('#' + seen.get(v)); return; } seen.set(v, n++); if (ArrayBuffer.isView(v)) { h.update(Buffer.from(v.buffer, v.byteOffset, v.byteLength)); return; } for (const q of Object.keys(v).sort()) w(v[q], q); } })(o, ''); return h.digest('hex'); }
