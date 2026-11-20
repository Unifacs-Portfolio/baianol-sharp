import { readFile } from 'node:fs/promises'
import { extname, resolve } from 'node:path'

import { analisadorLexico } from '../Analisadores/analisador_lexico.js'
import { analisadorSintatico } from '../Analisadores/analisador_sintatico.js'
import { gerarJS } from '../Transpilador/gerador_js.js'

/**
 * Pipeline compartilhada por bsc, bsx e pelo loader:
 * fonte .bs -> tokens -> AST -> string de JavaScript.
 */
export async function compilar(caminhoEntrada) {
    const caminho = resolve(caminhoEntrada)

    if (extname(caminho).toLowerCase() !== '.bs') {
        throw new Error(`"${caminhoEntrada}" não é um arquivo .bs`)
    }

    const codigoFonte = await readFile(caminho, 'utf8')
    const tokens = analisadorLexico(codigoFonte)
    const ast = analisadorSintatico(tokens)

    return gerarJS(ast)
}
