package pt.roleta120.app;

import android.app.Activity;
import android.net.Uri;
import android.os.Bundle;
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
    Paginas paginas;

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
        web.setWebViewClient(new Cliente());
        setContentView(web);
        web.loadUrl("https://" + SITIO + "/");
        new Thread(new Runnable() {
            @Override public void run() { paginas.atualizar(); }
        }).start();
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
