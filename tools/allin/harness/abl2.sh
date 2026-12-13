cd /tmp/work/t2; source <(sed -n '/^run()/,/^}/p' abl.sh)
run allrev '{"forest":{"S":0.62,"UE":26,"D0":0.45,"hbK":0.72,"WI":2.1,"Df":0.32,"bmax":0.08}}'
run bmax_UE '{"forest":{"bmax":0.08,"UE":26}}'
run bmax_bmin '{"forest":{"bmax":0.04,"bmin":0.02}}'
run bmax_WIfix '{"forest":{"bmax":0.08,"WI":2.1,"D0":0.5}}'
