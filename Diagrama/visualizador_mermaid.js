import fs from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

/**
 * @param {string} codigoMermaid Texto gerado pela função astParaMermaid().
 * @param {string} [nomeArquivo] Nome do HTML que será criado.
 * @returns {Promise<string>} O caminho completo do arquivo salvo.
 */
export async function abrirDiagramaNoNavegador(codigoMermaid, nomeArquivo = 'diagrama.html') {
    // evita que <, > e & sejam lidos como tags HTML
    const codigoEscapado = codigoMermaid
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')

    // página HTML com o Mermaid
    const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <title>Baianol# - Árvore Sintática (AST)</title>
    <style>
        body { font-family: system-ui, sans-serif; margin: 0; padding: 24px; background: #fafafa; color: #1f2937; }
        h1 { font-size: 20px; margin: 0 0 16px; }
        .diagrama { background: #fff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; overflow: auto; }
        details { margin-top: 16px; }
        details pre { background: #fff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px; overflow: auto; }
    </style>
</head>
<body>
    <h1>Árvore Sintática Abstrata (AST) - Baianol#</h1>

    <div class="diagrama">
        <pre class="mermaid">
${codigoEscapado}
        </pre>
    </div>

    <details>
        <summary>Ver código Mermaid</summary>
        <pre>${codigoEscapado}</pre>
    </details>

    <script type="module">
        import mermaid from 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs'
        mermaid.initialize({
            startOnLoad: true,
            securityLevel: 'loose',
            maxTextSize: 1000000,
            maxEdges: 10000,
            flowchart: {
                useMaxWidth: false
            }
        })
    </script>
</body>
</html>
`

    // salva o HTML ao lado deste arquivo .js
    const caminho = fileURLToPath(new URL(`./${nomeArquivo}`, import.meta.url))
    await fs.writeFile(caminho, html, { encoding: 'utf8' })

    // abre no navegador sem passar por shell (evita injeção no caminho)
    let comando
    if (process.platform === 'win32') {
        comando = 'explorer.exe'
    } else if (process.platform === 'darwin') {
        comando = 'open'
    } else {
        comando = 'xdg-open'
    }

    const navegador = spawn(comando, [caminho], { detached: true, stdio: 'ignore' })
    navegador.on('error', () => {
        console.log(`Não consegui abrir o navegador sozinho. Abra manualmente: ${caminho}`)
    })
    navegador.unref()

    return caminho
}