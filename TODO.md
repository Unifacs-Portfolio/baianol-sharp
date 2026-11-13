# Bora Fit — Diário Nutricional

## Metas diárias editáveis
- [x] O usuário pode editar as metas diárias de calorias, proteína, carboidrato e gordura em `METAS_DIARIAS`.

## Registro de refeições e alimentos
- [x] O usuário pode registrar refeições por nome do alimento e quantidade em gramas, chamando `adicionarRefeicao(nome, gramas)` e exibindo o retorno de sucesso ou mensagem.
- [x] O usuário pode cadastrar novos alimentos com calorias e macronutrientes, chamando `cadastrarAlimento(nome, {calorias, proteina, carboidrato, gordura})` e tratando a mensagem e o slug retornados.

## Diário de consumo
- [x] O diário alimentar do dia é baseado no array `consumoDiario` e lista claramente os itens, suas quantidades e nutrientes.
- [x] O usuário pode remover itens do consumo por meio de `removerItemConsumo(id)`, com atualização imediata da visualização.

## Resumo e gráficos
- [x] O resumo de consumido, metas e saldo é obtido exclusivamente por `calcularTotaisERelatorio(consumo, metas)`.
- [x] A aplicação apresenta gráficos responsivos para acompanhar calorias e macronutrientes em relação às metas diárias.

## Interface e identidade
- [x] A interface é intuitiva e responsiva para celular e desktop, apresenta feedback visual das ações e tem uma pegada baiana leve e acolhedora.

## Preservação da lógica fornecida
- [x] Reutilizar o código-fonte de `A3_APLICACAO(2).zip`, mantendo intactas as funções, os módulos e a lógica Node/JavaScript existentes, integrando-os apenas por chamadas. Os quatro módulos de dados e lógica carregados pelo app foram verificados byte a byte; o pacote-fonte completo também está preservado em `source-reference/A3_APLICACAO/`.