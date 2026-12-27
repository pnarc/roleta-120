package pt.roleta120.play;

import android.view.Gravity;
import android.view.View;
import android.widget.FrameLayout;
import androidx.lifecycle.Lifecycle;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.AdSize;
import com.google.android.gms.ads.AdView;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.RequestConfiguration;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;

/** Um só banner pequeno (320x50), depois do consentimento pedido pela lei europeia. */
class Anuncios {
    private final MainActivity app;
    private final FrameLayout espaco;
    private final ConsentInformation consentimento;
    private AdView banner;
    private boolean ligado, aPedir, tratado;

    Anuncios(MainActivity a, FrameLayout e, boolean reservar) {
        app = a;
        espaco = e;
        // Reservado desde o início, para a página não descer debaixo do dedo quando o anúncio chega.
        espaco.setMinimumHeight(AdSize.BANNER.getHeightInPixels(a));
        espaco.setVisibility(reservar ? View.VISIBLE : View.GONE);
        consentimento = UserMessagingPlatform.getConsentInformation(a);
    }

    void ligar() {
        ligado = true;
        espaco.setVisibility(View.VISIBLE);
        if (tratado) mostrar(); else pedir();
    }

    /** Tira o banner de vez, depois da compra. */
    void desligar() {
        ligado = false;
        espaco.setVisibility(View.GONE);
        tirarBanner();
    }

    /** Pede consentimento, se for preciso. Se ficar a meio, repete quando a app voltar a ser aberta. */
    private void pedir() {
        if (aPedir) return;
        aPedir = true;
        consentimento.requestConsentInfoUpdate(app, new ConsentRequestParameters.Builder().build(),
                () -> {
                    if (!ligado || !app.getLifecycle().getCurrentState().isAtLeast(Lifecycle.State.RESUMED)) {
                        aPedir = false;
                        return;
                    }
                    UserMessagingPlatform.loadAndShowConsentFormIfRequired(app, erro -> {
                        aPedir = false;
                        tratado = erro == null;
                        mostrar();
                        app.avisarPagina("");
                    });
                },
                erro -> { // sem rede: vale a escolha feita antes, se houver
                    aPedir = false;
                    mostrar();
                    app.avisarPagina("");
                });
    }

    private void mostrar() {
        if (!ligado || banner != null || app.isDestroyed() || !consentimento.canRequestAds()) return;
        MobileAds.setRequestConfiguration(new RequestConfiguration.Builder()
                .setMaxAdContentRating(RequestConfiguration.MAX_AD_CONTENT_RATING_PG).build());
        banner = new AdView(app);
        banner.setAdUnitId(BuildConfig.BANNER);
        banner.setAdSize(AdSize.BANNER);
        espaco.addView(banner, new FrameLayout.LayoutParams(AdSize.BANNER.getWidthInPixels(app),
                AdSize.BANNER.getHeightInPixels(app), Gravity.CENTER));
        final AdView pedido = banner;
        new Thread(() -> MobileAds.initialize(app.getApplicationContext(), estado -> app.runOnUiThread(() -> {
            if (banner == pedido) pedido.loadAd(new AdRequest.Builder().build());
        }))).start();
    }

    private void tirarBanner() {
        espaco.removeAllViews();
        if (banner != null) { banner.destroy(); banner = null; }
    }

    /** A pessoa tem direito a mudar a escolha de privacidade, mesmo depois de comprar. */
    boolean podeMudarPrivacidade() {
        return consentimento.getPrivacyOptionsRequirementStatus()
                == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED;
    }

    void mudarPrivacidade() {
        UserMessagingPlatform.showPrivacyOptionsForm(app, erro -> {
            // O anúncio que está no ecrã foi pedido com a escolha antiga.
            if (erro == null) { tirarBanner(); mostrar(); }
            app.avisarPagina("");
        });
    }

    void pausar() { if (banner != null) banner.pause(); }

    void continuar() {
        if (banner != null) banner.resume();
        if (ligado && !tratado) pedir();
    }
}
