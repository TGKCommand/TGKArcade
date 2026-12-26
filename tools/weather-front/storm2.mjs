import {open} from './t.mjs';const T=process.argv[2];
const {pg}=await open('',{vp:{width:412,height:860}});await pg.waitForTimeout(8000);
await pg.evaluate(()=>{const e=document.querySelector('#starterGiftOk');e&&e.click();document.querySelector('#demoPick .arcade').click()});await pg.waitForTimeout(11000);
await pg.evaluate(()=>document.querySelector('#demoGo').click());
const q=()=>pg.evaluate(()=>{const o=__R().world.wx;return o?{tick:(window.__wxNow||{}).tick,wr:o.wr===undefined?null:+o.wr.toFixed(0),wd:o.wd,dust:+(window.__wxNow.air.dust||0).toFixed(2),err:window.__wxErr}:null});
for(let i=0;i<60;i++){await pg.waitForTimeout(700);const a=await q();if(a&&a.tick>60)break}
console.log(T,'first run',JSON.stringify(await q()));
await pg.evaluate(()=>{const o=__R().world.wx;o.wr=170;o.wt=99;o.wd=170});await pg.waitForTimeout(900);await pg.screenshot({path:`st_${T}_wall.png`,timeout:60000});console.log(T,'wall near',JSON.stringify(await q()));
await pg.evaluate(()=>{const o=__R().world.wx;o.wr=170;o.wt=99;o.wd=170;document.getElementById('pRestart').click()});
for(let i=0;i<7;i++){await pg.waitForTimeout(500);console.log(T,'after restart',JSON.stringify(await q()));if(i===6)await pg.screenshot({path:`st_${T}_re.png`,timeout:60000})}
console.log(T,JSON.stringify(pg.errs));process.exit(0)
