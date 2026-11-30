# Baianol#

Compilador e executor da linguagem Baianol# (arquivos `.bs`).

## Requisitos

- Node.js **22.15+** (necessário para `module.registerHooks()`).

## Instalação

```bash
npm link          # atalhos globais apontando para este repositório
# ou
npm install -g .  # instalação global a partir do código local
```

Após isso, os comandos `bsc` e `bsx` ficam disponíveis no terminal. Neste repositório, use também `npm run bsc` / `npm run bsx`.

## Comandos

| Ação | Comando |
| --- | --- |
| Compilar `.bs` em `.js` | `bsc arquivo.bs` |
| Compilar em memória e executar | `bsx arquivo.bs` |

### `bsc` — compilar

```bash
bsc src/app.bs                       # gera src/app.js
bsc src/a.bs src/b.bs                # compila vários arquivos
bsc src/app.bs -o dist/app.js        # escolhe o destino (somente 1 entrada)
bsc src/app.bs --outDir build        # sobrescreve compilerOptions.outDir
bsc -p configs/bsconfig.json         # usa uma configuração específica
bsc                                  # compila os arquivos de "files"
bsc --noEmit src/app.bs             # valida sem gravar .js
```

| Opção | Descrição |
| --- | --- |
| `-o`, `--out <arquivo.js>` | Arquivo de saída; só vale para um arquivo de entrada. |
| `--outDir <pasta>` | Pasta de destino; substitui `compilerOptions.outDir`. |
| `--rootDir <pasta>` | Base dos caminhos relativos; substitui `compilerOptions.rootDir`. |
| `--noEmit` | Executa léxico, sintático e gerador, mas não grava nada. |
| `-p`, `--project <arquivo>` | Aponta outro `bsconfig.json`. |
| `-h`, `--help` / `-v`, `--version` | Ajuda e versão. |

### `bsx` — executar direto

```bash
bsx src/app.bs                       # executa sem gerar arquivo
bsx src/app.bs arg1 arg2             # argumentos repassados ao programa
```

O `bsx` inicia o Node com o hook de `.bs` registrado. O código é transformado em memória — não há arquivo temporário nem compilação em etapa separada. O `process.exitCode` do programa é propagado.

## Loader do Node

O registro também é exportado como `baianol/register`, permitindo usar o Node diretamente:

```bash
node --import baianol/register src/app.bs
```

O loader usa `module.registerHooks()` (substituto de `module.register()`, deprecado no Node 25.9/DEP0205). Os hooks são síncronos e rodam na mesma thread do programa.

## `bsconfig.json`

O `bsc` procura um `bsconfig.json` no diretório atual e nos diretórios acima. O `bsx` ignora a configuração e sempre executa.

```json
{
  "compilerOptions": {
    "outDir": "dist",
    "rootDir": "src",
    "noEmit": false
  },
  "files": ["src/app.bs"]
}
```

- `outDir`: destino dos `.js`. Sem ele, o `.js` fica ao lado do `.bs`.
- `rootDir`: base para calcular o caminho relativo dentro de `outDir`.
- `noEmit`: valida o código sem gravar arquivos.
- `files`: compilados quando `bsc` é chamado sem arquivos na linha de comando.

O arquivo é JSON válido, sem comentários. Veja `bsconfig.example.json`.

## Como funciona

```
arquivo.bs
   -> leitura do fonte
   -> analisadorLexico()      tokens (identificadores, números, palavras-chave...)
   -> analisadorSintatico()   AST
   -> gerarJS(ast)            string de JavaScript
   -> bsc: writeFile(.js)  |  bsx: hook load() devolve a string ao Node
```

A pipeline compartilhada fica em `cli/compilador.js`. Ela é síncrona para poder ser reutilizada pelo hook `load()`.

## Estrutura do projeto

| Caminho | Função |
| --- | --- |
| `Analisadores/analisador_lexico.js` | Lexer e vocabulário `SyntaxKind` (palavras-chave do subdialeto). |
| `Analisadores/analisador_sintatico.js` | Parser descendente recursivo e conversão da AST para Mermaid. |
| `Transpilador/gerador_js.js` | **Pendente**: `gerarJS(ast) => string`. |
| `cli/compilador.js` | Pipeline `.bs` → tokens → AST → JS. |
| `cli/config.js` | Leitura e normalização do `bsconfig.json`. |
| `cli/register.js` | Hook `load()` de `.bs` registrado com `registerHooks()`. |
| `bin/bsc.js` | Comando `bsc`: argumentos, configuração, cálculo do destino e gravação. |
| `bin/bsx.js` | Comando `bsx`: inicia o Node com o hook e executa o `.bs`. |

## Gerador de JavaScript

A CLI já cuida de ler, analisar, gravar e executar. Falta implementar `gerarJS(ast)` em `Transpilador/gerador_js.js`: recebe a AST devolvida pelo parser e deve retornar uma string com o JavaScript equivalente.

## Visualização da AST em Mermaid

O analisador sintático exporta a função `astParaMermaid(ast)`, que percorre a Árvore Sintática Abstrata gerada pelo parser e devolve um fluxograma no formato [Mermaid](https://mermaid.js.org/) (`flowchart TD`).

### 1. Gerando o código Mermaid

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

### 2. Visualizando o diagrama

Você pode renderizar a saída gerada de três formas:

- **Mermaid Live Editor:** copie o texto impresso no terminal e cole em [mermaid.live](https://mermaid.live).
- **Markdown / GitHub:** cole a saída dentro de um bloco de código marcado como `mermaid` no seu `.md`.
- **Navegador local (automático):** se estiver utilizando o módulo `visualizador_mermaid.js`, chame `abrirDiagramaNoNavegador()` para gerar um arquivo HTML estilizado (`diagrama.html`) e abri-lo automaticamente no navegador padrão (ajuste o caminho do `import` conforme a pasta onde o arquivo estiver salvo):

```javascript
import { abrirDiagramaNoNavegador } from './visualizador_mermaid.js'

// Gera diagrama.html e abre no navegador (o segundo parâmetro é opcional)
await abrirDiagramaNoNavegador(codigoMermaid, 'diagrama.html')
```

### 3. Legenda dos nós gerados

Cada categoria da AST recebe um formato e uma cor próprios no diagrama:

| Categoria | Formato | Representa |
| --- | --- | --- |
| `raiz` | Hexágono `{{ }}` | Nó inicial `programa`. |
| `comando` | Retângulo `[ ]` | Declarações, condicionais (`oxente`), laços (`paletada`, `adiante`), chamadas e atribuições. |
| `bloco` | Sub-rotina `[[ ]]` | Agrupamento de instruções (`{ ... }`). |
| `operador` | Círculo `(( ))` | Operadores binários/unários, `perainda`, acesso a membro e índice. |
| `valor` | Pílula `([ ])` | Identificadores, `criatura` e literais (números, textos, booleanos, nulo, regex e arrays). |

## Histórico desta branch

- O comando antigo `baianol build` / `baianol run` foi removido em favor de `bsc` / `bsx`.
- `module.register()` foi substituído por `module.registerHooks()`.