# Baianol#

> Uma linguagem de programação com sotaque baiano que vira JavaScript.

**Baianol#** é uma linguagem de programação em português, com palavras-chave baianas (`oxente`, `vixe`, `meu_rei`, `massa`, `paia`...), e o seu toolchain completo: analisador léxico, analisador sintático, analisador semântico e transpilador para JavaScript. Os arquivos usam a extensão `.bs`.

Dois comandos fazem tudo:

- **`bsc`** compila `.bs` em `.js`.
- **`bsx`** compila em memória e executa direto, sem gerar arquivo.

## Requisitos

- **Node.js 22.15 ou superior** 

## Instalação

```bash
git clone https://github.com/Unifacs-Portfolio/baianol-sharp
cd baianol-sharp

npm link          # atalhos globais apontando para este repositório
# ou
npm install -g .  # instalação global a partir do código local
```
---

## Programa em Ação

```bash

npm run bsx -- ./TerminalApps/CalculadoraDeMacros/MacroBaianol.bs
npm run bsc -- ./TerminalApps/CalculadoraDeMacros/MacroBaianol.bs

npm run bsx -- ./TerminalApps/DiarioNutri/diarioNutricional.bs
npm run bsc -- ./TerminalApps/DiarioNutri/diarioNutricional.bs

npm run bsx -- ./TerminalApps/Organizador/organizadorBaianol.bs
npm run bsc -- ./TerminalApps/Organizador/organizadorBaianol.bs

```

## Programa Exemplo

Crie `ola.bs`:

```text
// Fatorial e uma saudação
pense nome = "Bahia";

meu_rei saudar(quem) {
    tome "Oxente, " + quem + "!";
}

meu_rei fatorial(n) {
    oxente (n <= 1) {
        tome 1;
    }
    bote r = 1;
    adiante (bote i = 2; i <= n; i = i + 1) {
        r = r * i;
    }
    tome r;
}

diga_ai(saudar(nome));
diga_ai("5! =", fatorial(5));
```

Execute direto:

```console
$ bsx ola.bs
Oxente, Bahia!
5! = 120
```

Ou compile e olhe o JavaScript gerado:

```console
$ bsc ola.bs
gerado: /caminho/para/ola.js
```

```js
const nome = "Bahia";
function saudar(quem) {
  return (("Oxente, " + quem) + "!");
}
function fatorial(n) {
  if ((n <= 1)) {
    return 1;
  }
  let r = 1;
  for (let i = 2; (i <= n); i = (i + 1)) {
    r = (r * i);
  }
  return r;
}
console.log(saudar(nome));
console.log("5! =", fatorial(5));
```

---

## Visualização da AST em Mermaid

