# Métodos chamados pela página.
-keepclassmembers class * { @android.webkit.JavascriptInterface <methods>; }
# A biblioteca de anúncios usa WorkManager e Room, que cria a base de dados por reflexão.
# Sem isto a versão final fecha logo ao abrir.
-keep class * extends androidx.room.RoomDatabase { <init>(); }
