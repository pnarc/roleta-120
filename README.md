# Roleta 120

App para registar rodadas de roleta europeia (0 a 36) em sessões de 120, organizadas por dias. Depois de cada número mostra 18 números, do mais para o menos provável segundo o que foi registado.

Numa roleta justa cada número tem sempre 1 em 37. A lista não aumenta a hipótese de acertar, e a app compara sempre os acertos com o acaso.

## Ficheiros

- `index.html`: ecrãs, calendário e gravação.
- `engine.js`: cálculo. Combina 8 métodos e ajusta o peso de cada um a cada número, usando todas as sessões da roleta em uso.
- `fonts.css`, `fonts/`: letra Barlow (licença SIL OFL).
- `android/`: app para Android. `versao.json`: versão da página que a app Android usa.
- `playstore/`: versão para a Google Play, grátis e sem anúncios. Ver `playstore/README.md`.
- `test/engine.test.js`: testes do cálculo. Correr com `node --test`.

## Contas e dados

A app corre como página web. Cada pessoa tem as suas sessões e o seu cálculo:

- Dono: coleção `sessoes`, que só ele lê e escreve.
- Outras pessoas com permissão para guardar: `data/users/<id>`, que só a própria lê e escreve.
- Visitantes sem conta, ou sem permissão para guardar: só no navegador do aparelho.

Cada roleta tem as suas sessões e o seu cálculo. Fica num documento `roleta-<id>` (`nome`, `criada`) ao lado das sessões, e cada sessão indica a sua no campo `roleta`. As que não têm esse campo são da primeira roleta (`principal`).

A app não pede nem guarda palavras-passe. Os números registados não estão neste repositório.

Capacidades declaradas na página: `db` com as regras `{path:"",read:"owner",write:"owner"}` e `{path:"data/users/{self}",read:"view",write:"interact"}`, `user` com `profile`, e `ui`.

## App para Android

O APK leva a página dentro e funciona sem internet. Os números ficam só no telemóvel. Para os passar entre a página web e o APK, usar "Passar os dados para outro sítio" no separador Conta.

`android/construir.sh` cria e assina o APK. A chave de assinatura não está neste repositório: sem ela não é possível instalar versões novas por cima da atual.

## Atualizações

- **Página web:** a app aberta recarrega sozinha quando a página recebe uma versão nova. Uma alteração feita só neste repositório não chega lá.
- **APK:** ao abrir, e no botão "Procurar atualização" do separador Conta, lê `versao.json` no ramo `main` deste repositório. Se for mais recente, descarrega `index.html`, `engine.js` e `fonts.css`, confirma as somas SHA-256 e mostra o botão "Atualizar". Só funciona com o repositório público. Depois de mudar um destes ficheiros, correr `android/versao.sh <número seguinte>`.
- **Parte nativa do APK** (`android/`): exige instalar um APK novo, com `versionCode` maior e a mesma chave. Pôr o ficheiro em `apk/Roleta-120.apk` e correr `android/versao.sh`: a app avisa e abre a descarga.

APK mais recente: [apk/Roleta-120.apk](https://github.com/pnarc/roleta-120/raw/main/apk/Roleta-120.apk)

## Voltar à versão com 9 números

A versão 6, com 9 números, está no ramo `versao-6-9-numeros`. Para voltar a ela: pôr `index.html` e `engine.js` desse ramo no `main` e correr `android/versao.sh` com um número maior do que o atual, porque as apps só aceitam versões mais recentes. Os números registados mantêm-se.
