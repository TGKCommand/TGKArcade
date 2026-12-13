A=/tmp/work/road/staff-allin.html
FILES="{\"rc\":\"$A\",\"live\":\"/tmp/work/road/main_par.html\"}" QSF='{"rc":"?unlockall&t2off","live":"?unlockall"}' TICKS=600 CASES='[["real","2026-12-12","sentinel"],["real","2026-12-12","bastion"],["arcade","2026-12-12","phantom"],["drift","2026-12-12","kestrel"]]' node par.cjs > parA_off_vs_prod.log 2>&1
FILES="{\"rc\":\"$A\",\"live\":\"/tmp/work/road/main_par.html\"}" QSF='{"rc":"?unlockall","live":"?unlockall"}' TICKS=600 CASES='[["arcade","2026-12-12","phantom"],["drift","2026-12-12","kestrel"]]' node par.cjs > parB_on_nonreal_vs_prod.log 2>&1
FILES="{\"rc\":\"$A\",\"live\":\"/tmp/work/t2/staff-terrain2.html\"}" QSF='{"rc":"?unlockall","live":"?unlockall"}' TICKS=600 CASES='[["real","2026-12-12","sentinel"],["real","2026-12-12","bastion"],["real","2026-12-12","corvid"]]' node par.cjs > parC_on_vs_t2build.log 2>&1
echo PARDONE > parall.done
