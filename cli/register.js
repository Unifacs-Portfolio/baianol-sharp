import { registerHooks } from 'node:module'
import { fileURLToPath } from 'node:url'

import { compilar } from './compilador.js'

// registerHooks() substitui module.register(), deprecado no Node 25.9 (DEP0205).
// O load() é síncrono e devolve o JavaScript gerado em memória.
registerHooks({
    load(url, context, nextLoad) {
        const parsed = new URL(url)

        if (parsed.protocol !== 'file:' || !parsed.pathname.toLowerCase().endsWith('.bs')) {
            return nextLoad(url, context)
        }

        return {
            format: 'module',
            shortCircuit: true,
            source: compilar(fileURLToPath(parsed))
        }
    }
})
