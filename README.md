# Baianol

Linguagem Baianol (`.bs`) com ferramentas de linha de comando inspiradas no ecossistema TypeScript.

## Comandos

| TypeScript | Baianol | Função |
| --- | --- | --- |
| `tsc arquivo.ts` | `bsc arquivo.bs` | gera o JavaScript (`arquivo.js`) |
| `tsx arquivo.ts` | `bsx arquivo.bs` | compila em memória e executa direto |

```bash
npm link            # disponibiliza bsc, bsx e baianol globalmente

bsc src/app.bs                      # gera src/app.js
bsc src/app.bs -o dist/app.js       # escolhe o destino
bsc                                  # usa "files" do bsconfig.json
bsc --noEmit src/app.bs             # só valida léxico/sintático/geração

bsx src/app.bs                      # executa sem gerar arquivo
bsx src/app.bs arg1 arg2            # repassa argumentos ao programa
```

Também é possível usar o loader diretamente com o Node:

```bash
node --import baianol/register src/app.bs
```

`baianol build` e `baianol run` continuam funcionando como aliases de `bsc` e `bsx`.

## bsconfig.json

O `bsc` procura um `bsconfig.json` no diretório atual e nos acima dele (como o `tsc` faz com o `tsconfig.json`). Use `-p` para apontar um arquivo específico.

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

- `outDir`: pasta dos `.js` gerados. Sem ele, o `.js` fica ao lado do `.bs`.
- `rootDir`: base para calcular o caminho relativo dentro de `outDir`.
- `noEmit`: roda o pipeline, mas não grava arquivos.
- `files`: compilados quando `bsc` é chamado sem arquivos.

São aceitos comentários e vírgulas finais, como no `tsconfig.json`.

## Gerador de JavaScript

A CLI já faz a leitura, a análise léxica, a análise sintática e a gravação/execução. O único ponto pendente é `gerarJS(ast)` em `Transpilador/gerador_js.js`, que deve devolver uma string com o JavaScript equivalente à AST.