O analisador sintático exporta a função `astParaMermaid(ast)`, que percorre a Árvore Sintática Abstrata gerada pelo parser e devolve um fluxograma no formato [Mermaid](https://mermaid.js.org/) (`flowchart TD`).

### Gerando o código Mermaid

Importe o léxico e o sintático em um script Node.js (`.js` com ES Modules) para transformar um código Baianol# em diagrama:

```javascript
import fs from 'node:fs/promises'
import { analisadorLexico } from './Analisadores/analisador_lexico.js'
import { analisadorSintatico, astParaMermaid } from './Analisadores/analisador_sintatico.js'

// 1. Leia o código-fonte (.bs) ou passe uma string diretamente
const codigo = await fs.readFile('./src/app.bs', 'utf8')

// 2. Execute a análise léxica e a análise sintática para obter a AST
const tokens = analisadorLexico(codigo)
const ast = analisadorSintatico(tokens)

// 3. Converta a AST em texto Mermaid
const codigoMermaid = astParaMermaid(ast)
console.log(codigoMermaid)
```

Execute o script no terminal:

```bash
node seu_script.js
```

### Visualizando o diagrama

Você pode renderizar a saída gerada de três formas:

- **Mermaid Live Editor:** copie o texto impresso no terminal e cole em [mermaid.live](https://mermaid.live).
- **Markdown / GitHub:** cole a saída dentro de um bloco de código marcado como `mermaid` no seu `.md`.
- **Navegador local (automático):** se estiver utilizando o módulo `visualizador_mermaid.js`, chame `abrirDiagramaNoNavegador()` para gerar um arquivo HTML estilizado (`diagrama.html`) e abri-lo automaticamente no navegador padrão (ajuste o caminho do `import` conforme a pasta onde o arquivo estiver salvo):

```javascript
import { abrirDiagramaNoNavegador } from './Diagrama/visualizador_mermaid.js'

// Gera diagrama.html e abre no navegador (o segundo parâmetro é opcional)
await abrirDiagramaNoNavegador(codigoMermaid, 'diagrama.html')
```

### Legenda dos nós gerados

Cada categoria da AST recebe um formato e uma cor próprios no diagrama:

| Categoria | Formato | Representa |
| --- | --- | --- |
| `raiz` | Hexágono `{{ }}` | Nó inicial `programa`. |
| `comando` | Retângulo `[ ]` | Declarações, condicionais (`oxente`), laços (`paletada`, `adiante`), chamadas e atribuições. |
| `bloco` | Sub-rotina `[[ ]]` | Agrupamento de instruções (`{ ... }`). |
| `operador` | Círculo `(( ))` | Operadores binários/unários, `perainda`, acesso a membro e índice. |
| `valor` | Pílula `([ ])` | Identificadores, `criatura` e literais (números, textos, booleanos, nulo, regex e arrays). |

---

## A linguagem

### Palavras-chave

| Baianol# | JavaScript | Significado |
| --- | --- | --- |
| `pense` | `const` | Constante (exige valor inicial). |
| `bote` | `let` | Variável com escopo de bloco. |
| `receba` | `var` | Variável com escopo de função. |
| `meu_rei` | `function` | Declara uma função. |
| `leseira` | `async` | Função assíncrona: `leseira meu_rei f() { ... }`. |
| `perainda` | `await` | Espera uma promessa. |
| `tome` | `return` | Retorna um valor. |
| `oxente` | `if` | Condicional. |
| `vixe` | `else` | Alternativa do `oxente`. |
| `paletada` | `while` | Laço com condição. |
| `adiante` | `for` | Laço com inicialização, condição e atualização. |
| `bora` | `continue` | Pula para a próxima volta do laço. |
| `friza` | `break` | Sai do laço. |
| `se_ligue` | `try` | Bloco protegido. |
| `deu_ruim` | `catch` | Trata o erro: `deu_ruim (e) { ... }`. |
| `namoral` | `new` | Instancia: `namoral Pessoa("Ana")`. |
| `criatura` | `this` | O objeto atual. |
| `massa` | `true` | Verdadeiro. |
| `paia` | `false` | Falso. |
| `liso` | `null` | Nulo. |

### Funções e APIs nativas

No Baianol#, os globais do JavaScript (`console`, `Math`, `process`, `Date`...) não podem ser usados diretamente pelo nome: o analisador semântico os rejeita como "não declarados". O acesso ao ambiente é feito por estes nomes:

| Baianol# | JavaScript | Observação |
| --- | --- | --- |
| `diga_ai(...)` | `console.log(...)` | Imprime no terminal. |
| `vira_numero(x)` | `Number(x)` | Converte para número. |
| `eh_barril(x)` | `isNaN(x)` | `massa` quando não é número. |
| `achegue` | `process.stdin` | Entrada padrão. |

Métodos traduzidos (valem em qualquer objeto):

| Baianol# | JavaScript |
| --- | --- |
| `.limpa()` | `.trim()` |
| `.bota_formato(f)` | `.setEncoding(f)` |
| `.escuta(evento, fn)` | `.on(evento, fn)` |
| `.sossega()` | `.pause()` |
| `.fala(...)` | `.log(...)` |

Em `.escuta(...)`, o nome do evento também é traduzido: `'dados'` → `'data'`, `'fim'` → `'end'`, `'erro'` → `'error'`.

Todos os outros métodos de objetos JavaScript funcionam normalmente (`.charAt()`, `.length`, `.replace()`, `.push()`...), porque o acesso é feito a partir de uma variável sua.

> **Segurança:** o Baianol# **não é uma sandbox**. A restrição acima é só uma checagem de nomes em tempo de compilação e não impede que um programa alcance `process`, `require` e outros recursos do Node por outros caminhos (por exemplo, via acesso por colchetes a `constructor`). 
> 
> Nunca execute arquivos `.bs` não confiáveis com `bsx` ou `node --import baianol/register`; use um ambiente isolado (container ou VM).

---

## Estrutura do projeto

```text
baianol-sharp
│
├── Analisadores
│   ├── analisador_lexico.js      # Lexer e vocabulário `SyntaxKind`
│   ├── analisador_semantico.js   # Escopos, declarações e nomes nativos
│   └── analisador_sintatico.js   # Parser descendente recursivo e conversão da AST para Mermaid
├── bin
│   ├── bsc.js                    # Argumentos, configuração, destino e gravação
│   └── bsx.js                    # Inicia o Node e executa o `.bs`
├── cli
│   ├── compilador.js             # Pipeline `.bs` → tokens → AST → validação → JS
│   ├── config.js                 # Leitura e normalização do `bsconfig.json`
│   └── register.js               # Hook `load()` de `.bs` registrado com `registerHooks()`
├── Diagrama                 
│   └── visualizador_mermaid.js   # Gera e abre o HTML com o diagrama da AST
├── TerminalApps                      
│   ├── CaluladoraDeMacros
│   │   └── MacroBaianol.bs       # Calcula IMC, calorias-alvo, distribuição de macronutrientes e água, de acordo com o perfil e o objetivo
│   ├── DiarioNutri
│   │   └── diarioNutricional.bs  # Registra alimentos consumidos, mostra relatório e saldo diário, metas e cadastro de novos alimentos
│   └── Organizador
│       └── organizadorBaianol.bs # Organizador de treinos com categorias, exercícios e dias da semana
├── Transpilador
│   └── gerador_js.js             # `gerarJS(ast)`: AST → string de JavaScript
├── bsconfig.example.json         # Modelo de bsconfig.json com as opções do bsc
├── package.json                  # Metadados do pacote, comandos bsc/bsx e versão do Node
└── readme.md                     # Arquivo com a explicação do código
```

---
---

# Links importantes


- [Link do Slide](https://canva.link/apresentacaobaianol)

- [Link da Documentação](https://drive.google.com/file/d/1SR1wwn8xhaDEh4ZQ9z55JrX0MXcKvK64/view?usp=drive_link)

