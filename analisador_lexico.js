export const SyntaxKind = {
    EOF: 0,
    IDENTIFICADOR: 1,
    NUMERO: 2,
    TEXTO: 3,

    // Pontuações
    ABRE_PARENTESES: 10,
    FECHA_PARENTESES: 11,
    ABRE_CHAVES: 12,
    FECHA_CHAVES: 13,
    ABRE_COLCHETES: 14,
    FECHA_COLCHETES: 15,
    PONTO_VIRGULA: 16,
    VIRGULA: 17,

    // Operadores
    ATRIBUICAO: 20,
    SOMA: 21,
    SUBTRACAO: 22,
    MULTIPLICACAO: 23,
    DIVISAO: 24,
    MAIOR_QUE: 25,
    MENOR_QUE: 26,
    MAIOR_IGUAL: 27,
    MENOR_IGUAL: 28,
    IGUALDADE: 29,
    DIFERENTE: 30,
    OPERADOR_DESCONHECIDO: 31
}

/**
 * @typedef {Object} Posicao
 * @property {number} linha A linha em que o token começa (baseada em 1).
 * @property {number} coluna A coluna em que o token começa (baseada em 1).
 */

/**
 * @typedef {Object} Token
 * @property {number|string} tipo O tipo do token (SyntaxKind numérico ou string dinâmica).
 * @property {string|null} valor O valor textual.
 * @property {Posicao} posicao Informações de linha e coluna.
 */

/**
 * @typedef {Object} EspecificacaoLinguagem
 * @property {string[]} palavrasChave Lista de palavras reservadas da linguagem.
 */

/**
 * Analisador Léxico Dinâmico
 * @param {string} codigoFonte A string contendo o código-fonte.
 * @param {EspecificacaoLinguagem} especificacoes Configurações do vocabulário.
 * @returns {Token[]} Uma matriz de tokens identificados.
 */
