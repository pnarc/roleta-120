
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
adb install teste.apk; adb shell svc wifi disable; adb shell svc data disable; sleep 3
abre; ui >/dev/null; tapt 17; sleep 3; n 1_registado "$(cab)"; fecha
poe p5; abre; ui >/dev/null; conta; n 2_v5_sem_rede "$(cab)"
adb shell svc wifi enable; adb shell svc data enable; sleep 20
tapt "Procurar atualização"; sleep 12; n 3_apk12_procurar "$(cab)"
fecha; abre; ui >/dev/null; n 4_reaberta "$(cab)"; conta; n 5_reaberta_conta "$(cab)"; fecha
adb install -r t13p5.apk; adb shell svc wifi disable; adb shell svc data disable; sleep 3
poe p6; abre; ui >/dev/null; conta; n 6_apk13_v6_sem_rede "$(cab)"
adb shell svc wifi enable; adb shell svc data enable; sleep 20
tapt "Procurar atualização"; sleep 14; ui >/dev/null; n 7_apk13_procurar "$(cab)"; conta; n 8_apk13_conta "$(cab)"; fecha
adb install -r t13.apk; abre; ui >/dev/null; n 9_final "$(ui)"; conta; n 10_final_conta "$(cab)"
n erros "$(adb logcat -d | grep -E 'FATAL|chromium.*CONSOLE' | tail -5)"
exit 0
