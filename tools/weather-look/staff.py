#!/usr/bin/env python3
"""staff-weather-look.html: the live page behind the staff header (own storage, no server calls). ?wx=rain|fog|snow|dust picks the weather and a day that suits it; ?day= as on the other staff pages."""
import pathlib, sys
r = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(r / 'tools/weather-look')); from build import patch
live = patch((r / 'staff-biomes.html').read_text(encoding='utf-8'))       # the staff copy of the live game, with its panel
def one(a, b):
    global live
    assert live.count(a) == 1, (live.count(a), a); live = live.replace(a, b)
one("||'2027-01-09';", "||({rain:'2027-01-07',fog:'2027-01-09',snow:'2027-01-01',dust:'2027-01-04'})[q.get('wx')]||'2027-01-07';")
one("q.get('wx')==='day'?'day':'clear'", "q.get('wx')==='clear'?'clear':'day'")
force = """<script>(function(){var k={rain:'heavyrain',fog:'fog',snow:'snow',dust:'duststorm'}[new URLSearchParams(location.search).get('wx')||'rain'],T;if(!k||/[?&]mode=drift/.test(location.search))return;Object.defineProperty(window,'TGKModes',{configurable:true,get:function(){return T;},set:function(v){T=v;var c=v.course;v.course=function(){var t=c.apply(this,arguments);if(t)t.wxO={plan:[{t:-120,over:1,kind:k,amt:k==='fog'?undefined:0.9}],wind:k==='fog'?6:11};return t;};}});})();</script>"""
one('</script><script>window.__TGK_DEMO=true;', '</script>' + force + '<script>window.__TGK_DEMO=true;')
(r / 'staff-weather-look.html').write_text(live, encoding='utf-8'); print('staff-weather-look.html')
