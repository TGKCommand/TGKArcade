# offline test copy of an index.html (desktop review only): no network, no service worker. Usage: build_road.py <src> <out>
import sys
s=open(sys.argv[1]).read()
def rep(a,b):
    global s
    assert s.count(a)==1,(a[:60],s.count(a)); s=s.replace(a,b)
rep('https://keltorhzisxuzbzdamfw.supabase.co','https://staff-preview-offline.invalid')
rep("navigator.serviceWorker.register('sw.js')","Promise.reject()")
open(sys.argv[2],'w').write(s); print('ok',len(s))
