import { readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { compilar } from './compilador.js'

// registerHooks() substitui module.register(), deprecado no Node 25.9 (DEP0205).
// O load() é síncrono e devolve o JavaScript gerado em memória.

/**
 * Descobre o formato de módulo usado pelo Node para o arquivo, olhando o
 * package.json mais próximo. É o mesmo critério do `tsx`: sem `type: module`,
 * o arquivo roda como CommonJS (modo não estrito); com `type: module`, roda
 * como ESM (sempre estrito).
 *
 * @param {string} caminho Caminho absoluto do arquivo .bs.
 * @returns {'commonjs' | 'module'}
 */
function formatoDoModulo(caminho) {
    let diretorio = dirname(caminho)

    while (true) {
        const candidato = join(diretorio, 'package.json')

        try {
            const pacote = JSON.parse(readFileSync(candidato, 'utf8'))
            return pacote.type === 'module' ? 'module' : 'commonjs'
        } catch (erro) {
            if (erro.code !== 'ENOENT') throw erro
        }

        const pai = dirname(diretorio)
        if (pai === diretorio) return 'commonjs'
        diretorio = pai
    }
}

registerHooks({
    load(url, context, nextLoad) {
        const parsed = new URL(url)

        if (parsed.protocol !== 'file:' || !parsed.pathname.toLowerCase().endsWith('.bs')) {
            return nextLoad(url, context)
        }

        const caminho = fileURLToPath(parsed)

        return {
            format: formatoDoModulo(caminho),
            shortCircuit: true,
            source: compilar(caminho)
        }
    }
})
