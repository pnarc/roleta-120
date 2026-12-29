package pt.roleta120.play;

import android.webkit.JavascriptInterface;
import androidx.lifecycle.Lifecycle;

/** Usado pela página como window.App. */
public class Ponte {
    private final MainActivity app;

    Ponte(MainActivity a) { app = a; }

    @JavascriptInterface
    public String versao() { return BuildConfig.VERSION_NAME; }

    /** Só abre a política com a app à frente. */
    @JavascriptInterface
    public void politica(String idioma) {
        app.runOnUiThread(() -> {
            if (app.getLifecycle().getCurrentState().isAtLeast(Lifecycle.State.RESUMED)) app.abrirPolitica("pt".equals(idioma));
        });
    }
}
