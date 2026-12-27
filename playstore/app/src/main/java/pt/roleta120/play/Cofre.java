package pt.roleta120.play;

import android.content.Context;
import android.content.SharedPreferences;
import android.webkit.JavascriptInterface;

/** Gravação no telemóvel, usada pela página como window.Cofre. */
public class Cofre {
    private final SharedPreferences dados;

    Cofre(Context c) { dados = c.getSharedPreferences("dados", Context.MODE_PRIVATE); }

    @JavascriptInterface
    public String ler(String chave) { return dados.getString(chave, null); }

    /** Só responde depois de escrito no disco. */
    @JavascriptInterface
    public boolean guardar(String chave, String valor) { return dados.edit().putString(chave, valor).commit(); }
}
