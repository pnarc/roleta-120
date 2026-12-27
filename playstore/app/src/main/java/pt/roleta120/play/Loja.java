package pt.roleta120.play;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClient.BillingResponseCode;
import com.android.billingclient.api.BillingClient.ProductType;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.ConsumeParams;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Compras pela Google Play. SEM_PUB compra-se uma vez e fica para sempre na conta Google da pessoa.
 * Os apoios são consumidos logo, para se poderem repetir, e não desbloqueiam nada.
 * Tudo corre na thread principal; as respostas da Google podem chegar fora de ordem.
 */
class Loja {
    static final String SEM_PUB = "sem_publicidade";
    static final List<String> APOIOS = Arrays.asList("apoio_1", "apoio_3", "apoio_5");
    private static final String GUARDADO = "sem_pub";
    private static final long VALIDADE_PRECOS = 60 * 60 * 1000;
    private static final int TENTATIVAS = 5;
    private static final String PERGUNTADO = "perguntado";
    private static final long ESPERA_MAXIMA = 5000;

    private final MainActivity app;
    private final SharedPreferences dados;
    private final BillingClient cliente;
    private final Handler relogio = new Handler(Looper.getMainLooper());
    private final Map<String, ProductDetails> produtos = new LinkedHashMap<>();
    private final Set<String> emCurso = new HashSet<>(); // compras a ser confirmadas ou consumidas
    private long precosLidos;
    private int consulta; // só a consulta mais recente conta
    private boolean semPub, sabida, pendente, aLigar, restauro, fechada;

    Loja(MainActivity a) {
        app = a;
        dados = a.getSharedPreferences("loja", Context.MODE_PRIVATE);
        semPub = dados.getBoolean(GUARDADO, false); // vale sem internet
        // Só a primeira utilização espera pela Google Play, e pouco: sem conta Google ela demora meio minuto a desistir.
        sabida = semPub || dados.getBoolean(PERGUNTADO, false);
        if (!sabida) relogio.postDelayed(this::saber, ESPERA_MAXIMA);
        cliente = BillingClient.newBuilder(a)
                .setListener((r, compras) -> naApp(() -> aoComprar(r, compras)))
                .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
                .enableAutoServiceReconnection()
                .build();
    }

    /** Corre na thread principal, e só enquanto este ecrã existir. */
    private void naApp(Runnable r) { app.runOnUiThread(() -> { if (!fechada) r.run(); }); }

    boolean semPub() { return semPub; }

    /** Já se perguntou à Google Play. Antes disso não se mostram anúncios: a pessoa pode ter comprado noutro telemóvel. */
    boolean sabida() { return sabida; }

    /** Lê preços e compras. Corre sempre que a app volta a ser aberta. */
    void atualizar() {
        if (cliente.isReady()) { lerProdutos(false); lerCompras(); return; }
        if (aLigar) return;
        aLigar = true;
        cliente.startConnection(new BillingClientStateListener() {
            @Override public void onBillingSetupFinished(BillingResult r) {
                naApp(() -> {
                    aLigar = false;
                    if (ok(r)) { lerProdutos(false); lerCompras(); } else semResposta();
                });
            }
            @Override public void onBillingServiceDisconnected() {
                naApp(() -> { aLigar = false; semResposta(); });
            }
        });
    }

    private void semResposta() {
        String aviso = restauro ? "semloja" : "";
        restauro = false;
        saber();
        app.avisarPagina(aviso);
    }

    private void saber() {
        if (sabida) return;
        sabida = true;
        app.aoMudarSemPub();
    }

