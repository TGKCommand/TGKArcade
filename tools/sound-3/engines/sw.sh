cd /tmp/work/esim/engine-sim/assets
r(){ ../hb/b/hb a_$1.mr /tmp/work/s3/sw/$1_$2.f32 44100 $3 $4 $5 $6 > /tmp/work/s3/sw/$1_$2.log 2>&1; }
(r v10 on 1 750 9000 15; r v10 off 0.0 9000 750 10; r i5 on 1 720 7250 14; r i5 off 0.0 7250 720 9; r v6t off 0.0 7050 650 9) &
(r v8t on 1 620 7050 14; r v8t off 0.0 7050 620 9; r na8 on 1 700 8550 15; r na8 off 0.0 8550 700 10; r v6t on 1 650 7050 14) &
wait; echo ok > /tmp/work/s3/sw/done
