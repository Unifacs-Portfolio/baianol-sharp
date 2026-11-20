import { fileURLToPath } from 'node:url'

import { compilar } from './compilador.js'

/**
 * Hook de carregamento do Node: transforma arquivos .bs em JavaScript em memória.
 * É o equivalente ao que o tsx faz com TypeScript via esbuild.
 */
export async function load(url, context, nextLoad) {
    const parsed = new URL(url)

    if (parsed.protocol !== 'file:' || !parsed.pathname.toLowerCase().endsWith('.bs')) {
        return nextLoad(url, context)
    }

    const source = await compilar(fileURLToPath(parsed))

    return { format: 'module', shortCircuit: true, source }
}
