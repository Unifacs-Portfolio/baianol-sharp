export const SyntaxKind = {
    EOF: 0,
    IDENTIFICADOR: 1,
    NUMERO: 2,
    TEXTO: 3,
    REGEX: 4,

    // Pontuações
    ABRE_PARENTESES: 10,
    FECHA_PARENTESES: 11,
    ABRE_CHAVES: 12,
    FECHA_CHAVES: 13,
    ABRE_COLCHETES: 14,
    FECHA_COLCHETES: 15,
    PONTO_VIRGULA: 16,
    VIRGULA: 17,
    PONTO: 18,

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
    OPERADOR_DESCONHECIDO: 31,
    MODULO: 32,
    IGUALDADE_ESTRITA: 33,
    DIFERENTE_ESTRITO: 34,
    E_LOGICO: 35,
    OU_LOGICO: 36
}

/**
 * Palavras reservadas do subdialeto Baianol (hardcoded).
 * Integradas de uma única vez ao vocabulário que o lexer já possui.
 */
const PALAVRAS_CHAVE = {
    pense: 100,      // const
    bote: 101,       // let
    meu_rei: 102,    // function
    oxente: 103,     // if
    vixe: 104,       // else
    tome: 105,       // return
    se_ligue: 106,   // try
    deu_ruim: 107,   // catch
    massa: 108,      // true
    paia: 109,       // false
    liso: 110,       // null
    namoral: 111,    // new
    criatura: 112,   // this
    leseira: 113,    // async
    perainda: 114,   // await
    bora: 115,       // continue
    friza: 116,      // break
    receba: 117,     // var
    adiante: 118,    // for
    paletada: 119    // while
}

Object.assign(SyntaxKind, PALAVRAS_CHAVE)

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
 * Analisador Léxico
 * @param {string} codigoFonte A string contendo o código-fonte.
 * @returns {Token[]} Uma matriz de tokens identificados.
 */
