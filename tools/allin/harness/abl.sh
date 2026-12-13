cd /tmp/work/t2
run(){ # name, json
  CORE=./core_p3.js DATES=2026-12-15 PROF_OVR="$2" OUT=abl_$1.json node drive3.cjs >/dev/null 2>&1
  python3 - "$1" <<'PY'
import json,sys
R=json.load(open('abl_%s.json'%sys.argv[1]))
ok=[r for r in R if 'err' not in r['t2']]
print('%-10s rolled %2d stuck %2d resets %2d maxAir %.2f maxRoll %d'%(sys.argv[1],sum(1 for r in ok if r['t2']['rolled']),sum(1 for r in ok if r['t2']['stuck']),sum(r['t2']['resets'] for r in ok),max(r['t2']['airMax'] for r in ok),max(r['t2']['rollDeg'] for r in ok)))
PY
}
run cur '{}'
for f in S UE D0 hbK WI Df bmax; do
  v=$(python3 -c "print({'S':.62,'UE':26,'D0':.45,'hbK':.72,'WI':2.1,'Df':.32,'bmax':.08}['$f'])")
  run rev_$f "{\"forest\":{\"$f\":$v}}"
done
