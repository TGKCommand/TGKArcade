import {open} from './t.mjs';
const {pg}=await open('',{vp:{width:412,height:860}});const W=()=>pg.evaluate(()=>{const w=__R().world;let n=0;w.root.traverse(o=>{if(o.isMesh)n++});return [w.homeOnly||false,n,document.body.className.slice(40,110),(document.getElementById('dpTitle')||{}).textContent,document.getElementById('menuGhost').textContent.slice(0,60)].join()});
const ck=s=>pg.evaluate(s=>{const e=document.querySelector(s);if(e)e.click();return !!e},s);
await pg.waitForTimeout(8000);await ck('#starterGiftOk');console.log('A home',await W());
await ck('#demoPick .arcade');await pg.waitForTimeout(13000);console.log('B arcade',await W());
await ck('.dpnav [data-a="home"]');await pg.waitForTimeout(7000);console.log('C home again',await W());
await ck('#demoPick .real');await pg.waitForTimeout(12000);console.log('D real',await W());
console.log('E go',await ck('#demoGo'));await pg.waitForTimeout(18000);console.log('F race',await W());await pg.screenshot({path:'fl2.png',timeout:60000});
console.log('G',JSON.stringify(pg.errs));process.exit(0)