export function analisadorLexico(codigoFonte, especificacoes) {
    const tokens = []
    const tamanho = codigoFonte.length

    let cursor = 0
    let linhaAtual = 1
    let colunaAtual = 1

    if (especificacoes.palavrasChave) {
        Object.assign(SyntaxKind, especificacoes.palavrasChave)
    }

    function avancar() {
        const code = codigoFonte.charCodeAt(cursor)
        cursor++
        if (code === 10) {
            linhaAtual++
            colunaAtual = 1
        } else {
            colunaAtual++
        }
    }

    const ehDigito = (code) => code >= 48 && code <= 57
    const ehLetraOuUnderscore = (code) =>
        (code >= 65 && code <= 90) || (code >= 97 && code <= 122) || (code === 95)

    while (cursor < tamanho) {
        const charCode = codigoFonte.charCodeAt(cursor)
        const linhaToken = linhaAtual
        const colunaToken = colunaAtual

        // 1. Ignorar espaços, tabulações e quebras de linha
        if (charCode === 32 || charCode === 9 || charCode === 10 || charCode === 13) {
            avancar()
            continue
        }

        // 2. Comentários (//)
        if (charCode === 47 && cursor + 1 < tamanho && codigoFonte.charCodeAt(cursor + 1) === 47) {
            avancar()
            avancar()
            while (cursor < tamanho && codigoFonte.charCodeAt(cursor) !== 10) {
                avancar()
            }
            continue
        }

        // 3. Pontuações Mapeadas
        const mapaPontuacoes = {
            40: SyntaxKind.ABRE_PARENTESES,
            41: SyntaxKind.FECHA_PARENTESES,
            123: SyntaxKind.ABRE_CHAVES,
            125: SyntaxKind.FECHA_CHAVES,
            91: SyntaxKind.ABRE_COLCHETES,
            93: SyntaxKind.FECHA_COLCHETES,
            59: SyntaxKind.PONTO_VIRGULA,
            44: SyntaxKind.VIRGULA
        }
        if (mapaPontuacoes[charCode]) {
            tokens.push({
                tipo: mapaPontuacoes[charCode],
                valor: String.fromCharCode(charCode),
                posicao: { linha: linhaToken, coluna: colunaToken }
            })
            avancar()
            continue
        }

        // 4. Strings
        if (charCode === 34) {
            const inicio = cursor
            avancar()

            while (cursor < tamanho && codigoFonte.charCodeAt(cursor) !== 34) {
                if (codigoFonte.charCodeAt(cursor) === 10) {
                    throw new Error(`Erro léxico na Linha ${linhaAtual}, Coluna ${colunaAtual}: Quebra de linha não permitida.`)
                }
                avancar()
            }

            if (cursor >= tamanho) {
                throw new Error(`Erro léxico na Linha ${linhaToken}, Coluna ${colunaToken}: String não fechada.`)
            }

            avancar()
            tokens.push({
                tipo: SyntaxKind.TEXTO,
                valor: codigoFonte.slice(inicio, cursor),
                posicao: { linha: linhaToken, coluna: colunaToken }
            })
            continue
        }

        // 5. Números
        if (ehDigito(charCode)) {
            const inicio = cursor

            while (cursor < tamanho && ehDigito(codigoFonte.charCodeAt(cursor))) {
                avancar()
            }

            if (cursor < tamanho && codigoFonte.charCodeAt(cursor) === 46) {
                avancar()
                while (cursor < tamanho && ehDigito(codigoFonte.charCodeAt(cursor))) {
                    avancar()
                }
            }

            tokens.push({
                tipo: SyntaxKind.NUMERO,
                valor: codigoFonte.slice(inicio, cursor),
                posicao: { linha: linhaToken, coluna: colunaToken }
            })
            continue
        }

        // 6. Operadores Matemáticos e Lógicos
        // 43 = + (Adição)
        // 45 = - (Subtração)
        // 42 = * (Multiplicação)
        // 47 = / (Divisão)
        // 61 = = (Atribuição / Igualdade)
        // 62 = > (Maior que)
        // 60 = < (Menor que)
        // 33 = ! (Negação / Diferente)
        // 38 = & (AND bit a bit)
        // 124 = | (OR bit a bit)
        const isOperator = (c) => c === 43 || c === 45 || c === 42 || c === 47 || c === 61 || c === 62 || c === 60 || c === 33 || c === 38 || c === 124
        if (isOperator(charCode)) {
            const inicio = cursor
            while (cursor < tamanho && isOperator(codigoFonte.charCodeAt(cursor))) {
                avancar()
            }

            const valorOp = codigoFonte.slice(inicio, cursor)
            const mapaOperadores = {
                '=': SyntaxKind.ATRIBUICAO,
                '+': SyntaxKind.SOMA,
                '-': SyntaxKind.SUBTRACAO,
                '*': SyntaxKind.MULTIPLICACAO,
                '/': SyntaxKind.DIVISAO,
                '>': SyntaxKind.MAIOR_QUE,
                '<': SyntaxKind.MENOR_QUE,
                '>=': SyntaxKind.MAIOR_IGUAL,
                '<=': SyntaxKind.MENOR_IGUAL,
                '==': SyntaxKind.IGUALDADE,
                '!=': SyntaxKind.DIFERENTE
            }

            tokens.push({
                tipo: mapaOperadores[valorOp] || SyntaxKind.OPERADOR_DESCONHECIDO,
                valor: valorOp,
                posicao: { linha: linhaToken, coluna: colunaToken }
            })
            continue
        }

        // 7. Identificadores e Palavras-Chave DINÂMICAS do JSON
        if (ehLetraOuUnderscore(charCode)) {
            const inicio = cursor

            while (cursor < tamanho && (ehLetraOuUnderscore(codigoFonte.charCodeAt(cursor)) || ehDigito(codigoFonte.charCodeAt(cursor)))) {
                avancar()
            }

            const valor = codigoFonte.slice(inicio, cursor)
            const tipo = SyntaxKind[valor] || SyntaxKind.IDENTIFICADOR

            tokens.push({
                tipo,
                valor,
                posicao: { linha: linhaToken, coluna: colunaToken }
            })
            continue
        }

        // 8. Tratamento de Erros
        throw new Error(`Erro léxico: Caractere inesperado "${codigoFonte[cursor]}" (ASCII: ${charCode}) na Linha ${linhaAtual}, Coluna ${colunaAtual}.`)
    }

    tokens.push({
        tipo: SyntaxKind.EOF,
        valor: null,
        posicao: { linha: linhaAtual, coluna: colunaAtual }
    })

    return tokens
}