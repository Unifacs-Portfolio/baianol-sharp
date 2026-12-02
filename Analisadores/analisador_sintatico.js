import { SyntaxKind } from './analisador_lexico.js'

/**
 * @typedef {Object} NoAST
 * @property {string} tipo O tipo do nó na Árvore Sintática Abstrata (AST).
 * @property {import('./analisador_lexico.js').Posicao} [posicao] Linha e coluna do token inicial do nó.
 */

const NomesTokens = Object.fromEntries(
    Object.entries(SyntaxKind).map(([chave, valor]) => [valor, chave])
)

function nomeDoTipo(tipo) {
    return NomesTokens[tipo] || String(tipo)
}

/**
 * @param {string} bruto Conteúdo interno da string (sem as aspas externas).
 * @returns {string} Texto com escapes interpretados.
 */
function desescaparTexto(bruto) {
    let resultado = ''

    for (let k = 0; k < bruto.length; k++) {
        const ch = bruto[k]
        if (ch === '\\' && k + 1 < bruto.length) {
            k++
            const prox = bruto[k]
            switch (prox) {
                case 'n': resultado += '\n'; break
                case 'r': resultado += '\r'; break
                case 't': resultado += '\t'; break
                case 'b': resultado += '\b'; break
                case 'f': resultado += '\f'; break
                case 'v': resultado += '\v'; break
                case '0': resultado += '\0'; break
                case '\\': resultado += '\\'; break
                case "'": resultado += "'"; break
                case '"': resultado += '"'; break
                default: resultado += prox; break
            }
        } else {
            resultado += ch
        }
    }

    return resultado
}

/**
 * @param {import('./analisador_lexico.js').Token[]} tokens Lista de tokens gerada pelo analisador léxico.
 * @returns {NoAST} A Árvore Sintática Abstrata (AST).
 */
