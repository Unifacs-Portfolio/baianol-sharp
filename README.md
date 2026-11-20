# Baianol

Compilador e executor da linguagem Baianol (arquivos `.bs`), com uma interface inspirada nas ferramentas do TypeScript.

## Requisitos

- Node.js **22.15+** (necessário para `module.registerHooks()`).

## Instalação

```bash
npm link          # atalhos globais apontando para este repositório
# ou
npm install -g .  # instalação global a partir do código local
```

Após isso, os comandos `bsc` e `bsx` ficam disponíveis no terminal. Dentro de outro projeto, use `npx bsc` / `npx bsx` ou `npm run bsc` / `npm run bsx` neste repositório.

## Comandos

| TypeScript | Baianol | Função |
| --- | --- | --- |
| `tsc arquivo.ts` | `bsc arquivo.bs` | gera o JavaScript (`arquivo.js`) |
| `tsx arquivo.ts` | `bsx arquivo.bs` | compila em memória e executa direto |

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

O `bsx` inicia o Node com o hook de `.bs` registrado. O código é transformado em memória — não há arquivo temporário nem processo de compilação separado. O `process.exitCode` do programa é propagado.

## Loader do Node

O registro também é exportado como `baianol/register`, permitindo usar o Node diretamente:

```bash
node --import baianol/register src/app.bs
```

O loader usa `module.registerHooks()` (substituto de `module.register()`, deprecado no Node 25.9/DEP0205). Os hooks são síncronos e rodam na mesma thread do programa.

## `bsconfig.json`

O `bsc` procura um `bsconfig.json` no diretório atual e nos diretórios acima, como o `tsc` faz com o `tsconfig.json`. O `bsx` ignora a configuração e sempre executa.

```jsonc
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

Comentários (`//`, `/* */`) e vírgulas finais são aceitos. Veja `bsconfig.example.json`.

## Como funciona

```
arquivo.bs
   -> leitura do fonte
   -> analisadorLexico()      tokens (identificadores, números, palavras-chave...)
   -> analisadorSintatico()   AST
   -> gerarJS(ast)            string de JavaScript
   -> bsc: writeFile(.js)  |  bsx: hook load() devolve a string ao Node
```

A pipeline compartilhada fica em `CLI/compilador.js`. Ela é síncrona para poder ser reutilizada pelo hook `load()`.

## Estrutura do projeto

| Caminho | Função |
| --- | --- |
| `Analisadores/analisador_lexico.js` | Lexer e vocabulário `SyntaxKind` (palavras-chave do subdialeto). |
| `Analisadores/analisador_sintatico.js` | Parser descendente recursivo e conversão da AST para Mermaid. |
| `Transpilador/gerador_js.js` | **Pendente**: `gerarJS(ast) => string`. |
| `CLI/compilador.js` | Pipeline `.bs` → tokens → AST → JS. |
| `CLI/config.js` | Leitura e normalização do `bsconfig.json`. |
| `CLI/saida.js` | Cálculo do caminho dos arquivos gerados. |
| `CLI/bsc.js`, `CLI/bsx.js` | Implementação dos comandos. |
| `CLI/loader.js`, `CLI/register.js` | Hook de carregamento de `.bs` no Node. |
| `bin/bsc.js`, `bin/bsx.js` | Executáveis declarados em `bin` no `package.json`. |
| `main.js` | Demo: imprime a AST em Mermaid, salva `Diagrama/diagrama.html` e abre no navegador. |

Rode `node main.js` para ver a demonstração de AST/Mermaid.

## Gerador de JavaScript

A CLI já cuida de ler, analisar, gravar e executar. Falta implementar `gerarJS(ast)` em `Transpilador/gerador_js.js`: recebe a AST devolvida pelo parser e deve retornar uma string com o JavaScript equivalente.

## Histórico desta branch

- O comando antigo `baianol build` / `baianol run` foi removido em favor de `bsc` / `bsx`.
- A abertura do navegador no demo Mermaid trocou `exec()` (string de shell) por `spawn()` com argumentos, sem interpolação de shell.
- `module.register()` foi substituído por `module.registerHooks()`.
