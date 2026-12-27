// Proof for the rule "one engine, one set of equations": usage: node one_engine.cjs staff-rally-v1.html
const { suite } = require('./reference.cjs'), F = process.argv[2], A = suite(F), txt = o => Object.entries(o).map(([k, v]) => k + ' ' + v).join(', ');
// 1. the same numbers under another name, in another order: must be the same car, bit for bit
const B = suite(F, { spec: I => Object.assign({ name: 'another car' }, Object.fromEntries(Object.entries(I.SPEC_RALLY).reverse())) }); console.log('same specification, other name:   ' + (A.hash === B.hash ? 'identical, bit for bit' : 'DIFFERENT'));
// 2. one number changed: must be a different car
const C = suite(F, { spec: I => Object.assign({}, I.SPEC_RALLY, { mass: 1301 }) }); console.log('one kilogram heavier:             ' + (A.hash !== C.hash ? 'different, as it should be' : 'SAME (wrong)'));
// 3. the Realistic GT3 specification through the same engine, on dry asphalt numbers
const asphalt = { packed: { mu: 1, loose: 0, drag: 0 }, normal: { mu: 1, loose: 0, drag: 0 }, deep: { mu: 1, loose: 0, drag: 0 } }, G = suite(F, { spec: I => I.SPEC_GT3, surf: asphalt }), L = suite(F, { spec: I => I.SPEC_GT3, surf: asphalt, live: true });
console.log('\nRealistic GT3 car on asphalt      shared engine | live Realistic model'); for (const k of Object.keys(G.R)) if (/^[1-7] /.test(k) && !/packed|deep/.test(k)) console.log(k.padEnd(34) + txt(G.R[k]) + '\n' + ''.padEnd(28) + 'live  ' + txt(L.R[k]));
// 4. assists: on and off, same car
const O = suite(F, { assist: 'off' }); console.log('\nRally car, assists off (on)'); for (const k of Object.keys(O.R)) if (/^(1|2|4|6|7|8|11)/.test(k)) console.log(k.padEnd(38) + txt(O.R[k]) + '\n' + ''.padEnd(34) + 'on  ' + txt(A.R[k]));
