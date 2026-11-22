/**
 * Transpilador Baianol -> JavaScript.
 *
 * CONTRATO (implementação pendente):
 *   gerarJS(ast) => string
 *
 *   - `ast` é a árvore devolvida por analisadorSintatico(tokens).
 *   - o retorno deve ser o código JavaScript correspondente ao programa.
 *
 * A CLI (bin/bsc.js e bin/bsx.js) já faz: leitura do .bs -> léxico -> sintático -> gerarJS.
 */
export function gerarJS(ast) {
    void ast
    throw new Error(
        'gerarJS() ainda não foi implementado. Implemente em Transpilador/gerador_js.js.'
    )
}
