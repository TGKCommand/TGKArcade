#!/usr/bin/env python3
"""Builds staff-arcade-cave-natural.html: the SEPARATE staff review page for the natural hidden caves (phase 2).
It does not touch staff-arcade-cave.html. Same Arcade X cave physics (arcade-x-proto.2) as that page; only the cave scenery differs.
Usage: python3 tools/arcade-x/build_cave_natural_page.py /path/to/cave_core.js
URL options on the page: ?biome=forest|desert|mountain|touge|beach|canyon|alps|countryside|industrial  &conceal=0|1|2 (hidden/partial/visible, default mixed)  &cseed=N (variation)  &salt=b|d|e|m|... (other course for today's date, e.g. several caves)
The biome switch is a staff-page patch of the core only (the live game and ranked days never use it)."""
import subprocess, sys, shutil, os
core = open(sys.argv[1], encoding='utf-8').read()
a = 'if (evenLook) biome = evenLook[0];'
assert core.count(a) == 1
core = core.replace(a, "if (typeof window !== 'undefined' && window.__FORCEB) evenLook = [window.__FORCEB, '']; " + a)
tmp = '/tmp/_natural_core.js'; open(tmp, 'w', encoding='utf-8').write(core)
subprocess.check_call([sys.executable, 'tools/arcade-x/build_cave_page.py', tmp])
shutil.move('staff-arcade-cave.html', 'staff-arcade-cave-natural.html')
subprocess.check_call(['git', 'checkout', 'staff-arcade-cave.html'])
s = open('staff-arcade-cave-natural.html', encoding='utf-8').read()
s = s.replace('<title>TGK Arcade X cave shortcut (staff)</title>', '<title>TGK natural caves (staff review)</title>')
init = r"""<script>(function(){try{var q=new URLSearchParams(location.search),b=q.get('biome');if(b)window.__FORCEB=b;if(q.get('salt')&&window.TGKCoreArcadeX){var CX=window.TGKCoreArcadeX,g0=CX.generateTrack;CX.generateTrack=function(d,h){h=Object.assign({},h||{});h.salt=(h.salt||'')+q.get('salt');return g0.call(this,d,h);};}var o={};if(q.get('conceal')!==null&&q.get('conceal')!=='')o.conceal=+q.get('conceal');if(q.get('cseed'))o.seed=+q.get('cseed');window.__CAVE=o;
function strip(){var d=document.createElement('div');d.id='ncStrip';d.style.cssText='position:fixed;left:6px;bottom:6px;z-index:50;font:11px system-ui,sans-serif;background:rgba(0,0,0,.55);color:#fff;padding:3px 7px;border-radius:6px;max-width:92vw;line-height:1.6';
function L(t,p){var u=new URLSearchParams(location.search);for(var k in p){if(p[k]===null)u.delete(k);else u.set(k,p[k]);}return '<a style="color:#8cf" href="?'+u.toString()+'">'+t+'</a>';}
d.innerHTML='Biome: '+['forest','desert','mountain','touge','beach','canyon','alps','countryside','industrial'].map(function(x){return L(x,{biome:x});}).join(' · ')+'<br>Concealment: '+L('mixed',{conceal:null})+' · '+L('hidden',{conceal:0})+' · '+L('partial',{conceal:1})+' · '+L('visible',{conceal:2})+' · variation: '+L('1',{cseed:1})+' '+L('2',{cseed:2})+' '+L('3',{cseed:3})+'<br>Course (changes the track): '+L('today',{salt:null})+' · '+L('3 caves',{salt:'b'})+' · '+L('3 caves B',{salt:'d'})+' · '+L('2 shortcuts',{salt:'e'})+' · '+L('2 caves',{salt:'m'});document.body.appendChild(d);}
document.addEventListener('DOMContentLoaded',strip);}catch(e){}})();</script>"""
assert s.count('<script>window.TGK_CONFIG = {') == 1
s = s.replace('<script>window.TGK_CONFIG = {', init + '\n<script>window.TGK_CONFIG = {', 1)
open('staff-arcade-cave-natural.html', 'w', encoding='utf-8').write(s)
print('wrote staff-arcade-cave-natural.html', len(s))
