
n(){ echo "::notice title=$1::$(echo "$2" | tr '\n' ' ' | cut -c1-900)"; }
ui(){ for i in 1 2 3; do adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1 && break; sleep 3; done; adb shell cat /sdcard/u.xml | python3 -c "
import sys,re
s=sys.stdin.read()
print(' ~ '.join(x for m in re.findall(r'text=\"([^\"]*)\"|content-desc=\"([^\"]*)\"',s) for x in m if x))"; }
tapt(){ adb shell cat /sdcard/u.xml | python3 -c "
import sys,re
s=sys.stdin.read()
for m in re.finditer(r'<node [^>]*>',s):
  t=m[0]
  if 'text=\"$1\"' in t:
    a=list(map(int,re.findall(r'\d+',re.search(r'bounds=\"([^\"]*)\"',t)[1])));print((a[0]+a[2])//2,(a[1]+a[3])//2);break" | xargs -r adb shell input tap; sleep 2; }
cab(){ ui | tr '~' '\n' | grep -iE 'vers|atualiz|rodada|APK' | tr '\n' '~'; }

D=/data/data/pt.roleta120.app/files
adb root; sleep 4; adb wait-for-device
abre(){ adb shell am start -W -n pt.roleta120.app/.MainActivity >/dev/null; sleep ${1:-20}; }
fecha(){ adb shell am force-stop pt.roleta120.app; sleep 2; }
poe(){ adb shell rm -rf $D/pagina; adb push $1 $D/pagina >/dev/null; adb shell "U=\$(stat -c %u $D); chown -R \$U:\$U $D/pagina; chmod 700 $D/pagina; restorecon -R $D/pagina"; }
conta(){ tapt Conta; sleep 2; adb shell input swipe 500 1800 500 300; adb shell input swipe 500 1800 500 300; sleep 2; }
cab(){ ui | tr '~' '\n' | grep -iE 'vers|atualiz|rodada|APK' | tr '\n' '~'; }

n(){ echo "$1 | $(echo "$2" | tr '\n' ' ' | cut -c1-250)" >> res.txt; }
# espera que o teclado da app apareça
abre(){ adb shell am start -W -n pt.roleta120.app/.MainActivity >/dev/null; for i in $(seq 1 12); do sleep 4; ui | grep -q 'Que número saiu' && break; done; sleep 2; ui >/dev/null; }
conta(){ ui >/dev/null; tapt Conta; sleep 3; adb shell input swipe 500 1800 500 300; adb shell input swipe 500 1800 500 300; sleep 2; }
net(){ adb shell svc wifi $1; adb shell svc data $1; sleep ${2:-4}; }
net disable
n inst12 "$(adb install teste.apk 2>&1)"
abre; tapt 17; sleep 3; n 1_registado "$(cab)"; fecha
n inst13p5 "$(adb install -r t13p5.apk 2>&1)"
poe p6; abre; n 2_jogar "$(cab)"; conta; n 3_apk13_v6 "$(cab)"
net enable 20; ui >/dev/null
tapt "Procurar atualização"; sleep 14; n 4_procurar "$(cab)"; conta; n 5_conta "$(cab)"; tapt Jogar; n 6_jogar "$(cab)"; fecha
n inst13 "$(adb install -r t13.apk 2>&1)"
abre; n 7_final_jogar "$(cab)"; conta; n 8_final_conta "$(cab)"
n ficheiros "$(adb shell "ls $D/pagina; cut -c1-20 $D/pagina/versao.json")"
n erros "$(adb logcat -d | grep -E 'FATAL|chromium.*CONSOLE' | tail -5)"
echo "::notice title=resultado::$(sed 's/$/%0A/' res.txt | tr -d '\n')"
exit 0
