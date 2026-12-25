# Roleta 120

App para registar rodadas de roleta europeia (0 a 36) em sessões de 120, organizadas por dias. Depois de cada número mostra 5 números, do mais para o menos provável segundo o que foi registado.

Numa roleta justa cada número tem sempre 1 em 37. A lista não aumenta a hipótese de acertar, e a app compara sempre os acertos com o acaso.

## Ficheiros

- `index.html`: ecrãs, calendário e gravação.
- `engine.js`: cálculo. Combina 8 métodos e ajusta o peso de cada um a cada número, usando todas as sessões.
- `test/engine.test.js`: testes do cálculo. Correr com `node --test`.

## Contas e dados

A app corre como página no claude.ai. Cada pessoa tem as suas sessões e o seu cálculo:

- Dono: coleção `sessoes`, que só ele lê e escreve.
- Outras pessoas com permissão para guardar: `data/users/<id>`, que só a própria lê e escreve.
- Visitantes sem conta Claude, ou sem permissão para guardar: só no navegador do aparelho.

A app não pede nem guarda palavras-passe. Os números registados não estão neste repositório.

Capacidades declaradas na página: `db` com as regras `{path:"",read:"owner",write:"owner"}` e `{path:"data/users/{self}",read:"view",write:"interact"}`, `user` com `profile`, e `ui`.

## Atualizações

Quando a página recebe uma versão nova no claude.ai, a app aberta recarrega sozinha. Uma alteração feita só neste repositório não chega à app: tem de ser também colocada na página.
