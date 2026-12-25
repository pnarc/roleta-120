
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
adb install teste.apk
adb shell am start -W -n pt.roleta120.app/.MainActivity >/dev/null; sleep 45
n a_abrir "$(cab)"; tapt 17; sleep 3; n apos_17 "$(cab)"
tapt Atualizar; sleep 12; n apos_atualizar "$(cab)"
tapt Conta; sleep 3; adb shell input swipe 500 1800 500 300; adb shell input swipe 500 1800 500 300; sleep 3; n conta "$(cab)"
tapt "Procurar atualização"; sleep 10; n procurar_de_novo "$(cab)"
n erros "$(adb logcat -d | grep -E 'FATAL|chromium.*CONSOLE' | tail -5)"
exit 0
