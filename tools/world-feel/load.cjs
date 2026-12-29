/* loads a page's simulation (and nothing else) in node: load(path) -> { C: TGKCore, M: TGKModes } */
const fs = require('fs'), vm = require('vm');
module.exports = function (path) {
  const h = fs.readFileSync(path, 'utf8'), S = [...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]), g = { console, Math, Date, JSON, location: { search: '' }, setTimeout, performance: { now: () => 0 } }; g.window = g; g.globalThis = g; g.self = g; vm.createContext(g);
  const a = S.find(s => s.includes('TGK DAILY RACE - simulation core')); vm.runInContext(a, g); const m = h.slice(h.indexOf('/*TGKMODES-BEGIN*/'), h.indexOf('/*TGKMODES-END*/')); try { if (!vm.runInContext('typeof TGKModes!=="undefined"', g)) vm.runInContext(m, g); } catch (e) { console.log('modes', e.message); }
  return { C: vm.runInContext('TGKCore', g), M: vm.runInContext('typeof TGKModes!=="undefined"?TGKModes:null', g) }; };
