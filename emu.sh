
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
for i in $(seq 1 40); do curl -s https://raw.githubusercontent.com/pnarc/roleta-120/main/versao.json | grep -q '"versao":3' && break; sleep 10; done
n instalar "$(adb install teste.apk 2>&1)"
adb shell am start -W -n pt.roleta120.app/.MainActivity >/dev/null; sleep 20
n a_abrir "$(cab)"
tapt 17; ui >/dev/null; tapt 5; n apos_dois_numeros "$(cab)"
tapt Atualizar; sleep 6; n apos_atualizar "$(cab)"
tapt Conta; sleep 2; adb shell input swipe 500 1800 500 300; adb shell input swipe 500 1800 500 300; sleep 2; n conta "$(cab)"
tapt "Procurar atualização"; sleep 6; n apos_procurar "$(cab)"
adb shell svc wifi disable; adb shell svc data disable; sleep 4; ui >/dev/null; tapt "Procurar atualização"; sleep 12; n sem_rede "$(cab)"
adb shell am force-stop pt.roleta120.app; adb shell am start -W -n pt.roleta120.app/.MainActivity >/dev/null; sleep 10; n reaberta_sem_rede "$(cab)"
n erros "$(adb logcat -d | grep -E 'FATAL|chromium.*CONSOLE' | tail -5)"
exit 0
