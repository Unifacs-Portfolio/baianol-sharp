import { readFileSync } from 'node:fs'
import { extname, resolve } from 'node:path'

import { analisadorLexico } from '../Analisadores/analisador_lexico.js'
import { analisadorSintatico } from '../Analisadores/analisador_sintatico.js'
import { analisarSemantico } from '../Analisadores/analisador_semantico.js'
import { gerarJS } from '../Transpilador/gerador_js.js'

/**
 * Pipeline compartilhada por bsc e pelo loader:
 * fonte .bs -> tokens -> AST -> string de JavaScript.
 *
 * É síncrona porque os hooks de registerHooks() também são síncronos.
 */
export function compilar(caminhoEntrada) {
    const caminho = resolve(caminhoEntrada)

    if (extname(caminho).toLowerCase() !== '.bs') {
        throw new Error(`"${caminhoEntrada}" não é um arquivo .bs`)
    }

    const codigoFonte = readFileSync(caminho, 'utf8')
    const tokens = analisadorLexico(codigoFonte)
    const ast = analisadorSintatico(tokens)
    const astValidada = analisarSemantico(ast)

    return gerarJS(astValidada)
}
