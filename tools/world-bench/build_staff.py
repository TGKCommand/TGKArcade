#!/usr/bin/env python3
"""Builds staff-world3.html (staff review of the world rebuild) from index.html. Run from the repo root.
The page is the game with (1) a content policy that lets it talk to no server but its own files, so nothing can be submitted, bought or posted, (2) a private copy of the saved settings
and garage: it reads yours once, never writes back, and never carries the login, (3) the day pinned to pick a biome, and (4) a small panel."""
import pathlib, subprocess, datetime
root = pathlib.Path(__file__).resolve().parents[2]
DAYS = [('Forest','2026-12-28'),('Countryside','2026-12-27'),('Circuit','2026-12-31'),('Mountain','2026-12-25'),('Touge','2027-01-06'),('Alps','2026-12-23'),('Gorge','2026-12-26'),('Desert','2026-12-24'),('Canyon','2026-12-29'),('Beach','2026-12-30'),('Industrial','2027-01-05')]
src = (root / 'index.html').read_text(encoding='utf-8')
rev = subprocess.run(['git','-C',str(root),'rev-parse','--short','HEAD'],capture_output=True,text=True).stdout.strip()
stamp = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=-6))).strftime('%b %d %H:%M CT')
head = r'''<head><meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="connect-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob: https://cdnjs.cloudflare.com; form-action 'none'; frame-src 'none'"><script>(function(){
var q=new URLSearchParams(location.search),PIN=/^\d{4}-\d{2}-\d{2}$/.test(q.get('day')||'')?q.get('day'):'2026-12-28';
var m={},real=null;try{real=window.localStorage;for(var i=0;i<real.length;i++){var k=real.key(i);if(/^tgk\./.test(k)&&!/session|auth|token|pend|queue|resume|attempt|best|ghost\./i.test(k))m[k]=real.getItem(k);}}catch(e){}
m['tgk.quality']=/^(low|medium|high)$/.test(q.get('q')||'')?q.get('q'):(m['tgk.quality']||'high');m['tgk.starterAck']='1';m['tgk.starter.ack']='1';
var has=function(k){return Object.prototype.hasOwnProperty.call(m,k);},S={getItem:function(k){return has(k)?m[k]:null;},setItem:function(k,v){m[k]=String(v);},removeItem:function(k){delete m[k];},clear:function(){m={};},key:function(i){var a=Object.keys(m);return i<a.length?a[i]:null;}};Object.defineProperty(S,'length',{get:function(){return Object.keys(m).length;}});
try{Object.defineProperty(window,'localStorage',{configurable:true,get:function(){return S;}});}catch(e){}window.__staffIso=window.localStorage===S;
if(!window.__staffIso){document.documentElement.innerHTML='<body>This browser cannot open the staff page safely.</body>';throw new Error('no isolation');}
try{if(navigator.serviceWorker)navigator.serviceWorker.register=function(){return Promise.reject(new Error('staff page'));};navigator.sendBeacon=function(){return false;};}catch(e){}
var D=Date,n=D.now.bind(D),f=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}),today=f.format(new D(n())),off=Math.round((D.parse(today+'T12:00:00Z')-D.parse(PIN+'T12:00:00Z'))/86400000)*86400000;window.__reviewDay=PIN;if(/^(day|dusk|night)$/.test(q.get('mood')||'day'))window.__mood=q.get('mood')||'day';
if(off){class F extends D{constructor(...a){if(a.length)super(...a);else super(n()-off);}static now(){return n()-off;}}window.Date=F;}})();</script>'''
panel = r'''<style>#w3B{position:fixed;left:50%;transform:translateX(-50%);top:calc(4px + env(safe-area-inset-top,0px));z-index:2147483000;background:#1fbfb0;color:#08110f;font:700 11px/1 system-ui,sans-serif;padding:8px 11px;border:0;border-radius:6px;cursor:pointer}
#w3P{position:fixed;left:50%;transform:translateX(-50%);top:calc(38px + env(safe-area-inset-top,0px));z-index:2147483000;width:min(340px,94vw);max-height:78vh;overflow:auto;background:rgba(10,12,14,.96);color:#fff;font:13px/1.45 system-ui,sans-serif;padding:12px;border-radius:8px;box-sizing:border-box}
#w3P button{background:#2a2f35;color:#fff;border:1px solid #4a525a;border-radius:6px;padding:9px 10px;margin:2px;font:600 12px system-ui,sans-serif}#w3P button.on{background:#1fbfb0;color:#08110f;border-color:#1fbfb0}#w3P p{margin:8px 0 2px;font-weight:700}#w3Go{width:100%;font-size:15px!important;padding:13px!important;margin:10px 0 0!important;background:#e8731c!important;border-color:#e8731c!important;color:#111!important}</style>
<button id="w3B" type="button">WORLD REVIEW</button><div id="w3P"><b>World rebuild, staff only</b><div style="opacity:.75;font-size:11px">Build {{REV}}, {{STAMP}}. Practice only: no login, nothing is sent or saved.</div>
<p>Biome</p>{{DAYS}}<p>Time of day</p><button data-k="mood" data-v="">Day</button><button data-k="mood" data-v="dusk">Dusk</button><button data-k="mood" data-v="night">Night</button><p>Look</p><button data-k="surf3" data-v="">New</button><button data-k="surf3" data-v="0">Live today</button><p>Quality</p><button data-k="q" data-v="low">Low</button><button data-k="q" data-v="medium">Medium</button><button data-k="q" data-v="high">High</button><p>Frame rate report at the finish</p><button data-k="perf" data-v="1">On</button><button data-k="perf" data-v="">Off</button><button id="w3Go" type="button">DRIVE</button></div>
<script>(function(){var $=function(i){return document.getElementById(i);},q=new URLSearchParams(location.search),P=$('w3P'),cur={day:window.__reviewDay,surf3:q.get('surf3')||'',q:localStorage.getItem('tgk.quality'),perf:q.get('perf')||'',mood:q.get('mood')||''};
$('w3B').onclick=function(){P.hidden=!P.hidden;};P.querySelectorAll('[data-k]').forEach(function(b){var k=b.getAttribute('data-k'),v=b.getAttribute('data-v');if(cur[k]===v)b.className='on';b.onclick=function(){if(v)q.set(k,v);else q.delete(k);location.search=q.toString();};});
['keydown','pointerdown','touchstart'].forEach(function(e){P.addEventListener(e,function(x){x.stopPropagation();});});
$('w3Go').onclick=function(){var b=$('demoGo')||$('startBtn');if(!b){this.textContent='STILL LOADING, TAP AGAIN';return;}P.hidden=true;$('w3B').textContent='REVIEW';b.click();};})();</script>'''
panel = panel.replace('{{REV}}', rev).replace('{{STAMP}}', stamp).replace('{{DAYS}}', ''.join('<button data-k="day" data-v="%s">%s</button>' % (d, n) for n, d in DAYS))
assert src.startswith('<!') and src.count('<head>') >= 1
out = src.replace('<head>', head, 1); i = out.rfind('</body>'); assert i > 0
out = out[:i] + panel + out[i:]
(root / 'staff-world3.html').write_text(out, encoding='utf-8'); print('staff-world3.html', len(out), rev)
