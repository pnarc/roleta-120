package pt.roleta120.play;

import android.webkit.JavascriptInterface;
import androidx.lifecycle.Lifecycle;

/** Usado pela página como window.Loja. As respostas chegam a window.aoMudarLoja(estado, aviso). */
public class Ponte {
    private final MainActivity app;

    Ponte(MainActivity a) { app = a; }

    @JavascriptInterface
    public String versao() { return BuildConfig.VERSION_NAME; }

    @JavascriptInterface
    public void pedirEstado() { app.runOnUiThread(() -> app.avisarPagina("")); }

    @JavascriptInterface
    public void comprar(String id) { aVista(() -> app.loja.comprar(id)); }

    @JavascriptInterface
    public void restaurar() { aVista(() -> app.loja.restaurar()); }

    @JavascriptInterface
    public void privacidade() { aVista(() -> app.anuncios.mudarPrivacidade()); }

    @JavascriptInterface
    public void politica(String idioma) { aVista(() -> app.abrirPolitica("pt".equals(idioma))); }
    /** Só abre janelas com a app à frente. */
    private void aVista(Runnable r) {
        app.runOnUiThread(() -> { if (app.getLifecycle().getCurrentState().isAtLeast(Lifecycle.State.RESUMED)) r.run(); });
    }
}
