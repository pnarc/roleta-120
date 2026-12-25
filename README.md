# Roleta 120

App para registar rodadas de roleta europeia (0 a 36) em sessões de 120, organizadas por dias. Depois de cada número mostra 5 números, do mais para o menos provável segundo o que foi registado.

Numa roleta justa cada número tem sempre 1 em 37. A lista não aumenta a hipótese de acertar, e a app compara sempre os acertos com o acaso.

## Ficheiros

- `index.html`: ecrãs, calendário e gravação.
- `engine.js`: cálculo. Combina 8 métodos e ajusta o peso de cada um a cada número, usando todas as sessões.
- `test/engine.test.js`: testes do cálculo. Correr com `node --test`.

## Onde corre e onde ficam os números

A app corre como página privada no claude.ai e guarda lá as sessões. Os números registados não estão neste repositório. Aberto fora do claude.ai, o `index.html` guarda os números só no navegador.

## Atualizações

Quando a página recebe uma versão nova no claude.ai, a app aberta recarrega sozinha. Uma alteração feita só neste repositório não chega à app: tem de ser também colocada na página.
