const C=require('./c2.js'); module.exports=()=>{ const t=C.generateTrack('2026-12-12',{salt:'rstfprv'}); t.cuts=[]; t.shortcutCount=0; t.real=true; t.mode='real'; return t; };
