package pt.roleta120.app;

import android.content.Context;
import org.json.JSONObject;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.HashMap;
import java.util.Map;

/**
 * Ficheiros da página. Vêm dentro do APK e podem ser substituídos por uma versão mais recente
 * publicada no GitHub, que passa a ser usada na abertura seguinte.
 */
class Paginas {
    static final String ORIGEM = "https://raw.githubusercontent.com/pnarc/roleta-120/main/";
    private static final String[] TROCAVEIS = {"index.html", "engine.js", "fonts.css"};
    private static final int MAXIMO = 2 * 1024 * 1024;

    private final Context ctx;
    private final String origem;
    private final File nova;
    // Conteúdo da versão descarregada, em memória para a troca seguinte não apagar o que está em uso.
    private final Map<String, byte[]> emUso = new HashMap<String, byte[]>();
    // Fixada na abertura: a pasta "pagina" pode entretanto receber uma versão mais recente.
    private final int emUsoVersao;
    private volatile int apkPublicado;

    Paginas(Context c, String origem) {
        ctx = c.getApplicationContext();
        this.origem = origem;
        nova = new File(ctx.getFilesDir(), "pagina");
        int v = versaoDoApk();
        if (versao(nova) > v) {
            try {
                for (String nome : TROCAVEIS) emUso.put(nome, ler(new FileInputStream(new File(nova, nome))));
                v = versao(nova);
            } catch (IOException e) { emUso.clear(); }
        }
        emUsoVersao = v;
    }

    /** Abre um ficheiro da página, ou null se não existir. */
    InputStream abrir(String nome) {
        if (nome.contains("..")) return null;
        try {
            if (emUso.containsKey(nome)) return new ByteArrayInputStream(emUso.get(nome));
            return ctx.getAssets().open("www/" + nome);
        } catch (IOException e) { return null; }
    }

    int versaoAtual() { return emUsoVersao; }

    /** Há uma versão descarregada, mais recente do que a que está a ser mostrada. */
    boolean pendente() { return versao(nova) > versaoAtual(); }

    /** versionCode do APK mais recente, segundo a última procura (0 se ainda não se sabe). */
    int apkPublicado() { return apkPublicado; }

    /** Procura uma versão mais recente. Devolve false se não conseguir ligar-se ou descarregar tudo. */
    synchronized boolean atualizar() {
        File temp = new File(ctx.getFilesDir(), "pagina-temp");
        try {
            byte[] lista = descarregar("versao.json");
            JSONObject o = new JSONObject(new String(lista, "UTF-8"));
            apkPublicado = o.optInt("apk", 0);
            if (o.getInt("versao") <= Math.max(versao(nova), versaoDoApk())) return true;
            JSONObject somas = o.getJSONObject("ficheiros");
            apagar(temp);
            if (!temp.mkdirs()) return false;
            for (String nome : TROCAVEIS) {
                byte[] b = descarregar(nome);
                if (!sha256(b).equals(somas.getString(nome))) return false;
                escrever(new File(temp, nome), b);
            }
            escrever(new File(temp, "versao.json"), lista);
            // A página aberta já carregou os ficheiros, por isso a troca só se nota na próxima abertura.
            apagar(nova);
            return temp.renameTo(nova);
        } catch (Exception e) {
            return false;
        } finally {
            apagar(temp);
        }
    }

    private int versaoDoApk() {
        try { return new JSONObject(new String(ler(ctx.getAssets().open("www/versao.json")), "UTF-8")).getInt("versao"); }
        catch (Exception e) { return 0; }
    }

    private static int versao(File pasta) {
        try { return new JSONObject(new String(ler(new FileInputStream(new File(pasta, "versao.json"))), "UTF-8")).getInt("versao"); }
        catch (Exception e) { return 0; }
    }

    private byte[] descarregar(String nome) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(origem + nome).openConnection();
        try {
            c.setConnectTimeout(10000);
            c.setReadTimeout(15000);
            if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode());
            return ler(c.getInputStream());
        } finally { c.disconnect(); }
    }

    private static byte[] ler(InputStream in) throws IOException {
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] b = new byte[8192];
            int n;
            while ((n = in.read(b)) > 0) {
                out.write(b, 0, n);
                if (out.size() > MAXIMO) throw new IOException("Ficheiro demasiado grande");
            }
            return out.toByteArray();
        } finally { in.close(); }
    }

    private static void escrever(File f, byte[] b) throws IOException {
        FileOutputStream o = new FileOutputStream(f);
        try { o.write(b); o.getFD().sync(); } finally { o.close(); }
    }

    private static void apagar(File pasta) {
        File[] l = pasta.listFiles();
        if (l != null) for (File f : l) f.delete();
        pasta.delete();
    }

    private static String sha256(byte[] b) throws Exception {
        StringBuilder s = new StringBuilder();
        for (byte x : MessageDigest.getInstance("SHA-256").digest(b)) s.append(String.format("%02x", x));
        return s.toString();
    }
}
