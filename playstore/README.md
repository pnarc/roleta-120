# Versão para a Play Store

Usa o cálculo da raiz do repositório (`engine.js`) e uma página própria (`pagina/`), em 10 idiomas e com um perfil por roleta. É grátis, sem anúncios nem compras, e não pede acesso à internet. Não tem o atualizador do GitHub: a Google proíbe apps que se atualizam por fora da loja.

É uma app separada da do APK (`pt.roleta120.play` em vez de `pt.roleta120.app`), por isso as duas podem estar instaladas ao mesmo tempo. Os números passam de uma para a outra em "Passar os dados para outro sítio" e entram na roleta que estiver em uso.

## O que falta configurar

### 1. Chave de envio

    cd playstore
    keytool -genkeypair -v -keystore envio.jks -alias envio -keyalg RSA -keysize 4096 -validity 10000

Criar `chave.properties` ao lado:

    ficheiro=envio.jks
    senha=A_TUA_SENHA
    nome=envio

Os dois ficheiros ficam fora do git. Guardar uma cópia noutro sítio.

### 2. Política de privacidade

O responsável e o contacto estão em `PRIVACIDADE.md`. São públicos: se mudarem, corrigir lá.

### 3. Criar o ficheiro para a loja

    ./gradlew bundleRelease

Resultado: `app/build/outputs/bundle/release/app-release.aab`. Em cada envio, subir `versaoCodigo` em `gradle.properties`. O comando recusa-se a correr enquanto faltar algum dos passos anteriores.

### 4. Formulários da Play Console

- **Política de privacidade:** `https://github.com/pnarc/roleta-120/blob/main/playstore/PRIVACIDADE.md` (só funciona depois de este ficheiro estar no ramo `main`).
- **Anúncios:** não. **Identificador de publicidade:** não.
- **Público-alvo:** só 18 anos ou mais.
- **Classificação de conteúdo:** responder com verdade que o tema é a roleta, sem apostas nem prémios.
- **Segurança dos dados:** não recolhe nem partilha dados. Os números e os nomes das roletas não saem do telemóvel.
- **Teste fechado:** contas pessoais criadas depois de 13 de novembro de 2023 precisam de 12 pessoas a testar durante 14 dias seguidos antes de publicar.

## Textos da loja e idiomas

A ficha está em `loja/<idioma>/`: `titulo.txt`, `curta.txt` e `completa.txt`, com os códigos da Play Console. Em Presença na loja, Ficha principal, adicionar cada idioma e colar.

Os textos da app estão em `pagina/idiomas.js`. A app abre no idioma do telemóvel, ou em inglês, e pode mudar-se em Definições. `node --test`, na raiz, confirma que não falta nenhum texto e que a ficha cabe nos limites da loja.

A ficha não deve prometer previsões nem ganhos: numa roleta justa nenhuma estatística aumenta a hipótese de acertar, e a Google recusa apps com promessas enganosas.

## Experimentar

    ./gradlew installDebug     # desenvolvimento
    ./gradlew installEnsaio    # otimizada como a versão final: experimentar sempre esta antes de enviar

## Anúncios e compras

A versão 1.1 tinha um banner da AdMob e compras. Saíram na 1.2 porque a Google mostra publicamente a morada de quem vende na Play Store. O código está no commit `820d251`.

## Noutro computador

É preciso Java 21 e o SDK Android (plataforma 36). Criar `local.properties` com `sdk.dir=/caminho/do/Android/Sdk` e copiar `envio.jks` e `chave.properties` do repositório privado da chave para esta pasta.
