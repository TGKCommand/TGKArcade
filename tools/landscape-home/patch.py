#!/usr/bin/env python3
"""Phone on its side: home screen laid out for it, and the car stands still (worked out once from the layout, not chased frame by frame). MENU AND CAMERA ONLY. The floor reflection leaves out the halo of bull bar and roof lamps, which came out as a dark patch. python3 -B tools/landscape-home/patch.py (safe to run twice)"""
CAM0 = "      fitRegion(menuFit, reg, camDt);\n      return { ox: Math.round(menuFit.ox), oy: Math.round(menuFit.oy), r: menuFit.r || 8.4 };"
CAM1 = """      if (world && world.pit && carObj && carObj.body) {       /* (landscape-home) worked out once from the layout, like the upright phone. Measuring the car on screen in every frame and correcting in whole pixels made the picture jump to and fro by two of them */
        var lkey = ['L', w, h, Math.round(reg.x), Math.round(reg.y), Math.round(reg.w), Math.round(reg.h), carObj.bodyId].join('|');
        if (menuFit.key !== lkey || !menuFit.r) { menuFit.key = lkey; var lg = carObj.group, ly = lg.rotation.y, lb = new THREE.Box3(), ls = new THREE.Vector3(); lg.rotation.y = 0; lg.updateMatrixWorld(true); lb.setFromObject(carObj.body); carObj.wheels.forEach(function (wh) { lb.union(new THREE.Box3().setFromObject(wh)); }); lb.getSize(ls); lg.rotation.y = ly; lg.updateMatrixWorld(true);
          var lw = Math.min(ls.z, 5.4) * Math.sin(world.pit.CA) + Math.min(ls.x, 2.3) * Math.cos(world.pit.CA), lp = Math.min(reg.w * 0.92 / lw, reg.h / 3.15); menuFit.r = C.clamp((h / 2) / (Math.tan(33 * Math.PI / 360) * lp) + 1.2, 7, 40); menuFit.ox = w / 2 - (reg.x + reg.w / 2); menuFit.oy = h / 2 - (reg.y + reg.h * 0.60); }
        return { ox: menuFit.ox, oy: menuFit.oy, r: menuFit.r, fixed: true };
      }
""" + CAM0
CSS = r"""<style id="homeside">/* (tools/landscape-home) a phone on its side: title and date, four equal race tiles, the prize in one line, the tabs along the bottom. Nothing overlaps, nothing scrolls */
@media (orientation:landscape) and (max-height:560px){
html body.demoSkin.demoPick #menu:not(.gopen) .mcard.mcard{width:min(56vw,640px)!important;height:calc(100% - 12px)!important;max-height:calc(100% - 12px)!important;display:flex!important;flex-direction:column}
html body.demoSkin.demoPick #menu:not(.gopen) .mcard>.mbody{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;padding:8px 14px!important}
html body.demoSkin.demoPick #menu:not(.gopen) #mainView{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;margin:0!important}
html body.demoSkin #demoPanel.pick.pick{flex:1 1 auto;min-height:0;width:100%;display:flex!important;flex-direction:column;gap:7px;padding:0!important;position:relative}
html body.demoSkin #demoPanel.pick.pick>*{margin:0!important;flex:none}
html body.demoSkin #demoPanel.pick.pick>.top,html body.demoSkin #demoPanel.pick.pick>.dplinks{display:none!important}
html body.demoSkin #demoPanel.pick.pick>.ttl{order:0;font-size:clamp(19px,2.9vw,26px)!important;line-height:30px;height:30px;padding:0 0 0 10px!important;white-space:nowrap}
html body.demoSkin #demoPanel.pick.pick>#dpDate{top:0;right:0;height:30px;align-items:center}
html body.demoSkin #demoPanel.pick.pick>#dpDate small{font-size:8.5px;line-height:11px;letter-spacing:.1em}
html body.demoSkin #demoPanel.pick.pick>#dpDate b{font-size:14px!important;line-height:17px;display:block}
html body.demoSkin #demoPanel.pick.pick>#dpPast{order:1}
html body.demoSkin #demoPanel.pick.pick>#demoPick{order:2;flex:1 1 0!important;min-height:92px;max-height:232px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:7px!important;width:100%}
html body.demoSkin #demoPanel.pick.pick>#demoPick .enter.enter{height:auto!important;min-height:0!important;width:100%;display:flex!important;flex-direction:column;justify-content:center;align-items:flex-start;gap:3px!important;padding:2px 82px 2px 10px!important;border-left-width:7px;overflow:hidden}
html body.demoSkin #demoPanel.pick.pick>#demoPick .enter.enter[hidden]{display:none!important}
html body.demoSkin #demoPanel.pick.pick>#demoPick .enter.enter b{font-size:clamp(17px,2.5vw,23px)!important;line-height:1!important}
html body.demoSkin #demoPanel.pick.pick>#demoPick .enter.enter em{font-size:clamp(11px,1.35vw,12.5px)!important;line-height:1.15;white-space:normal!important;max-width:100%;max-height:2.3em;overflow:hidden;margin:0!important}
html body.demoSkin #demoPanel.pick.pick>#demoPick .enter.enter .q{width:78px;top:0;bottom:0;right:0;height:auto;gap:5px;padding:0 15px 0 3px;box-sizing:border-box}
html body.demoSkin #demoPanel.pick.pick>#dpShop{order:3!important;height:34px!important;width:100%;gap:8px}
html body.demoSkin #demoPanel.pick.pick>#dpShop .t{flex:1 1 auto;flex-direction:row!important;align-items:center;justify-content:flex-start!important;gap:7px;padding:0 0 0 10px!important;white-space:nowrap;overflow:hidden}
html body.demoSkin #demoPanel.pick.pick>#dpShop .t small{font-size:10.5px!important;letter-spacing:.03em}
html body.demoSkin #demoPanel.pick.pick>#dpShop .t b{font-size:15px!important;line-height:1!important}
html body.demoSkin #demoPanel.pick.pick>#dpShop .t i{display:block!important;font-size:11px;overflow:hidden;text-overflow:ellipsis}
html body.demoSkin #demoPanel.pick.pick>#dpShop .t i:empty{display:none!important}
html body.demoSkin #demoPanel.pick.pick>#dpShop .go{width:96px!important;font-size:13px}
html body.demoSkin #demoPanel.pick.pick>.grid.dpnav{order:4;width:100%;grid-template-columns:repeat(5,minmax(0,1fr))!important}
html body.demoSkin #demoPanel.pick.pick>.grid.dpnav button{min-height:46px!important;height:46px!important;padding:3px 0!important;gap:2px!important}
}
@media (orientation:landscape) and (max-height:560px) and (max-width:780px){html body.demoSkin.demoPick #menu:not(.gopen) .mcard.mcard{width:58vw!important}html body.demoSkin #demoPanel.pick.pick>#demoPick .enter.enter{padding:2px 62px 2px 8px!important}html body.demoSkin #demoPanel.pick.pick>#demoPick .enter.enter em{font-size:clamp(10px,1.5vw,11.5px)!important;letter-spacing:0!important;white-space:nowrap!important}html body.demoSkin #demoPanel.pick.pick>#demoPick .enter.enter .q{width:60px;font-size:12px;letter-spacing:.02em;gap:4px;padding-right:13px}html body.demoSkin #demoPanel.pick.pick>#demoPick .enter.enter .q svg{width:9px;height:11px}html body.demoSkin #demoPanel.pick.pick>#dpShop .t i{display:none!important}}
</style>
"""
for p in ('index.html', 'rally.html'):
    s = open(p, encoding='utf8', newline='').read()
    if 'landscape-home) worked out once' not in s: assert s.count(CAM0) == 1, p; s = s.replace(CAM0, CAM1)
    # the strip for the car ends where the icons begin (they sit further in on a phone with a camera cutout), not at a guessed 58 px
    z0 = "besideW = w - fx - 58, reg;"; z1 = "besideW = (tb && tb.width ? tb.left - 10 : w - 58) - fx, reg;"
    if z1 not in s: assert s.count(z0) == 1, p; s = s.replace(z0, z1)
    for T in ('_mT', '_wT'):
        h0 = "renderer.setClearAlpha(0); renderer.setRenderTarget(" + T + ");"; h1 = "haloOff(car, hid); " + h0
        if h1 not in s: assert s.count(h0) == 1, (p, T, s.count(h0)); s = s.replace(h0, h1)
    HF = "  /** the halos round lit lamps are added light: in the picture for a reflection they became a solid dark patch, so they are left out there */\n  function haloOff(car, hid) { car.group.traverse(function (o) { if (o.name === 'barGlow' && o.visible) { o.visible = false; hid.push(o); } }); }\n"
    k = "  function pitMirror(THREE, renderer, scene, world, car, camera) {"
    if 'function haloOff(' not in s: assert s.count(k) == 1, p; s = s.replace(k, HF + k)
    if p == 'index.html':
        a = s.find('<style id="homeside">')
        if a >= 0: s = s[:a] + s[s.index('</style>\n', a) + 9:]
        i = s.index('</head>') if s.count('</head>') == 1 else s.index('<section id="menu"'); s = s[:i] + CSS + s[i:]
    open(p, 'w', encoding='utf8', newline='').write(s); print(p, 'ok')