    private void lerProdutos(boolean obrigar) {
        long agora = SystemClock.elapsedRealtime();
        if (!obrigar && !produtos.isEmpty() && agora - precosLidos < VALIDADE_PRECOS) return;
        List<QueryProductDetailsParams.Product> l = new ArrayList<>();
        List<String> ids = new ArrayList<>(APOIOS);
        ids.add(0, SEM_PUB);
        for (String id : ids) l.add(QueryProductDetailsParams.Product.newBuilder()
                .setProductId(id).setProductType(ProductType.INAPP).build());
        cliente.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(l).build(),
                (r, resposta) -> naApp(() -> {
                    if (ok(r)) {
                        precosLidos = agora;
                        produtos.clear();
                        for (ProductDetails d : resposta.getProductDetailsList()) produtos.put(d.getProductId(), d);
                    }
                    app.avisarPagina("");
                }));
    }

    /** Pedido no botão "Já comprei". */
    void restaurar() { restauro = true; atualizar(); }

    /** Pergunta à Google Play o que esta conta já comprou. */
    private void lerCompras() {
        final int esta = ++consulta;
        cliente.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(ProductType.INAPP).build(),
                (r, compras) -> naApp(() -> {
                    if (esta != consulta) return; // ultrapassada por outra consulta ou por uma compra
                    if (!ok(r)) { semResposta(); return; }
                    // Só uma resposta certa da Google pode tirar a compra (por exemplo, depois de um reembolso).
                    boolean tem = false, espera = false;
                    for (Purchase c : compras) {
                        if (e(c, SEM_PUB)) {
                            if (c.getPurchaseState() == Purchase.PurchaseState.PURCHASED) tem = true;
                            else if (c.getPurchaseState() == Purchase.PurchaseState.PENDING) espera = true;
                        }
                        concluir(c);
                    }
                    String aviso = restauro ? (tem ? "restaurada" : espera ? "pendente" : "nada")
                            : pendente && !espera ? (tem ? "comprada" : "limpar") : "";
                    restauro = false;
                    pendente = espera;
                    mudar(tem);
                    dados.edit().putBoolean(PERGUNTADO, true).apply();
                    saber();
                    app.avisarPagina(aviso);
                }));
    }

    void comprar(String id) {
        ProductDetails d = produtos.get(id);
        if (d == null || !cliente.isReady()) { atualizar(); app.avisarPagina("semloja"); return; }
        BillingFlowParams.ProductDetailsParams.Builder p =
                BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(d);
        ProductDetails.OneTimePurchaseOfferDetails o = d.getOneTimePurchaseOfferDetails();
        if (o != null && o.getOfferToken() != null) p.setOfferToken(o.getOfferToken());
        tratarErro(cliente.launchBillingFlow(app, BillingFlowParams.newBuilder()
                .setProductDetailsParamsList(Collections.singletonList(p.build())).build()));
    }

    private void aoComprar(BillingResult r, List<Purchase> compras) {
        if (!ok(r)) { tratarErro(r); return; }
        if (compras == null) return;
        consulta++; // uma consulta feita antes desta compra já não a pode anular
        for (Purchase c : compras) {
            if (c.getPurchaseState() == Purchase.PurchaseState.PENDING) {
                if (e(c, SEM_PUB)) pendente = true;
                app.avisarPagina("pendente");
            } else if (c.getPurchaseState() == Purchase.PurchaseState.PURCHASED && e(c, SEM_PUB)) {
                pendente = false;
                mudar(true);
                app.avisarPagina("comprada");
            }
            concluir(c);
        }
        if (restauro || !sabida) lerCompras(); // a consulta que ficou sem efeito ainda tinha de responder
    }

    private void tratarErro(BillingResult r) {
        switch (r.getResponseCode()) {
            case BillingResponseCode.OK: case BillingResponseCode.USER_CANCELED: return;
            case BillingResponseCode.ITEM_ALREADY_OWNED: restaurar(); return;
            case BillingResponseCode.ITEM_UNAVAILABLE: case BillingResponseCode.DEVELOPER_ERROR: lerProdutos(true); break;
            default:
        }
        app.avisarPagina("erro");
    }

    /**
     * Confirma a compra ou consome o apoio. Sem isto a Google devolve o dinheiro ao fim de 3 dias.
     * Se falhar, repete com esperas cada vez maiores, e outra vez sempre que a app for aberta.
     */
    private void concluir(Purchase c) {
        if (c.getPurchaseState() != Purchase.PurchaseState.PURCHASED) return;
        boolean pub = e(c, SEM_PUB);
        if (pub ? c.isAcknowledged() : !soApoios(c)) return; // nunca consumir um produto que esta versão não conhece
        if (emCurso.add(c.getPurchaseToken())) concluir(c.getPurchaseToken(), pub, 1);
    }

    private void concluir(String token, boolean pub, int tentativa) {
        if (pub) cliente.acknowledgePurchase(AcknowledgePurchaseParams.newBuilder().setPurchaseToken(token).build(),
                r -> naApp(() -> aoConcluir(r, token, true, tentativa)));
        else cliente.consumeAsync(ConsumeParams.newBuilder().setPurchaseToken(token).build(),
                (r, t) -> naApp(() -> aoConcluir(r, token, false, tentativa)));
    }

    private void aoConcluir(BillingResult r, String token, boolean pub, int tentativa) {
        int codigo = r.getResponseCode();
        boolean passageiro = codigo == BillingResponseCode.SERVICE_DISCONNECTED || codigo == BillingResponseCode.SERVICE_UNAVAILABLE
                || codigo == BillingResponseCode.NETWORK_ERROR || codigo == BillingResponseCode.ERROR;
        if (passageiro && tentativa < TENTATIVAS) {
            relogio.postDelayed(() -> concluir(token, pub, tentativa + 1), 2000L << tentativa);
            return;
        }
        emCurso.remove(token);
        if (ok(r) && !pub) app.avisarPagina("obrigado");
    }

    private void mudar(boolean v) {
        if (v == semPub) return;
        semPub = v;
        dados.edit().putBoolean(GUARDADO, v).apply();
        app.aoMudarSemPub();
    }

    /** Para a página: compra feita, compra à espera e preços na moeda da pessoa. */
    JSONObject estado() throws JSONException {
        JSONObject precos = new JSONObject();
        for (ProductDetails d : produtos.values()) {
            ProductDetails.OneTimePurchaseOfferDetails o = d.getOneTimePurchaseOfferDetails();
            if (o != null) precos.put(d.getProductId(), o.getFormattedPrice());
        }
        return new JSONObject().put("semPub", semPub).put("pendente", pendente).put("precos", precos);
    }

    void fechar() {
        fechada = true;
        relogio.removeCallbacksAndMessages(null);
        cliente.endConnection();
    }

    private static boolean ok(BillingResult r) { return r.getResponseCode() == BillingResponseCode.OK; }

    private static boolean e(Purchase c, String id) {
        for (Purchase.Product p : c.getProductsList()) if (id.equals(p.getProductId())) return true;
        return false;
    }

    private static boolean soApoios(Purchase c) {
        for (Purchase.Product p : c.getProductsList()) if (!APOIOS.contains(p.getProductId())) return false;
        return !c.getProductsList().isEmpty();
    }
}
