cd /home/claude/obra/s; mkdir -p fim
for a in "terreo -3 23" "andar1 -1 15" "andar2 -1 14"; do set -- $a; for x in -1 15 31 47; do f=fim/$1_$x.png; [ -s $f ] || ../v/bin/python rend_est.py $1 $f $x $2 $((x+16)) $3 152 10 .8 2>&1 | grep -E "FEITO|rror"; date +%T; done; done; echo TUDO
