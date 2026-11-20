import { registerHooks } from 'node:module'

import { load } from './loader.js'

// registerHooks() é o substituto de module.register(), deprecado no Node 25.9.
// Registrado via --import, ativa antes mesmo do entry point .bs ser carregado.
registerHooks({ load })