export function analisadorSintatico(tokens) {
    let i = 0

    function tokenAtual() {
        return tokens[i]
    }

    function olhar(deslocamento = 0) {
        return tokens[i + deslocamento]
    }

    function tipoEm(deslocamento = 0) {
        const token = olhar(deslocamento)
        return token ? token.tipo : SyntaxKind.EOF
    }

    // Retorna o deslocamento imediatamente após o ")" correspondente ao "(" em deslocamentoAbre
    function indiceAposParenteses(deslocamentoAbre) {
        let profundidade = 0
        let k = deslocamentoAbre

        while (tipoEm(k) !== SyntaxKind.EOF) {
            if (tipoEm(k) === SyntaxKind.ABRE_PARENTESES) {
                profundidade++
            } else if (tipoEm(k) === SyntaxKind.FECHA_PARENTESES) {
                profundidade--
                if (profundidade === 0) return k + 1
            }
            k++
        }

        return -1
    }

    // Retorna o deslocamento imediatamente após o "]" correspondente ao "[" em deslocamentoAbre
    function indiceAposColchetes(deslocamentoAbre) {
        let profundidade = 0
        let k = deslocamentoAbre

        while (tipoEm(k) !== SyntaxKind.EOF) {
            if (tipoEm(k) === SyntaxKind.ABRE_COLCHETES) {
                profundidade++
            } else if (tipoEm(k) === SyntaxKind.FECHA_COLCHETES) {
                profundidade--
                if (profundidade === 0) return k + 1
            }
            k++
        }

        return -1
    }

    // Avança por acessos encadeados do tipo matriz[i][j]
    function indiceAposColchetesEncadeados(deslocamentoAbre) {
        let k = deslocamentoAbre
        while (tipoEm(k) === SyntaxKind.ABRE_COLCHETES) {
            k = indiceAposColchetes(k)
            if (k === -1) return -1
        }
        return k
    }

    function verificarOperadorDesconhecido(token = tokenAtual()) {
        if (token && token.tipo === SyntaxKind.OPERADOR_DESCONHECIDO) {
            throw new Error(
                `Erro sintático na Linha ${token.posicao.linha}, Coluna ${token.posicao.coluna}: operador desconhecido "${token.valor}".`
            )
        }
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
        verificarOperadorDesconhecido(token)
        if (token.tipo !== tipo) {
            throw new Error(
                `Erro sintático na Linha ${token.posicao.linha}, Coluna ${token.posicao.coluna}: esperado ${nomeDoTipo(tipo)}, encontrado ${nomeDoTipo(token.tipo)} (${token.valor}).`
            )
        }
        i = i + 1
        return token
    }

    // ==========================================
    // Verificadores de Início de Regra (FIRST)
    // ==========================================

    function comecaLiteral(tipo = tipoEm(0)) {
        return (
            tipo === SyntaxKind.NUMERO ||
            tipo === SyntaxKind.TEXTO ||
            tipo === SyntaxKind.massa ||
            tipo === SyntaxKind.paia ||
            tipo === SyntaxKind.liso ||
            tipo === SyntaxKind.REGEX
        )
    }

    function comecaDeclaracaoVariavel(tipo = tipoEm(0)) {
        return (
            tipo === SyntaxKind.receba ||
            tipo === SyntaxKind.bote ||
            tipo === SyntaxKind.pense
        )
    }

    function comecaExpressao(tipo = tipoEm(0)) {
        return (
            tipo === SyntaxKind.criatura ||
            tipo === SyntaxKind.IDENTIFICADOR ||
            tipo === SyntaxKind.ABRE_PARENTESES ||
            tipo === SyntaxKind.ABRE_COLCHETES ||
            tipo === SyntaxKind.namoral ||
            tipo === SyntaxKind.perainda ||
            tipo === SyntaxKind.SOMA ||
            tipo === SyntaxKind.SUBTRACAO ||
            comecaLiteral(tipo)
        )
    }

    function comecaStatement() {
        const tipo = tipoEm(0)
        return (
            tipo === SyntaxKind.ABRE_CHAVES ||
            comecaDeclaracaoVariavel(tipo) ||
            tipo === SyntaxKind.PONTO_VIRGULA ||
            tipo === SyntaxKind.oxente ||
            tipo === SyntaxKind.paletada ||
            tipo === SyntaxKind.adiante ||
            tipo === SyntaxKind.se_ligue ||
            tipo === SyntaxKind.bora ||
            tipo === SyntaxKind.friza ||
            tipo === SyntaxKind.tome ||
            tipo === SyntaxKind.perainda ||
            tipo === SyntaxKind.criatura ||
            tipo === SyntaxKind.IDENTIFICADOR
        )
    }

    function comecaDeclaracaoFuncao() {
        return (
            tipoEm(0) === SyntaxKind.meu_rei ||
            (tipoEm(0) === SyntaxKind.leseira && tipoEm(1) === SyntaxKind.meu_rei)
        )
    }

    function comecaSourceElement() {
        return comecaDeclaracaoFuncao() || comecaStatement()
    }

    // ==========================================
    // Program & Function Definition
    // ==========================================

    // Program ::= ( SourceElements )? <EOF>
    function program() {
        const tokenInicio = tokenAtual()
        const elementos = comecaSourceElement() ? sourceElements() : []

        verificarOperadorDesconhecido()

        if (tipoEm(0) !== SyntaxKind.EOF) {
            const sobra = tokenAtual()
            throw new Error(
                `Erro sintático na Linha ${sobra.posicao.linha}, Coluna ${sobra.posicao.coluna}: token inesperado "${sobra.valor}" após o fim do programa.`
            )
        }

        return {
            tipo: 'programa',
            comandos: elementos,
            posicao: tokenInicio ? tokenInicio.posicao : { linha: 1, coluna: 1 }
        }
    }

    // SourceElements ::= ( SourceElement )+
    function sourceElements() {
        const elementos = []
        elementos.push(sourceElement())
        while (comecaSourceElement()) {
            elementos.push(sourceElement())
        }
        return elementos
    }

    // SourceElement ::= FunctionDeclaration | Statement
    function sourceElement() {
        if (comecaDeclaracaoFuncao()) {
            return functionDeclaration()
        }
        return statement()
    }

    // FunctionDeclaration ::= ( "leseira" )? "meu_rei" Identifier "(" ( FormalParameterList )? ")" FunctionBody
    function functionDeclaration() {
        const tokenInicio = tokenAtual()
        let assincrona = false

        if (tipoEm(0) === SyntaxKind.leseira) {
            esperar(SyntaxKind.leseira)
            assincrona = true
        }

        esperar(SyntaxKind.meu_rei)
        const tokenNome = esperar(SyntaxKind.IDENTIFICADOR)
        esperar(SyntaxKind.ABRE_PARENTESES)

        const parametros = tipoEm(0) !== SyntaxKind.FECHA_PARENTESES
            ? formalParameterList()
            : []

        esperar(SyntaxKind.FECHA_PARENTESES)
        const { corpo, retorno } = functionBody()

        return {
            tipo: 'declaracao_funcao',
            assincrona,
            nome: tokenNome.valor,
            parametros,
            corpo,
            retorno,
            posicao: tokenInicio.posicao
        }
    }

    // FormalParameterList ::= Identifier ( "," Identifier )*
    function formalParameterList() {
        const parametros = [esperar(SyntaxKind.IDENTIFICADOR).valor]
        while (tipoEm(0) === SyntaxKind.VIRGULA) {
            esperar(SyntaxKind.VIRGULA)
            parametros.push(esperar(SyntaxKind.IDENTIFICADOR).valor)
        }
        return parametros
    }

    // FunctionBody ::= "{" ( Statements )? ( ReturnStatement )? "}"
    function functionBody() {
        esperar(SyntaxKind.ABRE_CHAVES)
        const corpo = []
        while (comecaStatement() && tipoEm(0) !== SyntaxKind.tome) {
            corpo.push(statement())
        }
        const retorno = tipoEm(0) === SyntaxKind.tome ? returnStatement() : null
        esperar(SyntaxKind.FECHA_CHAVES)
        return { corpo, retorno }
    }

    // ==========================================
    // Statements
    // ==========================================

    function statement() {
        const token = tokenAtual()
        verificarOperadorDesconhecido(token)

        if (token.tipo === SyntaxKind.ABRE_CHAVES) return block()
        if (comecaDeclaracaoVariavel(token.tipo)) return variableStatement(true)
        if (token.tipo === SyntaxKind.PONTO_VIRGULA) return emptyStatement()
        if (token.tipo === SyntaxKind.oxente) return ifStatement()
        if (token.tipo === SyntaxKind.paletada) return iterationStatement()
        if (token.tipo === SyntaxKind.adiante) return forStatement()
        if (token.tipo === SyntaxKind.se_ligue) return tryStatement()
        if (token.tipo === SyntaxKind.bora) return continueStatement()
        if (token.tipo === SyntaxKind.friza) return breakStatement()
        if (token.tipo === SyntaxKind.tome) return returnStatement()
        if (token.tipo === SyntaxKind.perainda) return expressionStatement()

        // Comandos iniciados por "criatura" (this)
        if (token.tipo === SyntaxKind.criatura) {
            if (
                tipoEm(1) === SyntaxKind.PONTO &&
                tipoEm(2) === SyntaxKind.IDENTIFICADOR &&
                tipoEm(3) === SyntaxKind.ATRIBUICAO
            ) {
                return updateStatement()
            }
            if (tipoEm(1) === SyntaxKind.ABRE_COLCHETES) {
                const apos = indiceAposColchetesEncadeados(1)
                if (apos !== -1 && tipoEm(apos) === SyntaxKind.ATRIBUICAO) {
                    return indexUpdateStatement(true)
                }
            }
            return expressionStatement()
        }

        // Comandos iniciados por Identifier
        if (token.tipo === SyntaxKind.IDENTIFICADOR) {
            // IndexUpdateStatement: arr[i] = expr; ou matriz[i][j] = expr;
            if (tipoEm(1) === SyntaxKind.ABRE_COLCHETES) {
                const apos = indiceAposColchetesEncadeados(1)
                if (apos !== -1 && tipoEm(apos) === SyntaxKind.ATRIBUICAO) {
                    return indexUpdateStatement(true)
                }
                return expressionStatement()
            }

            // UpdateStatement: Identifier "." Identifier "=" Expression ";"
            if (
                tipoEm(1) === SyntaxKind.PONTO &&
                tipoEm(2) === SyntaxKind.IDENTIFICADOR &&
                tipoEm(3) === SyntaxKind.ATRIBUICAO
            ) {
                return updateStatement()
            }

            if (tipoEm(1) === SyntaxKind.ATRIBUICAO) {
                const rhsTipo = tipoEm(2)

                // AllocationStatement ::= Identifier "=" "namoral" Identifier Arguments ";"
                if (
                    rhsTipo === SyntaxKind.namoral &&
                    tipoEm(3) === SyntaxKind.IDENTIFICADOR &&
                    tipoEm(4) === SyntaxKind.ABRE_PARENTESES
                ) {
                    const apos = indiceAposParenteses(4)
                    if (apos !== -1 && tipoEm(apos) === SyntaxKind.PONTO_VIRGULA) {
                        return allocationStatement()
                    }
                }

                // SelectionStatement / MethodCallStatement
                if (
                    (rhsTipo === SyntaxKind.criatura || rhsTipo === SyntaxKind.IDENTIFICADOR) &&
                    tipoEm(3) === SyntaxKind.PONTO &&
                    tipoEm(4) === SyntaxKind.IDENTIFICADOR
                ) {
                    if (tipoEm(5) === SyntaxKind.PONTO_VIRGULA) {
                        return selectionStatement()
                    }
                    if (tipoEm(5) === SyntaxKind.ABRE_PARENTESES) {
                        const apos = indiceAposParenteses(5)
                        if (apos !== -1 && tipoEm(apos) === SyntaxKind.PONTO_VIRGULA) {
                            return methodCallStatement()
                        }
                    }
                }

                // FunctionCallStatement ::= Identifier "=" Identifier Arguments ";"
                if (
                    rhsTipo === SyntaxKind.IDENTIFICADOR &&
                    tipoEm(3) === SyntaxKind.ABRE_PARENTESES
                ) {
                    const apos = indiceAposParenteses(3)
                    if (apos !== -1 && tipoEm(apos) === SyntaxKind.PONTO_VIRGULA) {
                        return functionCallStatement()
                    }
                }

                // AssignmentStatement ::= Identifier "=" Expression ";"
                return assignmentStatement()
            }

            // Chamada de função ou método avulsa (ex.: console.log("oi"); ou iniciarCLI();)
            if (tipoEm(1) === SyntaxKind.ABRE_PARENTESES || tipoEm(1) === SyntaxKind.PONTO) {
                return expressionStatement()
            }

            throw new Error(
                `Erro sintático na Linha ${token.posicao.linha}, Coluna ${token.posicao.coluna}: esperado "=", ".", "[" ou "(" após identificador "${token.valor}".`
            )
        }

        throw new Error(
            `Erro sintático na Linha ${token.posicao.linha}, Coluna ${token.posicao.coluna}: comando inesperado ${nomeDoTipo(token.tipo)} (${token.valor}).`
        )
    }

    // ExpressionStatement ::= Expression ( ";" )?
    function expressionStatement() {
        const expr = expression()
        if (tipoEm(0) === SyntaxKind.PONTO_VIRGULA) {
            esperar(SyntaxKind.PONTO_VIRGULA)
        }
        return {
            tipo: 'comando_expressao',
            expressao: expr,
            posicao: expr.posicao
        }
    }

    // SelectionStatement ::= Identifier "=" ReceiverExpression "." Identifier ";"
    function selectionStatement() {
        const tokenDestino = esperar(SyntaxKind.IDENTIFICADOR)
        esperar(SyntaxKind.ATRIBUICAO)
        const receptor = receiverExpression()
        esperar(SyntaxKind.PONTO)
        const propriedade = esperar(SyntaxKind.IDENTIFICADOR).valor
        esperar(SyntaxKind.PONTO_VIRGULA)

        return {
            tipo: 'selecao',
            destino: tokenDestino.valor,
            receptor,
            propriedade,
            posicao: tokenDestino.posicao
        }
    }

    // UpdateStatement ::= ReceiverExpression "." Identifier "=" Expression ";"
    function updateStatement() {
        const receptor = receiverExpression()
        esperar(SyntaxKind.PONTO)
        const propriedade = esperar(SyntaxKind.IDENTIFICADOR).valor
        esperar(SyntaxKind.ATRIBUICAO)
        const valor = expression()
        esperar(SyntaxKind.PONTO_VIRGULA)

        return {
            tipo: 'atualizacao',
            receptor,
            propriedade,
            valor,
            posicao: receptor.posicao
        }
    }

    // IndexUpdateStatement ::= ReceiverExpression ( "[" Expression "]" )+ "=" Expression ( ";" )?
    function indexUpdateStatement(exigirPontoVirgula = true) {
        let objeto = receiverExpression()
        esperar(SyntaxKind.ABRE_COLCHETES)
        let indice = expression()
        esperar(SyntaxKind.FECHA_COLCHETES)

        while (tipoEm(0) === SyntaxKind.ABRE_COLCHETES) {
            objeto = {
                tipo: 'acesso_indice',
                objeto,
                indice,
                posicao: objeto.posicao
            }
            esperar(SyntaxKind.ABRE_COLCHETES)
            indice = expression()
            esperar(SyntaxKind.FECHA_COLCHETES)
        }

        esperar(SyntaxKind.ATRIBUICAO)
        const valor = expression()
        if (exigirPontoVirgula) {
            esperar(SyntaxKind.PONTO_VIRGULA)
        }

        return {
            tipo: 'atualizacao_indice',
            objeto,
            indice,
            valor,
            posicao: objeto.posicao
        }
    }

    // MethodCallStatement ::= Identifier "=" ReceiverExpression "." Identifier Arguments ";"
    function methodCallStatement() {
        const tokenDestino = esperar(SyntaxKind.IDENTIFICADOR)
        esperar(SyntaxKind.ATRIBUICAO)
        const receptor = receiverExpression()
        esperar(SyntaxKind.PONTO)
        const metodo = esperar(SyntaxKind.IDENTIFICADOR).valor
        const argumentos = parseArguments()
        esperar(SyntaxKind.PONTO_VIRGULA)

        return {
            tipo: 'chamada_metodo',
            destino: tokenDestino.valor,
            receptor,
            metodo,
            argumentos,
            posicao: tokenDestino.posicao
        }
    }

    // FunctionCallStatement ::= Identifier "=" Identifier Arguments ";"
    function functionCallStatement() {
        const tokenDestino = esperar(SyntaxKind.IDENTIFICADOR)
        esperar(SyntaxKind.ATRIBUICAO)
        const tokenFuncao = esperar(SyntaxKind.IDENTIFICADOR)
        const argumentos = parseArguments()
        esperar(SyntaxKind.PONTO_VIRGULA)

        return {
            tipo: 'chamada_funcao',
            destino: tokenDestino.valor,
            funcao: tokenFuncao.valor,
            posicaoFuncao: tokenFuncao.posicao,
            argumentos,
            posicao: tokenDestino.posicao
        }
    }

    // AllocationStatement ::= Identifier "=" "namoral" Identifier Arguments ";"
    function allocationStatement() {
        const tokenDestino = esperar(SyntaxKind.IDENTIFICADOR)
        esperar(SyntaxKind.ATRIBUICAO)
        esperar(SyntaxKind.namoral)
        const tokenConstrutor = esperar(SyntaxKind.IDENTIFICADOR)
        const argumentos = parseArguments()
        esperar(SyntaxKind.PONTO_VIRGULA)

        return {
            tipo: 'alocacao',
            destino: tokenDestino.valor,
            construtor: tokenConstrutor.valor,
            posicaoConstrutor: tokenConstrutor.posicao,
            argumentos,
            posicao: tokenDestino.posicao
        }
    }

    // AssignmentStatement ::= Identifier "=" Expression ";"
    function assignmentStatement() {
        const tokenDestino = esperar(SyntaxKind.IDENTIFICADOR)
        esperar(SyntaxKind.ATRIBUICAO)
        const valor = expression()
        esperar(SyntaxKind.PONTO_VIRGULA)

        return {
            tipo: 'atribuicao',
            destino: tokenDestino.valor,
            valor,
            posicao: tokenDestino.posicao
        }
    }

    // ReceiverExpression ::= "criatura" | Identifier
    function receiverExpression() {
        if (tipoEm(0) === SyntaxKind.criatura) {
            const token = esperar(SyntaxKind.criatura)
            return { tipo: 'este', posicao: token.posicao }
        }
        const id = esperar(SyntaxKind.IDENTIFICADOR)
        return { tipo: 'identificador', nome: id.valor, posicao: id.posicao }
    }

    // Block ::= "{" ( StatementList )? "}"
    function block() {
        const tokenAbre = esperar(SyntaxKind.ABRE_CHAVES)
        const comandos = comecaStatement() ? statementList() : []
        esperar(SyntaxKind.FECHA_CHAVES)
        return {
            tipo: 'bloco',
            comandos,
            posicao: tokenAbre.posicao
        }
    }

    // StatementList ::= ( Statement )+
    function statementList() {
        const lista = []
        lista.push(statement())
        while (comecaStatement()) {
            lista.push(statement())
        }
        return lista
    }

    // VariableStatement ::= ( "receba" | "bote" | "pense" ) VariableDeclarationList ( ";" )?
    function variableStatement(consumirPontoVirgula = true) {
        const mapaModificadores = {
            [SyntaxKind.receba]: { modificador: 'var', palavraChave: 'receba' },
            [SyntaxKind.bote]: { modificador: 'let', palavraChave: 'bote' },
            [SyntaxKind.pense]: { modificador: 'const', palavraChave: 'pense' }
        }

        const tokenDecl = esperar(tipoEm(0))
        const { modificador, palavraChave } = mapaModificadores[tokenDecl.tipo]
        const declaracoes = variableDeclarationList(modificador)

        if (consumirPontoVirgula && tipoEm(0) === SyntaxKind.PONTO_VIRGULA) {
            esperar(SyntaxKind.PONTO_VIRGULA)
        }

        return {
            tipo: 'declaracao_variavel',
            modificador,
            palavraChave,
            nomes: declaracoes.map((d) => d.nome),
            declaracoes,
            posicao: tokenDecl.posicao
        }
    }

    // VariableDeclarationList ::= Identifier ( "=" Expression )? ( "," Identifier ( "=" Expression )? )*
    function variableDeclarationList(modificador) {
        const declaracoes = []

        function lerDeclaracao() {
            const id = esperar(SyntaxKind.IDENTIFICADOR)
            let valor = null

            if (tipoEm(0) === SyntaxKind.ATRIBUICAO) {
                esperar(SyntaxKind.ATRIBUICAO)
                valor = expression()
            } else if (modificador === 'const') {
                throw new Error(
                    `Erro sintático na Linha ${id.posicao.linha}, Coluna ${id.posicao.coluna}: declaração "pense" (const) "${id.valor}" exige inicialização com "=".`
                )
            }

            declaracoes.push({ nome: id.valor, valor, posicao: id.posicao })
        }

        lerDeclaracao()
        while (tipoEm(0) === SyntaxKind.VIRGULA) {
            esperar(SyntaxKind.VIRGULA)
            lerDeclaracao()
        }

        return declaracoes
    }

    // EmptyStatement ::= ";"
    function emptyStatement() {
        const token = esperar(SyntaxKind.PONTO_VIRGULA)
        return { tipo: 'comando_vazio', posicao: token.posicao }
    }

    // IfStatement ::= "oxente" "(" Expression ")" Statement ( "vixe" Statement )?
    function ifStatement() {
        const tokenOxente = esperar(SyntaxKind.oxente)
        esperar(SyntaxKind.ABRE_PARENTESES)
        const condicao = expression()
        esperar(SyntaxKind.FECHA_PARENTESES)
        const entao = statement()

        let senao = null
        if (tipoEm(0) === SyntaxKind.vixe) {
            esperar(SyntaxKind.vixe)
            senao = statement()
        }

        return {
            tipo: 'condicional',
            condicao,
            entao,
            senao,
            posicao: tokenOxente.posicao
        }
    }

    // IterationStatement ::= "paletada" "(" Expression ")" Statement
    function iterationStatement() {
        const tokenPaletada = esperar(SyntaxKind.paletada)
        esperar(SyntaxKind.ABRE_PARENTESES)
        const condicao = expression()
        esperar(SyntaxKind.FECHA_PARENTESES)
        const corpo = statement()

        return {
            tipo: 'repeticao',
            condicao,
            corpo,
            posicao: tokenPaletada.posicao
        }
    }

    // ForStatement ::= "adiante" "(" ( ForInit )? ";" ( Expression )? ";" ( ForUpdate )? ")" Statement
    function forStatement() {
        const tokenAdiante = esperar(SyntaxKind.adiante)
        esperar(SyntaxKind.ABRE_PARENTESES)

        let inicializacao = null
        if (tipoEm(0) !== SyntaxKind.PONTO_VIRGULA) {
            if (comecaDeclaracaoVariavel()) {
                inicializacao = variableStatement(false)
            } else {
                inicializacao = clausulaFor()
            }
        }
        esperar(SyntaxKind.PONTO_VIRGULA)

        let condicao = null
        if (tipoEm(0) !== SyntaxKind.PONTO_VIRGULA) {
            condicao = expression()
        }
        esperar(SyntaxKind.PONTO_VIRGULA)

        let atualizacao = null
        if (tipoEm(0) !== SyntaxKind.FECHA_PARENTESES) {
            atualizacao = clausulaFor()
        }
        esperar(SyntaxKind.FECHA_PARENTESES)

        const corpo = statement()

        return {
            tipo: 'laco_for',
            inicializacao,
            condicao,
            atualizacao,
            corpo,
            posicao: tokenAdiante.posicao
        }
    }

    function clausulaFor() {
        if (
            (tipoEm(0) === SyntaxKind.IDENTIFICADOR || tipoEm(0) === SyntaxKind.criatura) &&
            tipoEm(1) === SyntaxKind.ABRE_COLCHETES
        ) {
            const apos = indiceAposColchetesEncadeados(1)
            if (apos !== -1 && tipoEm(apos) === SyntaxKind.ATRIBUICAO) {
                return indexUpdateStatement(false)
            }
        }

        if (
            (tipoEm(0) === SyntaxKind.IDENTIFICADOR || tipoEm(0) === SyntaxKind.criatura) &&
            tipoEm(1) === SyntaxKind.PONTO &&
            tipoEm(2) === SyntaxKind.IDENTIFICADOR &&
            tipoEm(3) === SyntaxKind.ATRIBUICAO
        ) {
            const receptor = receiverExpression()
            esperar(SyntaxKind.PONTO)
            const propriedade = esperar(SyntaxKind.IDENTIFICADOR).valor
            esperar(SyntaxKind.ATRIBUICAO)
            const valor = expression()
            return {
                tipo: 'atualizacao',
                receptor,
                propriedade,
                valor,
                posicao: receptor.posicao
            }
        }

        if (tipoEm(0) === SyntaxKind.IDENTIFICADOR && tipoEm(1) === SyntaxKind.ATRIBUICAO) {
            const tokenDestino = esperar(SyntaxKind.IDENTIFICADOR)
            esperar(SyntaxKind.ATRIBUICAO)
            const valor = expression()
            return {
                tipo: 'atribuicao',
                destino: tokenDestino.valor,
                valor,
                posicao: tokenDestino.posicao
            }
        }

        return expression()
    }

    // TryStatement ::= "se_ligue" Block "deu_ruim" ( "(" Identifier ")" )? Block
    function tryStatement() {
        const tokenSeLigue = esperar(SyntaxKind.se_ligue)
        const blocoTentar = block()
        esperar(SyntaxKind.deu_ruim)

        let parametroErro = null
        let posicaoErro = null
        if (tipoEm(0) === SyntaxKind.ABRE_PARENTESES) {
            esperar(SyntaxKind.ABRE_PARENTESES)
            const tokenErro = esperar(SyntaxKind.IDENTIFICADOR)
            parametroErro = tokenErro.valor
            posicaoErro = tokenErro.posicao
            esperar(SyntaxKind.FECHA_PARENTESES)
        }

        const blocoCapturar = block()

        return {
            tipo: 'tentar_capturar',
            blocoTentar,
            parametroErro,
            posicaoErro,
            blocoCapturar,
            posicao: tokenSeLigue.posicao
        }
    }

    // ContinueStatement ::= "bora" ( ";" )?
    function continueStatement() {
        const token = esperar(SyntaxKind.bora)
        if (tipoEm(0) === SyntaxKind.PONTO_VIRGULA) {
            esperar(SyntaxKind.PONTO_VIRGULA)
        }
        return { tipo: 'continuar', posicao: token.posicao }
    }

    // BreakStatement ::= "friza" ( ";" )?
    function breakStatement() {
        const token = esperar(SyntaxKind.friza)
        if (tipoEm(0) === SyntaxKind.PONTO_VIRGULA) {
            esperar(SyntaxKind.PONTO_VIRGULA)
        }
        return { tipo: 'interromper', posicao: token.posicao }
    }

    // ReturnStatement ::= "tome" ( Expression )? ( ";" )?
    function returnStatement() {
        const tokenRetorno = esperar(SyntaxKind.tome)
        let valor = null

        if (
            comecaExpressao() &&
            tokenAtual().posicao.linha === tokenRetorno.posicao.linha
        ) {
            valor = expression()
        }

        if (tipoEm(0) === SyntaxKind.PONTO_VIRGULA) {
            esperar(SyntaxKind.PONTO_VIRGULA)
        }

        return {
            tipo: 'retorno',
            valor,
            posicao: tokenRetorno.posicao
        }
    }

    // ==========================================
    // Expressões e Argumentos
    // ==========================================

    // Arguments ::= "(" ( ArgumentList )? ")"
    function parseArguments() {
        esperar(SyntaxKind.ABRE_PARENTESES)
        const args = tipoEm(0) !== SyntaxKind.FECHA_PARENTESES ? argumentList() : []
        esperar(SyntaxKind.FECHA_PARENTESES)
        return args
    }

    // ArgumentList ::= Expression ( "," Expression )*
    function argumentList() {
        const args = [expression()]
        while (tipoEm(0) === SyntaxKind.VIRGULA) {
            esperar(SyntaxKind.VIRGULA)
            args.push(expression())
        }
        return args
    }

    // ArrayLiteral ::= "[" ( Expression ( "," Expression )* ( "," )? )? "]"
    function arrayLiteral() {
        const tokenAbre = esperar(SyntaxKind.ABRE_COLCHETES)
        const elementos = []

        if (tipoEm(0) !== SyntaxKind.FECHA_COLCHETES) {
            elementos.push(expression())
            while (tipoEm(0) === SyntaxKind.VIRGULA) {
                esperar(SyntaxKind.VIRGULA)
                if (tipoEm(0) === SyntaxKind.FECHA_COLCHETES) break
                elementos.push(expression())
            }
        }

        esperar(SyntaxKind.FECHA_COLCHETES)
        return {
            tipo: 'literal_array',
            elementos,
            posicao: tokenAbre.posicao
        }
    }

    // MemberExpression ::= ( "namoral" Identifier Arguments | "criatura" | Identifier | Literal | ArrayLiteral | ParenExpression ) ( "." Identifier | "[" Expression "]" | Arguments )*
    function memberExpression() {
        const token = tokenAtual()
        verificarOperadorDesconhecido(token)
        let expr

        if (token.tipo === SyntaxKind.namoral) {
            const tokenNamoral = esperar(SyntaxKind.namoral)
            const tokenConstrutor = esperar(SyntaxKind.IDENTIFICADOR)
            const argumentos = parseArguments()
            expr = {
                tipo: 'expressao_alocacao',
                construtor: tokenConstrutor.valor,
                posicaoConstrutor: tokenConstrutor.posicao,
                argumentos,
                posicao: tokenNamoral.posicao
            }
        } else if (token.tipo === SyntaxKind.criatura) {
            const tokenCriatura = esperar(SyntaxKind.criatura)
            expr = { tipo: 'este', posicao: tokenCriatura.posicao }
        } else if (token.tipo === SyntaxKind.IDENTIFICADOR) {
            const id = esperar(SyntaxKind.IDENTIFICADOR)
            expr = { tipo: 'identificador', nome: id.valor, posicao: id.posicao }
        } else if (comecaLiteral(token.tipo)) {
            expr = literal()
        } else if (token.tipo === SyntaxKind.ABRE_COLCHETES) {
            expr = arrayLiteral()
        } else if (token.tipo === SyntaxKind.ABRE_PARENTESES) {
            expr = parenExpression()
        } else {
            throw new Error(
                `Erro sintático na Linha ${token.posicao.linha}, Coluna ${token.posicao.coluna}: expressão inesperada ${nomeDoTipo(token.tipo)} (${token.valor}).`
            )
        }

        while (
            tipoEm(0) === SyntaxKind.PONTO ||
            tipoEm(0) === SyntaxKind.ABRE_COLCHETES ||
            tipoEm(0) === SyntaxKind.ABRE_PARENTESES
        ) {
            if (tipoEm(0) === SyntaxKind.PONTO) {
                esperar(SyntaxKind.PONTO)
                const propriedade = esperar(SyntaxKind.IDENTIFICADOR).valor
                expr = {
                    tipo: 'acesso_membro',
                    objeto: expr,
                    propriedade,
                    posicao: expr.posicao
                }
            } else if (tipoEm(0) === SyntaxKind.ABRE_COLCHETES) {
                esperar(SyntaxKind.ABRE_COLCHETES)
                const indice = expression()
                esperar(SyntaxKind.FECHA_COLCHETES)
                expr = {
                    tipo: 'acesso_indice',
                    objeto: expr,
                    indice,
                    posicao: expr.posicao
                }
            } else {
                const argumentos = parseArguments()
                expr = {
                    tipo: 'expressao_chamada',
                    chamado: expr,
                    argumentos,
                    posicao: expr.posicao
                }
            }
        }

        return expr
    }

    // ParenExpression ::= "(" Expression ")"
    function parenExpression() {
        esperar(SyntaxKind.ABRE_PARENTESES)
        const expr = expression()
        esperar(SyntaxKind.FECHA_PARENTESES)
        return expr
    }

    // UnaryExpression ::= "perainda" UnaryExpression | ( "+" | "-" ) UnaryExpression | MemberExpression
    function unaryExpression() {
        if (tipoEm(0) === SyntaxKind.perainda) {
            const tokenPerainda = esperar(SyntaxKind.perainda)
            return {
                tipo: 'aguardar',
                expressao: unaryExpression(),
                posicao: tokenPerainda.posicao
            }
        }
        if (tipoEm(0) === SyntaxKind.SUBTRACAO || tipoEm(0) === SyntaxKind.SOMA) {
            const operador = esperar(tipoEm(0))
            return {
                tipo: 'expressao_unaria',
                operador: operador.valor,
                operando: unaryExpression(),
                posicao: operador.posicao
            }
        }
        return memberExpression()
    }

    // MultiplicativeExpression ::= UnaryExpression ( ( "*" | "/" | "%" ) UnaryExpression )*
    function multiplicativeExpression() {
        let esquerda = unaryExpression()

        while (
            tipoEm(0) === SyntaxKind.MULTIPLICACAO ||
            tipoEm(0) === SyntaxKind.DIVISAO ||
            tipoEm(0) === SyntaxKind.MODULO
        ) {
            const operador = esperar(tipoEm(0))
            const direita = unaryExpression()
            esquerda = {
                tipo: 'expressao_binaria',
                operador: operador.valor,
                esquerda,
                direita,
                posicao: esquerda.posicao
            }
        }
        return esquerda
    }

    // AdditiveExpression ::= MultiplicativeExpression ( ( "+" | "-" ) MultiplicativeExpression )*
    function additiveExpression() {
        let esquerda = multiplicativeExpression()

        while (tipoEm(0) === SyntaxKind.SOMA || tipoEm(0) === SyntaxKind.SUBTRACAO) {
            const operador = esperar(tipoEm(0))
            const direita = multiplicativeExpression()
            esquerda = {
                tipo: 'expressao_binaria',
                operador: operador.valor,
                esquerda,
                direita,
                posicao: esquerda.posicao
            }
        }
        return esquerda
    }

    // RelationalExpression ::= AdditiveExpression ( ( "<" | ">" | "<=" | ">=" ) AdditiveExpression )*
    function relationalExpression() {
        let esquerda = additiveExpression()

        while (
            tipoEm(0) === SyntaxKind.MENOR_QUE ||
            tipoEm(0) === SyntaxKind.MAIOR_QUE ||
            tipoEm(0) === SyntaxKind.MENOR_IGUAL ||
            tipoEm(0) === SyntaxKind.MAIOR_IGUAL
        ) {
            const operador = esperar(tipoEm(0))
            const direita = additiveExpression()
            esquerda = {
                tipo: 'expressao_binaria',
                operador: operador.valor,
                esquerda,
                direita,
                posicao: esquerda.posicao
            }
        }
        return esquerda
    }

    // EqualityExpression ::= RelationalExpression ( ( "==" | "!=" | "===" | "!==" ) RelationalExpression )*
    function equalityExpression() {
        let esquerda = relationalExpression()

        while (
            tipoEm(0) === SyntaxKind.IGUALDADE ||
            tipoEm(0) === SyntaxKind.DIFERENTE ||
            tipoEm(0) === SyntaxKind.IGUALDADE_ESTRITA ||
            tipoEm(0) === SyntaxKind.DIFERENTE_ESTRITO
        ) {
            const operador = esperar(tipoEm(0))
            const direita = relationalExpression()
            esquerda = {
                tipo: 'expressao_binaria',
                operador: operador.valor,
                esquerda,
                direita,
                posicao: esquerda.posicao
            }
        }
        return esquerda
    }

    // LogicalANDExpression ::= EqualityExpression ( "&&" EqualityExpression )*
    function logicalANDExpression() {
        let esquerda = equalityExpression()

        while (tipoEm(0) === SyntaxKind.E_LOGICO) {
            const operador = esperar(SyntaxKind.E_LOGICO)
            const direita = equalityExpression()
            esquerda = {
                tipo: 'expressao_binaria',
                operador: operador.valor,
                esquerda,
                direita,
                posicao: esquerda.posicao
            }
        }
        return esquerda
    }

    // Expression ::= LogicalANDExpression ( "||" LogicalANDExpression )*
    function expression() {
        let esquerda = logicalANDExpression()

        while (tipoEm(0) === SyntaxKind.OU_LOGICO) {
            const operador = esperar(SyntaxKind.OU_LOGICO)
            const direita = logicalANDExpression()
            esquerda = {
                tipo: 'expressao_binaria',
                operador: operador.valor,
                esquerda,
                direita,
                posicao: esquerda.posicao
            }
        }

        verificarOperadorDesconhecido()
        return esquerda
    }

    // Literal ::= DECIMAL | HEX | STRING | BOOLEAN | NULL | REGEX
    function literal() {
        const token = tokenAtual()

        if (token.tipo === SyntaxKind.NUMERO) {
            const num = esperar(SyntaxKind.NUMERO)
            return { tipo: 'literal_numero', valor: Number(num.valor), posicao: num.posicao }
        }
        if (token.tipo === SyntaxKind.TEXTO) {
            const texto = esperar(SyntaxKind.TEXTO)
            return {
                tipo: 'literal_texto',
                valor: desescaparTexto(texto.valor.slice(1, -1)),
                posicao: texto.posicao
            }
        }
        if (token.tipo === SyntaxKind.massa) {
            const tokenMassa = esperar(SyntaxKind.massa)
            return { tipo: 'literal_booleano', valor: true, posicao: tokenMassa.posicao }
        }
        if (token.tipo === SyntaxKind.paia) {
            const tokenPaia = esperar(SyntaxKind.paia)
            return { tipo: 'literal_booleano', valor: false, posicao: tokenPaia.posicao }
        }
        if (token.tipo === SyntaxKind.liso) {
            const tokenLiso = esperar(SyntaxKind.liso)
            return { tipo: 'literal_nulo', valor: null, posicao: tokenLiso.posicao }
        }
        if (token.tipo === SyntaxKind.REGEX) {
            const regex = esperar(SyntaxKind.REGEX)
            return { tipo: 'literal_regex', valor: regex.valor, posicao: regex.posicao }
        }

        throw new Error(
            `Erro sintático na Linha ${token.posicao.linha}, Coluna ${token.posicao.coluna}: literal inesperado (${token.valor}).`
        )
    }

    return program()
}


