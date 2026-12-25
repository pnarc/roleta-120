package pt.roleta120.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.os.SystemClock;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.util.Collections;

public class MainActivity extends Activity {
    // Endereço interno: ".invalid" nunca existe na internet, a página vem sempre do telemóvel.
    static final String SITIO = "roleta120.invalid";
    WebView web;
    static final String APK = "https://github.com/pnarc/roleta-120/raw/main/apk/Roleta-120.apk";
    private static final long INTERVALO = 30 * 60 * 1000;
    volatile Paginas paginas;
    private volatile long ultimaProcura;

    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        paginas = new Paginas(this, Paginas.ORIGEM);
        web = new WebView(this);
        web.setBackgroundColor(0xff0c5a3c);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.addJavascriptInterface(new Cofre(this), "Cofre");
        web.addJavascriptInterface(new Atualizador(this), "Atualizador");
        web.setWebViewClient(new Cliente());
        setContentView(web);
        web.loadUrl("https://" + SITIO + "/");
    }

    @Override
    protected void onResume() {
        super.onResume();
        long agora = SystemClock.elapsedRealtime();
        if (ultimaProcura == 0 || agora - ultimaProcura > INTERVALO) {
            ultimaProcura = agora;
            procurar(false);
        }
    }

    /** Procura em segundo plano. Sem pedido da pessoa, só avisa a página se houver novidade. */
    void procurar(final boolean pedido) {
        new Thread(new Runnable() {
            @Override public void run() {
                boolean ligou = paginas.atualizar();
                if (!ligou) ultimaProcura = 0; // tenta de novo quando a app voltar a ser aberta
                final String r = paginas.pendente() ? "nova"
                        : paginas.apkPublicado() > versaoDoApk() ? "apk" : ligou ? "igual" : "erro";
                if (pedido || r.equals("nova") || r.equals("apk")) runOnUiThread(new Runnable() {
                    @Override public void run() {
                        if (!isDestroyed()) web.evaluateJavascript("window.aoProcurar&&aoProcurar('" + r + "'," + pedido + ")", null);
                    }
                });
            }
        }).start();
    }

    void aplicar() {
        runOnUiThread(new Runnable() {
            @Override public void run() {
                if (isDestroyed()) return;
                paginas = new Paginas(MainActivity.this, Paginas.ORIGEM);
                web.clearCache(true);
                web.reload();
            }
        });
    }

    void descarregarApk() {
        runOnUiThread(new Runnable() {
            @Override public void run() {
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(APK))); }
                catch (ActivityNotFoundException e) { /* sem navegador */ }
            }
        });
    }

    String nomeDoApk() {
        try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; }
        catch (PackageManager.NameNotFoundException e) { return "?"; }
    }

    int versaoDoApk() {
        try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionCode; }
        catch (PackageManager.NameNotFoundException e) { return 0; }
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    /** Serve só os ficheiros da app. Não abre nem carrega mais nada. */
    class Cliente extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest pedido) {
            Uri u = pedido.getUrl();
            String nome = u.getPath() == null || u.getPath().length() < 2 ? "index.html" : u.getPath().substring(1);
            InputStream in = SITIO.equals(u.getHost()) ? paginas.abrir(nome) : null;
            if (in == null) return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                    Collections.<String, String>emptyMap(), new ByteArrayInputStream(new byte[0]));
            return new WebResourceResponse(tipo(nome), nome.endsWith(".woff2") ? null : "utf-8", 200, "OK",
                    Collections.singletonMap("Cache-Control", "no-store"), in);
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, String endereco) {
            return !SITIO.equals(Uri.parse(endereco).getHost());
        }
    }

    static String tipo(String nome) {
        if (nome.endsWith(".html")) return "text/html";
        if (nome.endsWith(".js")) return "text/javascript";
        if (nome.endsWith(".css")) return "text/css";
        if (nome.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }
}
