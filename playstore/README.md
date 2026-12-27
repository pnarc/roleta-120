# Versão para a Play Store

Usa o cálculo da raiz do repositório (`engine.js`) e uma página própria (`pagina/`), em 10 idiomas, com um perfil por roleta, um banner pequeno e compras pela Google Play. Não tem o atualizador do GitHub: a Google proíbe apps que se atualizam por fora da loja.

É uma app separada da do APK (`pt.roleta120.play` em vez de `pt.roleta120.app`), por isso as duas podem estar instaladas ao mesmo tempo. Os números passam de uma para a outra em "Passar os dados para outro sítio" e entram na roleta que estiver em uso.

## O que falta configurar

### 1. AdMob

1. Em admob.google.com, criar uma app Android e um bloco de anúncios do tipo **Banner**.
2. Copiar os dois números para `gradle.properties`: `admobApp` (tem `~`) e `admobBanner` (tem `/`).
3. **Obrigatório:** em Controlos de bloqueio, bloquear a categoria de jogos de azar e apostas. A Google não deixa apps de apoio a jogos de casino mostrar esses anúncios.
4. Em Privacidade e mensagens, publicar a mensagem de consentimento para a Europa. Confirmar num telemóvel que ela aparece antes de publicar.

### 2. Chave de envio

    cd playstore
    keytool -genkeypair -v -keystore envio.jks -alias envio -keyalg RSA -keysize 4096 -validity 10000

Criar `chave.properties` ao lado:

    ficheiro=envio.jks
    senha=A_TUA_SENHA
    nome=envio

Os dois ficheiros ficam fora do git. Guardar uma cópia noutro sítio.

### 3. Política de privacidade

O responsável e o contacto estão em `PRIVACIDADE.md`. São públicos: se mudarem, corrigir lá.

### 4. Criar o ficheiro para a loja

    ./gradlew bundleRelease

Resultado: `app/build/outputs/bundle/release/app-release.aab`. Em cada envio, subir `versaoCodigo` em `gradle.properties`. O comando recusa-se a correr enquanto faltar algum dos passos anteriores.

### 5. Produtos na Play Console

Em Rentabilizar, Produtos únicos. Os identificadores têm de ser exatamente estes e ficar **ativos**:

| Identificador | Nome | Preço |
|---|---|---|
| `sem_publicidade` | Sem publicidade | 1 € |
| `apoio_1` | Apoio pequeno | 1 € |
| `apoio_3` | Apoio médio | 3 € |
| `apoio_5` | Apoio grande | 5 € |

O preço mostrado na app vem da Play Console. A Play Console pode ter de receber primeiro um `.aab` para deixar criar produtos, e é preciso um perfil de pagamentos.

### 6. Formulários da Play Console

- **Política de privacidade:** `https://github.com/pnarc/roleta-120/blob/main/playstore/PRIVACIDADE.md` (só funciona depois de este ficheiro estar no ramo `main`).
- **Anúncios:** sim. **Identificador de publicidade:** sim, para publicidade.
- **Público-alvo:** só 18 anos ou mais.
- **Classificação de conteúdo:** responder com verdade que o tema é a roleta, sem apostas nem prémios.
- **Segurança dos dados:** declarar o que o SDK de anúncios recolhe (identificadores, localização aproximada, interações, diagnóstico) e para quê, segundo a [página da Google](https://developers.google.com/admob/android/privacy/play-data-disclosure). Os números e os nomes das roletas não saem do telemóvel, por isso não se declaram.
- **Teste fechado:** contas pessoais criadas depois de 13 de novembro de 2023 precisam de 12 pessoas a testar durante 14 dias seguidos antes de publicar.

## Textos da loja e idiomas

A ficha está em `loja/<idioma>/`: `titulo.txt`, `curta.txt` e `completa.txt`, com os códigos da Play Console. Em Presença na loja, Ficha principal, adicionar cada idioma e colar.

Os textos da app estão em `pagina/idiomas.js`. A app abre no idioma do telemóvel, ou em inglês, e pode mudar-se em Definições. `node --test`, na raiz, confirma que não falta nenhum texto e que a ficha cabe nos limites da loja.

A ficha não deve prometer previsões nem ganhos: numa roleta justa nenhuma estatística aumenta a hipótese de acertar, e a Google recusa apps com promessas enganosas.

## Experimentar

    ./gradlew installDebug     # desenvolvimento
    ./gradlew installEnsaio    # otimizada como a versão final: experimentar sempre esta antes de enviar

As duas usam só anúncios de exemplo da Google. Uma rede com bloqueio de publicidade no DNS não os mostra.

Para experimentar as compras sem pagar, juntar a conta Google em Play Console, Definições, Teste de licenças. Com essa conta também funcionam numa versão instalada por cabo, depois de os produtos estarem ativos. Quem está só no teste interno, sem licença de teste, paga a sério.

Antes de publicar, experimentar: comprar e fechar logo a app; comprar o mesmo apoio duas vezes; pagamento pendente aceite e recusado; reinstalar depois de comprar; reembolsar; mudar as escolhas de publicidade.

## Noutro computador

É preciso Java 21 e o SDK Android (plataforma 36). Criar `local.properties` com `sdk.dir=/caminho/do/Android/Sdk` e copiar `envio.jks` e `chave.properties` do repositório privado da chave para esta pasta.

## Limites conhecidos

As compras são verificadas só no telemóvel, sem servidor. Uma compra pendente que seja aceite tem de ser concluída abrindo a app nos 3 dias seguintes, senão a Google devolve o dinheiro.