export function analisadorLexico(codigoFonte) {
    const tokens = []
    const tamanho = codigoFonte.length

    let cursor = 0
    let linhaAtual = 1
    let colunaAtual = 1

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
    const ehDigitoHex = (code) =>
        ehDigito(code) || (code >= 65 && code <= 70) || (code >= 97 && code <= 102)
    const ehLetraOuUnderscore = (code) =>
        (code >= 65 && code <= 90) || (code >= 97 && code <= 122) || (code === 95)
    const ehQuebraLinha = (code) => code === 10 || code === 13

    function erro(mensagem, linha = linhaAtual, coluna = colunaAtual) {
        throw new Error(`Erro léxico na Linha ${linha}, Coluna ${coluna}: ${mensagem}.`)
    }

    // Ordenados do maior para o menor para casar primeiro ===, !==, &&, etc.
    const OPERADORES = [
        ['===', SyntaxKind.IGUALDADE_ESTRITA],
        ['!==', SyntaxKind.DIFERENTE_ESTRITO],
        ['==', SyntaxKind.IGUALDADE],
        ['!=', SyntaxKind.DIFERENTE],
        ['<=', SyntaxKind.MENOR_IGUAL],
        ['>=', SyntaxKind.MAIOR_IGUAL],
        ['&&', SyntaxKind.E_LOGICO],
        ['||', SyntaxKind.OU_LOGICO],
        ['=', SyntaxKind.ATRIBUICAO],
        ['+', SyntaxKind.SOMA],
        ['-', SyntaxKind.SUBTRACAO],
        ['*', SyntaxKind.MULTIPLICACAO],
        ['/', SyntaxKind.DIVISAO],
        ['%', SyntaxKind.MODULO],
        ['<', SyntaxKind.MENOR_QUE],
        ['>', SyntaxKind.MAIOR_QUE]
    ]

    // Uma barra inicia regex quando o token anterior não pode terminar uma expressão.
    function podeSerRegex() {
        if (tokens.length === 0) return true
        const anterior = tokens[tokens.length - 1].tipo
        return [
            SyntaxKind.ATRIBUICAO, SyntaxKind.SOMA, SyntaxKind.SUBTRACAO,
            SyntaxKind.MULTIPLICACAO, SyntaxKind.DIVISAO, SyntaxKind.MODULO,
            SyntaxKind.MAIOR_QUE, SyntaxKind.MENOR_QUE,
            SyntaxKind.MAIOR_IGUAL, SyntaxKind.MENOR_IGUAL,
            SyntaxKind.IGUALDADE, SyntaxKind.DIFERENTE,
            SyntaxKind.IGUALDADE_ESTRITA, SyntaxKind.DIFERENTE_ESTRITO,
            SyntaxKind.E_LOGICO, SyntaxKind.OU_LOGICO,
            SyntaxKind.ABRE_PARENTESES, SyntaxKind.ABRE_CHAVES,
            SyntaxKind.ABRE_COLCHETES, SyntaxKind.VIRGULA,
            SyntaxKind.PONTO_VIRGULA, SyntaxKind.PONTO,
            SyntaxKind.tome, SyntaxKind.deu_ruim
        ].includes(anterior)
    }

    while (cursor < tamanho) {
        const charCode = codigoFonte.charCodeAt(cursor)
        const linhaToken = linhaAtual
        const colunaToken = colunaAtual

        // 1. Ignorar espaços, tabulações e quebras de linha
        if (charCode === 32 || charCode === 9 || charCode === 10 || charCode === 13) {
            avancar()
            continue
        }

        // 2. Comentários (// e /* */)
        if (charCode === 47 && codigoFonte.charCodeAt(cursor + 1) === 47) {
            avancar()
            avancar()
            while (cursor < tamanho && codigoFonte.charCodeAt(cursor) !== 10) {
                avancar()
            }
            continue
        }

        if (charCode === 47 && codigoFonte.charCodeAt(cursor + 1) === 42) {
            avancar()
            avancar()
            while (
                cursor < tamanho &&
                !(codigoFonte.charCodeAt(cursor) === 42 && codigoFonte.charCodeAt(cursor + 1) === 47)
            ) {
                avancar()
            }
            if (cursor >= tamanho) erro('Comentário de bloco não fechado', linhaToken, colunaToken)
            avancar()
            avancar()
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
            44: SyntaxKind.VIRGULA,
            46: SyntaxKind.PONTO
        }
        // ".5" é número; qualquer outro "." é acesso a membro.
        const pontoDecimal = charCode === 46 && ehDigito(codigoFonte.charCodeAt(cursor + 1))
        if (mapaPontuacoes[charCode] && !pontoDecimal) {
            tokens.push({
                tipo: mapaPontuacoes[charCode],
                valor: String.fromCharCode(charCode),
                posicao: { linha: linhaToken, coluna: colunaToken }
            })
            avancar()
            continue
        }

        // 4. Strings ('...' e "...", com escapes)
        if (charCode === 34 || charCode === 39) {
            const aspas = charCode
            const inicio = cursor
            avancar()

            while (cursor < tamanho && codigoFonte.charCodeAt(cursor) !== aspas) {
                const atual = codigoFonte.charCodeAt(cursor)
                if (ehQuebraLinha(atual)) erro('Quebra de linha não permitida na string', linhaToken, colunaToken)

                if (atual === 92) { // barra invertida escapa o próximo caractere
                    avancar()
                    if (cursor >= tamanho || ehQuebraLinha(codigoFonte.charCodeAt(cursor))) {
                        erro('Quebra de linha não permitida na string', linhaToken, colunaToken)
                    }
                }
                avancar()
            }

            if (cursor >= tamanho) erro('String não fechada', linhaToken, colunaToken)

            avancar()
            tokens.push({
                tipo: SyntaxKind.TEXTO,
                valor: codigoFonte.slice(inicio, cursor),
                posicao: { linha: linhaToken, coluna: colunaToken }
            })
            continue
        }

        // 5. Números (decimais, decimais iniciados por ponto e hexadecimais)
        if (ehDigito(charCode) || pontoDecimal) {
            const inicio = cursor

            if (charCode === 48 && (codigoFonte.charCodeAt(cursor + 1) === 120 || codigoFonte.charCodeAt(cursor + 1) === 88)) {
                avancar() // 0
                avancar() // x ou X

                if (!ehDigitoHex(codigoFonte.charCodeAt(cursor))) {
                    erro('Literal hexadecimal sem dígitos', linhaToken, colunaToken)
                }
                while (cursor < tamanho && ehDigitoHex(codigoFonte.charCodeAt(cursor))) {
                    avancar()
                }
                if (cursor < tamanho && ehLetraOuUnderscore(codigoFonte.charCodeAt(cursor))) {
                    erro('Literal hexadecimal inválido', linhaToken, colunaToken)
                }
            } else {
                if (charCode === 46) {
                    avancar()
                    while (cursor < tamanho && ehDigito(codigoFonte.charCodeAt(cursor))) {
                        avancar()
                    }
                } else {
                    while (cursor < tamanho && ehDigito(codigoFonte.charCodeAt(cursor))) {
                        avancar()
                    }
                    if (cursor < tamanho && codigoFonte.charCodeAt(cursor) === 46) {
                        avancar()
                        while (cursor < tamanho && ehDigito(codigoFonte.charCodeAt(cursor))) {
                            avancar()
                        }
                    }
                }
            }

            tokens.push({
                tipo: SyntaxKind.NUMERO,
                valor: codigoFonte.slice(inicio, cursor),
                posicao: { linha: linhaToken, coluna: colunaToken }
            })
            continue
        }

        // 6. Expressão regular literal (<REGULAR_EXPRESSION_LITERAL>)
        if (charCode === 47 && podeSerRegex()) {
            const inicio = cursor
            avancar()
            let dentroClasse = false
            let fechada = false

            while (cursor < tamanho) {
                const atual = codigoFonte.charCodeAt(cursor)
                if (ehQuebraLinha(atual)) break

                if (atual === 92) { // escapa o próximo caractere
                    avancar()
                    if (cursor >= tamanho || ehQuebraLinha(codigoFonte.charCodeAt(cursor))) break
                } else if (atual === 91) {
                    dentroClasse = true
                } else if (atual === 93) {
                    dentroClasse = false
                } else if (atual === 47 && !dentroClasse) {
                    fechada = true
                    break
                }
                avancar()
            }

            if (!fechada) erro('Expressão regular não fechada', linhaToken, colunaToken)
            avancar() // barra final

            while (cursor < tamanho && ehLetraOuUnderscore(codigoFonte.charCodeAt(cursor))) {
                avancar() // flags: g, i, m, ...
            }

            tokens.push({
                tipo: SyntaxKind.REGEX,
                valor: codigoFonte.slice(inicio, cursor),
                posicao: { linha: linhaToken, coluna: colunaToken }
            })
            continue
        }

        // 7. Operadores (casamento pelo maior prefixo possível)
        const operador = OPERADORES.find(([texto]) => codigoFonte.startsWith(texto, cursor))
        if (operador) {
            const [valorOp, tipo] = operador
            for (let i = 0; i < valorOp.length; i++) avancar()

            tokens.push({
                tipo,
                valor: valorOp,
                posicao: { linha: linhaToken, coluna: colunaToken }
            })
            continue
        }

        // 8. Identificadores e Palavras-Chave (hardcoded)
        if (ehLetraOuUnderscore(charCode)) {
            const inicio = cursor

            while (cursor < tamanho && (ehLetraOuUnderscore(codigoFonte.charCodeAt(cursor)) || ehDigito(codigoFonte.charCodeAt(cursor)))) {
                avancar()
            }

            const valor = codigoFonte.slice(inicio, cursor)
            // Apenas palavras-chave da linguagem viram tokens reservados.
            // Consultar SyntaxKind diretamente faria nomes como PONTO, NUMERO
            // ou EOF serem classificados como tokens em vez de identificadores.
            const tipo = PALAVRAS_CHAVE[valor] ?? SyntaxKind.IDENTIFICADOR

            tokens.push({
                tipo,
                valor,
                posicao: { linha: linhaToken, coluna: colunaToken }
            })
            continue
        }

        // 9. Tratamento de Erros
        throw new Error(`Erro léxico: Caractere inesperado "${codigoFonte[cursor]}" (ASCII: ${charCode}) na Linha ${linhaAtual}, Coluna ${colunaAtual}.`)
    }

    tokens.push({
        tipo: SyntaxKind.EOF,
        valor: null,
        posicao: { linha: linhaAtual, coluna: colunaAtual }
    })

    return tokens
}