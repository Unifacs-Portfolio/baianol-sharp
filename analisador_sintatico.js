import { SyntaxKind } from './analisador_lexico.js'    

/**
 * @typedef {Object} NoAST
 * @property {string} tipo O tipo do nó na Árvore Sintática Abstrata (AST).
 */

const NomesTokens = Object.fromEntries(
    Object.entries(SyntaxKind).map(([chave, valor]) => [valor, chave])
)

function nomeDoTipo(tipo) {
    return NomesTokens[tipo] || String(tipo)
}

/**
 * Analisador Sintático Descendente Recursivo (Gerador de AST)
 * @param {import('./analisador_lexico.js').Token[]} tokens Lista de tokens gerada pelo analisador léxico.
 * @returns {NoAST} A raiz "programa" da Árvore Sintática Abstrata (AST).
 */

export function analisadorSintatico(tokens) {
    let i = 0

    function tokenAtual() {
        return tokens[i]
    }

    // esperar() valida, avança o cursor e devolve o token consumido
    function esperar(tipo) {
        const token = tokenAtual()
        if (token === undefined || token.tipo === SyntaxKind.EOF) {
            const linha = token ? token.posicao.linha : 'EOF'
            throw new Error(
                `Erro sintático na Linha ${linha}: esperado ${nomeDoTipo(tipo)}, mas o programa terminou.`
            )
        }
        if (token.tipo !== tipo) {
            throw new Error(
                `Erro sintático na Linha ${token.posicao.linha}, Coluna ${token.posicao.coluna}: esperado ${nomeDoTipo(tipo)}, encontrado ${nomeDoTipo(token.tipo)} (${token.valor}).`
            )
        }
        i = i + 1
        return token
    }

    function comecaComando() {
        const token = tokenAtual()
        if (!token || token.tipo === SyntaxKind.EOF) return false
        return (
            token.tipo === SyntaxKind.meu_rei ||
            token.tipo === SyntaxKind.oxente ||
            token.tipo === SyntaxKind.tome ||
            token.tipo === SyntaxKind.bote ||
            token.tipo === SyntaxKind.pense ||
            token.tipo === SyntaxKind.se_ligue ||
            token.tipo === SyntaxKind.deu_ruim ||
            token.tipo === SyntaxKind.IDENTIFICADOR
        )
    }

    // Analisa um bloco delimitado por chaves: { ... }
    function bloco() {
        esperar(SyntaxKind.ABRE_CHAVES)
        const comandos = []
        while (comecaComando()) {
            comandos.push(comando())
        }
        esperar(SyntaxKind.FECHA_CHAVES)
        return comandos
    }

    // lista() junta os nós de comandos principais em um vetor
    function lista() {
        const comandos = []
        while (comecaComando()) {
            comandos.push(comando())
        }
        return comandos
    }

    // comando() reconhece a regra gramatical e devolve o nó da AST
    function comando() {
        const token = tokenAtual()

        // Declaração de Função: meu_rei nome(param1, param2) { ... }
        if (token.tipo === SyntaxKind.meu_rei) {
            esperar(SyntaxKind.meu_rei)
            const id = esperar(SyntaxKind.IDENTIFICADOR)
            esperar(SyntaxKind.ABRE_PARENTESES)

            const parametros = []
            if (tokenAtual().tipo !== SyntaxKind.FECHA_PARENTESES) {
                parametros.push(esperar(SyntaxKind.IDENTIFICADOR).valor)
                while (tokenAtual().tipo === SyntaxKind.VIRGULA) {
                    esperar(SyntaxKind.VIRGULA)
                    parametros.push(esperar(SyntaxKind.IDENTIFICADOR).valor)
                }
            }

            esperar(SyntaxKind.FECHA_PARENTESES)
            const corpo = bloco()

            return {
                tipo: 'declaracao_funcao',
                nome: id.valor,
                parametros,
                corpo
            }
        }

        // Estrutura Condicional: oxente (condicao) { ... } vixe { ... }
        if (token.tipo === SyntaxKind.oxente) {
            esperar(SyntaxKind.oxente)
            esperar(SyntaxKind.ABRE_PARENTESES)
            const condicao = expressao()
            esperar(SyntaxKind.FECHA_PARENTESES)

            const corpo = bloco()
            let senao = null

            if (tokenAtual().tipo === SyntaxKind.vixe) {
                esperar(SyntaxKind.vixe)
                if (tokenAtual().tipo === SyntaxKind.oxente) {
                    senao = [comando()]
                } else {
                    senao = bloco()
                }
            }

            return {
                tipo: 'condicional',
                condicao,
                corpo,
                senao
            }
        }

        // Retorno: tome expressao;
        if (token.tipo === SyntaxKind.tome) {
            esperar(SyntaxKind.tome)
            const valor = expressao()
            if (tokenAtual().tipo === SyntaxKind.PONTO_VIRGULA) {
                esperar(SyntaxKind.PONTO_VIRGULA)
            }
            return {
                tipo: 'retorno',
                valor
            }
        }

        // Declaração de Variável: bote identificador = expressao;
        if (token.tipo === SyntaxKind.bote) {
            esperar(SyntaxKind.bote)
            const id = esperar(SyntaxKind.IDENTIFICADOR)
            esperar(SyntaxKind.ATRIBUICAO)

            const valor = expressao()
            if (tokenAtual().tipo === SyntaxKind.PONTO_VIRGULA) {
                esperar(SyntaxKind.PONTO_VIRGULA)
            }

            return {
                tipo: 'declaracao_variavel',
                nome: id.valor,
                valor
            }
        }

        // Laço de Repetição: pense (condicao) { ... }
        if (token.tipo === SyntaxKind.pense) {
            esperar(SyntaxKind.pense)
            esperar(SyntaxKind.ABRE_PARENTESES)
            const condicao = expressao()
            esperar(SyntaxKind.FECHA_PARENTESES)
            const corpo = bloco()

            return {
                tipo: 'repeticao',
                condicao,
                corpo
            }
        }

        // Saída de Dados (Print): se_ligue(expressao);
        if (token.tipo === SyntaxKind.se_ligue) {
            esperar(SyntaxKind.se_ligue)
            esperar(SyntaxKind.ABRE_PARENTESES)
            const valor = expressao()
            esperar(SyntaxKind.FECHA_PARENTESES)
            if (tokenAtual().tipo === SyntaxKind.PONTO_VIRGULA) {
                esperar(SyntaxKind.PONTO_VIRGULA)
            }
            return {
                tipo: 'saida',
                valor
            }
        }

        // Erro / Exceção: deu_ruim expressao;
        if (token.tipo === SyntaxKind.deu_ruim) {
            esperar(SyntaxKind.deu_ruim)
            const mensagem = expressao()
            if (tokenAtual().tipo === SyntaxKind.PONTO_VIRGULA) {
                esperar(SyntaxKind.PONTO_VIRGULA)
            }
            return {
                tipo: 'erro',
                mensagem
            }
        }

        // Atribuição ou Chamada de Função iniciada por IDENTIFICADOR
        if (token.tipo === SyntaxKind.IDENTIFICADOR) {
            const id = esperar(SyntaxKind.IDENTIFICADOR)

            if (tokenAtual().tipo === SyntaxKind.ATRIBUICAO) {
                esperar(SyntaxKind.ATRIBUICAO)
                const valor = expressao()
                if (tokenAtual().tipo === SyntaxKind.PONTO_VIRGULA) {
                    esperar(SyntaxKind.PONTO_VIRGULA)
                }
                return {
                    tipo: 'atribuicao',
                    nome: id.valor,
                    valor
                }
            }

            if (tokenAtual().tipo === SyntaxKind.ABRE_PARENTESES) {
                const chamada = chamadaFuncao(id.valor)
                if (tokenAtual().tipo === SyntaxKind.PONTO_VIRGULA) {
                    esperar(SyntaxKind.PONTO_VIRGULA)
                }
                return chamada
            }

            throw new Error(
                `Erro sintático na Linha ${token.posicao.linha}, Coluna ${token.posicao.coluna}: esperado '=' ou '(' após identificador "${id.valor}".`
            )
        }

        throw new Error(
            `Erro sintático na Linha ${token.posicao.linha}, Coluna ${token.posicao.coluna}: comando inesperado ${nomeDoTipo(token.tipo)}.`
        )
    }

    function chamadaFuncao(nome) {
        esperar(SyntaxKind.ABRE_PARENTESES)
        const argumentos = []

        if (tokenAtual().tipo !== SyntaxKind.FECHA_PARENTESES) {
            argumentos.push(expressao())
            while (tokenAtual().tipo === SyntaxKind.VIRGULA) {
                esperar(SyntaxKind.VIRGULA)
                argumentos.push(expressao())
            }
        }

        esperar(SyntaxKind.FECHA_PARENTESES)
        return {
            tipo: 'chamada_funcao',
            nome,
            argumentos
        }
    }

    // ==========================================
    // Regras de Expressões || Operadores
    // ==========================================

    function expressao() {
        return comparacao()
    }

    function comparacao() {
        let esquerda = adicao()

        while (
            tokenAtual().tipo === SyntaxKind.MAIOR_QUE ||
            tokenAtual().tipo === SyntaxKind.MENOR_QUE ||
            tokenAtual().tipo === SyntaxKind.MAIOR_IGUAL ||
            tokenAtual().tipo === SyntaxKind.MENOR_IGUAL ||
            tokenAtual().tipo === SyntaxKind.IGUALDADE ||
            tokenAtual().tipo === SyntaxKind.DIFERENTE
        ) {
            const operador = esperar(tokenAtual().tipo)
            const direita = adicao()
            esquerda = {
                tipo: 'expressao_binaria',
                operador: operador.valor,
                esquerda,
                direita
            }
        }
        return esquerda
    }

    function adicao() {
        let esquerda = multiplicacao()

        while (
            tokenAtual().tipo === SyntaxKind.SOMA ||
            tokenAtual().tipo === SyntaxKind.SUBTRACAO
        ) {
            const operador = esperar(tokenAtual().tipo)
            const direita = multiplicacao()
            esquerda = {
                tipo: 'expressao_binaria',
                operador: operador.valor,
                esquerda,
                direita
            }
        }
        return esquerda
    }

    function multiplicacao() {
        let esquerda = primario()

        while (
            tokenAtual().tipo === SyntaxKind.MULTIPLICACAO ||
            tokenAtual().tipo === SyntaxKind.DIVISAO
        ) {
            const operador = esperar(tokenAtual().tipo)
            const direita = primario()
            esquerda = {
                tipo: 'expressao_binaria',
                operador: operador.valor,
                esquerda,
                direita
            }
        }
        return esquerda
    }

    function primario() {
        const token = tokenAtual()

        if (token.tipo === SyntaxKind.NUMERO) {
            const num = esperar(SyntaxKind.NUMERO)
            return {
                tipo: 'literal_numero',
                valor: Number(num.valor)
            }
        }

        if (token.tipo === SyntaxKind.TEXTO) {
            const texto = esperar(SyntaxKind.TEXTO)
            return {
                tipo: 'literal_texto',
                valor: texto.valor.slice(1, -1)
            }
        }

        if (token.tipo === SyntaxKind.IDENTIFICADOR) {
            const id = esperar(SyntaxKind.IDENTIFICADOR)
            if (tokenAtual().tipo === SyntaxKind.ABRE_PARENTESES) {
                return chamadaFuncao(id.valor)
            }
            return {
                tipo: 'identificador',
                nome: id.valor
            }
        }

        if (token.tipo === SyntaxKind.ABRE_PARENTESES) {
            esperar(SyntaxKind.ABRE_PARENTESES)
            const expr = expressao()
            esperar(SyntaxKind.FECHA_PARENTESES)
            return expr
        }

        throw new Error(
            `Erro sintático na Linha ${token.posicao.linha}, Coluna ${token.posicao.coluna}: expressão inesperada (${token.valor}).`
        )
    }

    // Raiz do programa e verificação de tokens restantes
    const comandos = lista()

    if (tokenAtual().tipo !== SyntaxKind.EOF) {
        const sobra = tokenAtual()
        throw new Error(
            `Erro sintático na Linha ${sobra.posicao.linha}, Coluna ${sobra.posicao.coluna}: token inesperado "${sobra.valor}" após o fim dos comandos.`
        )
    }
    return {
        tipo: 'programa',
        comandos
    }

}