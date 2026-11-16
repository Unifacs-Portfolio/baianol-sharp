# Bora Fit — Diário Nutricional no terminal

Aplicação de linha de comando (CLI) para registrar o que você comeu no dia e acompanhar
calorias e macronutrientes (proteína, carboidrato e gordura) em relação às suas metas diárias.
Feita em JavaScript puro, sem dependências, para rodar no Node.js.

## Requisitos

- [Node.js](https://nodejs.org/) 20 ou superior

## Como executar

```bash
node cli.js
```

ou, com o script do `package.json`:

```bash
npm start
```

Não há nada para instalar: o projeto não usa bibliotecas externas.

## O que o app mostra

Sempre que o menu aparece, o progresso do dia vem junto, então basta abrir a aplicação para
saber como você está em relação às metas:

```
  Progresso de hoje:
  Calorias     [██░░░░░░░░░░░░░░] 13%   317 / 2500 kcal  (faltam 2183 kcal)
  Proteína     [██░░░░░░░░░░░░░░] 13%    21 / 160g  (faltam 139g)
  Carboidrato  [█░░░░░░░░░░░░░░░] 9%     27 / 300g  (faltam 273g)
  Gordura      [███░░░░░░░░░░░░░] 21%    14 / 70g  (faltam 56g)

╔══════════ Bora Fit — Diário Nutricional ══════════╗
  1) Registrar refeição      4) Resumo do dia
  2) Ver diário              5) Cadastrar alimento
  3) Remover item            6) Ajustar metas
  0) Sair
╚═══════════════════════════════════════════════════╝
```

Quando uma meta é ultrapassada, a linha passa a mostrar `(passou X)` no lugar de `(faltam X)`.

## Opções do menu

| Opção | O que faz |
|---|---|
| **1) Registrar refeição** | Lista os alimentos disponíveis; você escolhe pelo número (ou digitando o nome) e informa a quantidade em gramas. Os nutrientes são calculados por regra de três a partir dos valores por 100 g. |
| **2) Ver diário** | Mostra cada item consumido hoje, com quantidade, calorias e macros. |
| **3) Remover item** | Mostra o diário e remove o item pelo número. Enter cancela. |
| **4) Resumo do dia** | Mostra o consumido, a meta e o saldo de cada nutriente. |
| **5) Cadastrar alimento** | Adiciona um novo alimento com calorias e macros por 100 g. |
| **6) Ajustar metas** | Altera as metas diárias. Enter mantém o valor atual. |
| **0) Sair** | Encerra o programa. `Ctrl+D` também sai normalmente. |

Números aceitam vírgula ou ponto (`12,5` ou `12.5`).

## Metas e alimentos iniciais

Metas padrão (editáveis na opção 6): **2500 kcal**, **160 g** de proteína, **300 g** de
carboidrato e **70 g** de gordura.

A base inicial tem 10 alimentos, com valores por 100 g baseados na TACO/TBCA: arroz branco
cozido, feijão carioca cozido, peito de frango grelhado, patinho grelhado, ovo cozido, cuscuz
de milho cozido, banana prata, aveia em flocos, pão integral e leite desnatado.

## Salvamento dos dados

Os dados ficam no arquivo `dados.json`, criado na pasta do projeto na primeira vez que algo
é alterado. Ele guarda:

- o **diário do dia**;
- as **metas** ajustadas;
- os **alimentos cadastrados** por você.

Ao abrir o app, o `dados.json` é lido e tudo continua de onde parou. Algumas regras:

- **O diário é diário:** se a data do arquivo não for a de hoje, o diário começa vazio. As metas
  e os alimentos cadastrados continuam.
- **O arquivo só é gravado quando algo muda**, e a gravação é segura: o arquivo é escrito
  num temporário e depois renomeado, para não ficar pela metade.
- **Arquivo corrompido ou editado à mão:** valores inválidos são ignorados e o app abre normalmente.
- **`dados.json` não deve ir para o Git.** Ele é dado de uso de cada pessoa; coloque-o no
  `.gitignore`. Para zerar tudo, basta apagar o arquivo.

## Estrutura do projeto

```
cli.js                          interface de terminal (menu, telas, salvamento em JSON)
public/data/alimentos.js        base de alimentos (por 100 g)
public/data/metas.js            metas diárias iniciais
public/data/models/refeicao.js  registro, remoção e cadastro (devolvem { ok, mensagem })
public/data/models/calculadora.js  regra de três e totais/saldo (funções puras)
dados.json                      gerado em uso (não versionar)
```

A lógica de negócio (`public/data/**`) não depende de tela nenhuma. O `cli.js` lê esses
arquivos e usa as funções como estão, sem alterá-los.

## Limitações conhecidas

- O app guarda apenas o **dia atual**, sem histórico de dias anteriores.
- Duas instâncias abertas ao mesmo tempo sobrescrevem o `dados.json` uma da outra.
- Em terminais do Windows sem UTF-8 (por exemplo o `cmd` clássico), as barras e o menu
  podem aparecer com símbolos errados. Rode `chcp 65001` antes ou use o Windows Terminal.
- Nomes de alimentos com acento aparecem com a capitalização errada na lista (ex.: `PãO De Queijo`).
