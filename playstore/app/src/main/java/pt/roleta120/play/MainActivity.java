package pt.roleta120.play;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import androidx.activity.ComponentActivity;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.SystemBarStyle;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;
import org.json.JSONException;
import org.json.JSONObject;

public class MainActivity extends ComponentActivity {
    // Endereço interno: ".invalid" nunca existe na internet, a página vem sempre de dentro da app.
    static final String SITIO = "roleta120.invalid";
    static final String POLITICA = "https://github.com/pnarc/roleta-120/blob/main/playstore/";
    static final int PANO = 0xff0c5a3c;

    WebView web;
    Loja loja;
    Anuncios anuncios;

    @Override
    protected void onCreate(Bundle estado) {
        EdgeToEdge.enable(this, SystemBarStyle.dark(Color.TRANSPARENT), SystemBarStyle.dark(Color.TRANSPARENT));
        super.onCreate(estado);

        LinearLayout ecra = new LinearLayout(this);
        ecra.setOrientation(LinearLayout.VERTICAL);
        ecra.setBackgroundColor(PANO);
        // O banner fica em cima: em baixo estaria colado ao menu e levava a toques sem querer.
        FrameLayout espaco = new FrameLayout(this);
        espaco.setBackgroundColor(0xff083f2a);
        ecra.addView(espaco, new LinearLayout.LayoutParams(-1, -2));

        web = new WebView(this);
        web.setBackgroundColor(PANO);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.addJavascriptInterface(new Cofre(this), "Cofre");
        web.addJavascriptInterface(new Ponte(this), "Loja");
        web.setWebViewClient(new Cliente());
        ecra.addView(web, new LinearLayout.LayoutParams(-1, 0, 1));
        setContentView(ecra);

        // Desde o Android 15 a app ocupa o ecrã todo: afastar das barras do sistema e do teclado.
        ViewCompat.setOnApplyWindowInsetsListener(ecra, (v, w) -> {
            Insets i = w.getInsets(WindowInsetsCompat.Type.systemBars()
                    | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
            v.setPadding(i.left, i.top, i.right, i.bottom);
            return WindowInsetsCompat.CONSUMED;
        });
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() {
                if (web.canGoBack()) web.goBack(); else finish();
            }
        });

        loja = new Loja(this);
        anuncios = new Anuncios(this, espaco, !loja.semPub());
        web.loadUrl("https://" + SITIO + "/");
        aoMudarSemPub();
    }

    @Override protected void onResume() { super.onResume(); anuncios.continuar(); loja.atualizar(); }
    @Override protected void onPause() { anuncios.pausar(); super.onPause(); }

    @Override
    protected void onDestroy() {
        anuncios.desligar();
        loja.fechar();
        ((android.view.ViewGroup) web.getParent()).removeView(web);
        web.destroy();
        super.onDestroy();
    }

    /** Chamado quando se sabe, ou muda, se a pessoa comprou. Só então começam os anúncios. */
    void aoMudarSemPub() {
        if (isDestroyed()) return;
        if (loja.semPub()) anuncios.desligar(); else if (loja.sabida()) anuncios.ligar();
    }

    /** Aviso vazio: a página atualiza-se e mantém a mensagem que já tinha. */
    void avisarPagina(String aviso) {
        if (isDestroyed()) return;
        try {
            JSONObject o = loja.estado().put("mudarPrivacidade", anuncios.podeMudarPrivacidade());
            web.evaluateJavascript("window.aoMudarLoja&&aoMudarLoja(" + o + "," + JSONObject.quote(aviso) + ")", null);
        } catch (JSONException e) { throw new IllegalStateException(e); }
    }

    void abrirPolitica(boolean portugues) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(POLITICA + (portugues ? "PRIVACIDADE.md" : "PRIVACY.md")))); }
        catch (ActivityNotFoundException e) { /* sem navegador */ }
    }

    /** Serve só os ficheiros da app. Não abre nem carrega mais nada. */
    class Cliente extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest pedido) {
            Uri u = pedido.getUrl();
            String nome = u.getPath() == null || u.getPath().length() < 2 ? "index.html" : u.getPath().substring(1);
            InputStream in = SITIO.equals(u.getHost()) ? abrir(nome) : null;
            if (in == null) return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                    Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
            return new WebResourceResponse(tipo(nome), nome.endsWith(".woff2") ? null : "utf-8", 200, "OK",
                    Collections.singletonMap("Cache-Control", "no-store"), in);
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest pedido) {
            return !SITIO.equals(pedido.getUrl().getHost());
        }
    }

    private InputStream abrir(String nome) {
        if (nome.contains("..")) return null;
        try { return getAssets().open("www/" + nome); } catch (IOException e) { return null; }
    }

    static String tipo(String nome) {
        if (nome.endsWith(".html")) return "text/html";
        if (nome.endsWith(".js")) return "text/javascript";
        if (nome.endsWith(".css")) return "text/css";
        if (nome.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }
}
