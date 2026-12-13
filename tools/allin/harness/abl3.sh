cd /tmp/work/t2; source <(sed -n '/^run()/,/^}/p' abl.sh)
run propose '{"forest":{"UE":26,"bmax":0.08}}'
run prop_S50 '{"forest":{"UE":26,"bmax":0.08,"S":0.50,"hbK":0.62}}'