// ==========================================
// Conversão da AST para Diagrama Mermaid
// ==========================================

/**
 * Converte a AST gerada pelo analisadorSintatico() para um diagrama Mermaid (flowchart).
 * @param {NoAST} ast A raiz devolvida pelo analisadorSintatico().
 * @returns {string} O código do diagrama no formato Mermaid.
 */
export function astParaMermaid(ast) {
    const linhas = ['flowchart TD']
    let contador = 0

    function novoId() {
        const id = `n${contador}`
        contador = contador + 1
        return id
    }

    function escapar(texto) {
        return String(texto)
            .replace(/#/g, '#35;')
            .replace(/"/g, '#quot;')
            .replace(/&/g, '#amp;')
            .replace(/</g, '#lt;')
            .replace(/>/g, '#gt;')
            .replace(/\n/g, '\\n')
            .replace(/\r/g, '\\r')
            .replace(/\t/g, '\\t')
    }

    const formatos = {
        raiz: ['{{', '}}'],
        comando: ['[', ']'],
        bloco: ['[[', ']]'],
        operador: ['((', '))'],
        valor: ['([', '])']
    }

    function criarNo(rotulo, categoria) {
        const id = novoId()
        const [abre, fecha] = formatos[categoria]
        linhas.push(`    ${id}${abre}"${escapar(rotulo)}"${fecha}:::${categoria}`)
        return id
    }

    function ligar(idPai, idFilho, rotuloSeta) {
        if (rotuloSeta) {
            linhas.push(`    ${idPai} -->|"${escapar(rotuloSeta)}"| ${idFilho}`)
        } else {
            linhas.push(`    ${idPai} --> ${idFilho}`)
        }
    }

    function visitarListaComoBloco(comandos, idPai, rotuloSeta) {
        const idBloco = criarNo('bloco', 'bloco')
        ligar(idPai, idBloco, rotuloSeta)

        if (comandos.length === 0) {
            const idVazio = criarNo('vazio', 'valor')
            ligar(idBloco, idVazio)
        }
        for (const comando of comandos) {
            ligar(idBloco, visitar(comando))
        }
        return idBloco
    }

    function visitar(no) {
        switch (no.tipo) {
            case 'programa': {
                const id = criarNo('programa', 'raiz')
                for (const comando of no.comandos) {
                    ligar(id, visitar(comando))
                }
                return id
            }

            case 'declaracao_funcao': {
                const prefixo = no.assincrona ? 'leseira meu_rei' : 'meu_rei'
                const id = criarNo(`${prefixo} ${no.nome}(${no.parametros.join(', ')})`, 'comando')
                visitarListaComoBloco(no.corpo, id, 'corpo')
                if (no.retorno) {
                    ligar(id, visitar(no.retorno), 'retorno')
                }
                return id
            }

            case 'bloco': {
                const id = criarNo('bloco', 'bloco')
                if (no.comandos.length === 0) {
                    ligar(id, criarNo('vazio', 'valor'))
                }
                for (const comando of no.comandos) {
                    ligar(id, visitar(comando))
                }
                return id
            }

            case 'declaracao_variavel': {
                const nomes = no.declaracoes.map((d) => d.nome).join(', ')
                const id = criarNo(`${no.palavraChave} (${no.modificador}) ${nomes}`, 'comando')
                for (const decl of no.declaracoes) {
                    if (decl.valor) {
                        ligar(id, visitar(decl.valor), `${decl.nome} =`)
                    }
                }
                return id
            }

            case 'comando_vazio':
                return criarNo('; (vazio)', 'comando')

            case 'comando_expressao':
                return visitar(no.expressao)

            case 'condicional': {
                const id = criarNo('oxente (se)', 'comando')
                ligar(id, visitar(no.condicao), 'condição')
                ligar(id, visitar(no.entao), 'então')
                if (no.senao) {
                    ligar(id, visitar(no.senao), 'vixe (senão)')
                }
                return id
            }

            case 'repeticao': {
                const id = criarNo('paletada (enquanto)', 'comando')
                ligar(id, visitar(no.condicao), 'condição')
                ligar(id, visitar(no.corpo), 'corpo')
                return id
            }

            case 'laco_for': {
                const id = criarNo('adiante (for)', 'comando')
                if (no.inicializacao) ligar(id, visitar(no.inicializacao), 'init')
                if (no.condicao) ligar(id, visitar(no.condicao), 'condição')
                if (no.atualizacao) ligar(id, visitar(no.atualizacao), 'atualização')
                ligar(id, visitar(no.corpo), 'corpo')
                return id
            }

            case 'tentar_capturar': {
                const rotulo = no.parametroErro
                    ? `se_ligue / deu_ruim (${no.parametroErro})`
                    : 'se_ligue / deu_ruim'
                const id = criarNo(rotulo, 'comando')
                ligar(id, visitar(no.blocoTentar), 'se_ligue')
                ligar(id, visitar(no.blocoCapturar), 'deu_ruim')
                return id
            }

            case 'continuar':
                return criarNo('bora (continue)', 'comando')

            case 'interromper':
                return criarNo('friza (break)', 'comando')

            case 'retorno': {
                const id = criarNo('tome (retorno)', 'comando')
                if (no.valor) {
                    ligar(id, visitar(no.valor), 'valor')
                }
                return id
            }

            case 'aguardar': {
                const id = criarNo('perainda (await)', 'operador')
                ligar(id, visitar(no.expressao), 'expr')
                return id
            }

            case 'expressao_unaria': {
                const id = criarNo(`unário ${no.operador}`, 'operador')
                ligar(id, visitar(no.operando), 'op')
                return id
            }

            case 'selecao': {
                const id = criarNo(`${no.destino} = .${no.propriedade}`, 'comando')
                ligar(id, visitar(no.receptor), 'receptor')
                return id
            }

            case 'atualizacao': {
                const id = criarNo(`.${no.propriedade} =`, 'comando')
                ligar(id, visitar(no.receptor), 'receptor')
                ligar(id, visitar(no.valor), 'valor')
                return id
            }

            case 'atualizacao_indice': {
                const id = criarNo('[índice] =', 'comando')
                ligar(id, visitar(no.objeto), 'objeto')
                ligar(id, visitar(no.indice), 'índice')
                ligar(id, visitar(no.valor), 'valor')
                return id
            }

            case 'chamada_metodo': {
                const id = criarNo(`${no.destino} = .${no.metodo}()`, 'comando')
                ligar(id, visitar(no.receptor), 'receptor')
                no.argumentos.forEach((arg, indice) => {
                    ligar(id, visitar(arg), `arg ${indice + 1}`)
                })
                return id
            }

            case 'chamada_funcao': {
                const id = criarNo(`${no.destino} = ${no.funcao}()`, 'comando')
                no.argumentos.forEach((arg, indice) => {
                    ligar(id, visitar(arg), `arg ${indice + 1}`)
                })
                return id
            }

            case 'alocacao': {
                const id = criarNo(`${no.destino} = namoral ${no.construtor}()`, 'comando')
                no.argumentos.forEach((arg, indice) => {
                    ligar(id, visitar(arg), `arg ${indice + 1}`)
                })
                return id
            }

            case 'atribuicao': {
                const id = criarNo(`${no.destino} =`, 'comando')
                ligar(id, visitar(no.valor), 'valor')
                return id
            }

            case 'acesso_membro': {
                const id = criarNo(`.${no.propriedade}`, 'operador')
                ligar(id, visitar(no.objeto), 'objeto')
                return id
            }

            case 'acesso_indice': {
                const id = criarNo('[índice]', 'operador')
                ligar(id, visitar(no.objeto), 'objeto')
                ligar(id, visitar(no.indice), 'índice')
                return id
            }

            case 'expressao_chamada': {
                const id = criarNo('chamada()', 'comando')
                ligar(id, visitar(no.chamado), 'função')
                no.argumentos.forEach((arg, indice) => {
                    ligar(id, visitar(arg), `arg ${indice + 1}`)
                })
                return id
            }

            case 'expressao_alocacao': {
                const id = criarNo(`namoral ${no.construtor}()`, 'comando')
                no.argumentos.forEach((arg, indice) => {
                    ligar(id, visitar(arg), `arg ${indice + 1}`)
                })
                return id
            }

            case 'expressao_binaria': {
                const id = criarNo(no.operador, 'operador')
                ligar(id, visitar(no.esquerda), 'esq')
                ligar(id, visitar(no.direita), 'dir')
                return id
            }

            case 'literal_array': {
                const id = criarNo('array [ ]', 'valor')
                if (no.elementos.length === 0) {
                    ligar(id, criarNo('vazio', 'valor'))
                }
                no.elementos.forEach((elem, indice) => {
                    ligar(id, visitar(elem), `[${indice}]`)
                })
                return id
            }

            case 'este':
                return criarNo('criatura (this)', 'valor')

            case 'identificador':
                return criarNo(`id: ${no.nome}`, 'valor')

            case 'literal_numero':
                return criarNo(`número: ${no.valor}`, 'valor')

            case 'literal_texto':
                return criarNo(`texto: "${no.valor}"`, 'valor')

            case 'literal_booleano':
                return criarNo(`booleano: ${no.valor ? 'massa' : 'paia'}`, 'valor')

            case 'literal_nulo':
                return criarNo('nulo: liso', 'valor')

            case 'literal_regex':
                return criarNo(`regex: ${no.valor}`, 'valor')

            default: {
                const id = criarNo(no.tipo || 'desconhecido', 'comando')
                for (const [chave, valor] of Object.entries(no)) {
                    if (Array.isArray(valor) && valor.some(item => item && item.tipo)) {
                        visitarListaComoBloco(valor, id, chave)
                    } else if (valor && typeof valor === 'object' && valor.tipo) {
                        ligar(id, visitar(valor), chave)
                    }
                }
                return id
            }
        }
    }

    visitar(ast)

    linhas.push('')
    linhas.push('    classDef raiz fill:#1f2937,stroke:#111827,color:#ffffff')
    linhas.push('    classDef comando fill:#dbeafe,stroke:#2563eb,color:#1e3a8a')
    linhas.push('    classDef bloco fill:#f3f4f6,stroke:#6b7280,color:#374151')
    linhas.push('    classDef operador fill:#fef3c7,stroke:#d97706,color:#78350f')
    linhas.push('    classDef valor fill:#dcfce7,stroke:#16a34a,color:#14532d')

    return linhas.join('\n')
}
