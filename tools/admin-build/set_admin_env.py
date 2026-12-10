#!/usr/bin/env python3
"""Set the build environment of admin.html (the only place it is set). Usage:
  set_admin_env.py FILE --env review                      (sample data, no network)
  set_admin_env.py FILE --env staging --service https://<staging-ref>.supabase.co/functions/v1/admin
  set_admin_env.py FILE --env production --service https://keltorhzisxuzbzdamfw.supabase.co/functions/v1/admin
The page re-checks these rules when it loads and refuses to start (and makes no request) if they are broken."""
import argparse, re, sys, json
PROD = 'https://keltorhzisxuzbzdamfw.supabase.co/functions/v1/admin'
a = argparse.ArgumentParser(); a.add_argument('file'); a.add_argument('--env', required=True, choices=['production', 'staging', 'review']); a.add_argument('--service', default='')
o = a.parse_args()
if o.env == 'production' and o.service != PROD: sys.exit('production needs exactly --service ' + PROD)
if o.env != 'production' and o.service and ('keltorhzisxuzbzdamfw' in o.service or not o.service.startswith('https://') or not o.service.endswith('/functions/v1/admin')): sys.exit(o.env + ' needs a non-production https .../functions/v1/admin service')
if o.env == 'staging' and not o.service: sys.exit('staging needs --service')
s = open(o.file, encoding='utf8').read(); pat = re.compile(r'/\*TGK-ADMIN-BUILD-BEGIN\*/.*?/\*TGK-ADMIN-BUILD-END\*/', re.S)
if len(pat.findall(s)) != 1: sys.exit('build marker not found exactly once')
s = pat.sub('/*TGK-ADMIN-BUILD-BEGIN*/var TGK_BUILD = ' + json.dumps({'env': o.env, 'service': o.service}).replace('"env"', 'env').replace('"service"', 'service').replace('"', "'") + ';/*TGK-ADMIN-BUILD-END*/', s)
open(o.file, 'w', encoding='utf8').write(s); print('admin build set to', o.env, o.service or '(sample data)')
