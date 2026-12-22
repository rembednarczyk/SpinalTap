for x in "$@"; do set -- ${x/:/ }; bash py.sh obieg.py $1 $2 2>&1 | tail -4; python3 skleic.py _t/s_$1.png obiegi/$1_$2_cala.png obiegi/$1_$2_pas.png; done
