package pt.roleta120.app;

import android.webkit.JavascriptInterface;

/** Atualizações, usado pela página como window.Atualizador. */
public class Atualizador {
    private final MainActivity app;

    Atualizador(MainActivity a) { app = a; }

    /** Versão do APK instalado, por exemplo 1.2. */
    @JavascriptInterface
    public String apk() { return app.nomeDoApk(); }

    /** Já há uma versão descarregada, à espera de ser usada. */
    @JavascriptInterface
    public boolean pendente() { return app.paginas.pendente(); }

    /** Procura agora. A resposta chega a window.aoProcurar: "nova", "apk", "igual" ou "erro". */
    @JavascriptInterface
    public void procurar() { app.procurar(true); }

    /** Passa a mostrar a versão descarregada. */
    @JavascriptInterface
    public void aplicar() { app.aplicar(); }

    /** Abre no navegador o endereço do APK mais recente. */
    @JavascriptInterface
    public void descarregarApk() { app.descarregarApk(); }
}
