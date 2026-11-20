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

    function comecaPrimaryExpression() {
        const tipo = tipoEm(0)
        return (
            tipo === SyntaxKind.criatura ||
            tipo === SyntaxKind.IDENTIFICADOR ||
            comecaLiteral(tipo)
        )
    }

    function comecaStatement() {
        const tipo = tipoEm(0)
        return (
            tipo === SyntaxKind.ABRE_CHAVES ||
            tipo === SyntaxKind.receba ||
            tipo === SyntaxKind.PONTO_VIRGULA ||
            tipo === SyntaxKind.oxente ||
            tipo === SyntaxKind.paletada ||
            tipo === SyntaxKind.criatura ||
            tipo === SyntaxKind.IDENTIFICADOR
        )
    }

    function comecaSourceElement() {
        return tipoEm(0) === SyntaxKind.meu_rei || comecaStatement()
    }

    // ==========================================
    // Program & Function Definition
    // ==========================================

    // Program ::= ( SourceElements )? <EOF>
    function program() {
        const elementos = comecaSourceElement() ? sourceElements() : []

        if (tipoEm(0) !== SyntaxKind.EOF) {
            const sobra = tokenAtual()
            throw new Error(
                `Erro sintático na Linha ${sobra.posicao.linha}, Coluna ${sobra.posicao.coluna}: token inesperado "${sobra.valor}" após o fim do programa.`
            )
        }

        return {
            tipo: 'programa',
            comandos: elementos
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

    // Statements ::= ( Statement )+
    function statements() {
        const lista = []
        lista.push(statement())
        while (comecaStatement()) {
            lista.push(statement())
        }
        return lista
    }

    // SourceElement ::= FunctionDeclaration | Statement
    function sourceElement() {
        if (tipoEm(0) === SyntaxKind.meu_rei) {
            return functionDeclaration()
        }
        return statement()
    }

    // FunctionDeclaration ::= "meu_rei" Identifier "(" ( FormalParameterList )? ")" FunctionBody
    function functionDeclaration() {
        esperar(SyntaxKind.meu_rei)
        const nome = esperar(SyntaxKind.IDENTIFICADOR).valor
        esperar(SyntaxKind.ABRE_PARENTESES)

        const parametros = tipoEm(0) !== SyntaxKind.FECHA_PARENTESES
            ? formalParameterList()
            : []

        esperar(SyntaxKind.FECHA_PARENTESES)
        const { corpo, retorno } = functionBody()

        return {
            tipo: 'declaracao_funcao',
            nome,
            parametros,
            corpo,
            retorno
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
        const corpo = comecaStatement() ? statements() : []
        const retorno = tipoEm(0) === SyntaxKind.tome ? returnStatement() : null
        esperar(SyntaxKind.FECHA_CHAVES)
        return { corpo, retorno }
    }

    // ==========================================
    // Statements
    // ==========================================

    // Statement ::= Block | VariableStatement | EmptyStatement | IfStatement
    //             | IterationStatement | SelectionStatement | UpdateStatement
    //             | MethodCallStatement | FunctionCallStatement
    //             | AllocationStatement | AssignmentStatement
    function statement() {
        const token = tokenAtual()

        if (token.tipo === SyntaxKind.ABRE_CHAVES) return block()
        if (token.tipo === SyntaxKind.receba) return variableStatement()
        if (token.tipo === SyntaxKind.PONTO_VIRGULA) return emptyStatement()
        if (token.tipo === SyntaxKind.oxente) return ifStatement()
        if (token.tipo === SyntaxKind.paletada) return iterationStatement()

        // UpdateStatement iniciado por "criatura" (this): criatura.prop = PrimaryExpression;
        if (token.tipo === SyntaxKind.criatura) {
            return updateStatement()
        }

        // Comandos iniciados por Identifier
        if (token.tipo === SyntaxKind.IDENTIFICADOR) {
            // Identifier "." Identifier "=" PrimaryExpression ";"
            if (tipoEm(1) === SyntaxKind.PONTO) {
                return updateStatement()
            }

            if (tipoEm(1) === SyntaxKind.ATRIBUICAO) {
                const rhsTipo = tipoEm(2)

                // AllocationStatement ::= Identifier "=" "namoral" Identifier Arguments ";"
                if (rhsTipo === SyntaxKind.namoral) {
                    return allocationStatement()
                }

                // SelectionStatement / MethodCallStatement:
                // Identifier "=" ReceiverExpression "." Identifier ( Arguments )? ";"
                if (
                    (rhsTipo === SyntaxKind.criatura || rhsTipo === SyntaxKind.IDENTIFICADOR) &&
                    tipoEm(3) === SyntaxKind.PONTO &&
                    tipoEm(4) === SyntaxKind.IDENTIFICADOR
                ) {
                    if (tipoEm(5) === SyntaxKind.ABRE_PARENTESES) {
                        return methodCallStatement()
                    }
                    return selectionStatement()
                }

                // FunctionCallStatement ::= Identifier "=" Identifier Arguments ";"
                if (
                    rhsTipo === SyntaxKind.IDENTIFICADOR &&
                    tipoEm(3) === SyntaxKind.ABRE_PARENTESES
                ) {
                    return functionCallStatement()
                }

                // AssignmentStatement ::= Identifier "=" Expression ";"
                return assignmentStatement()
            }

            throw new Error(
                `Erro sintático na Linha ${token.posicao.linha}, Coluna ${token.posicao.coluna}: esperado "=" ou "." após identificador "${token.valor}".`
            )
        }

        throw new Error(
            `Erro sintático na Linha ${token.posicao.linha}, Coluna ${token.posicao.coluna}: comando inesperado ${nomeDoTipo(token.tipo)} (${token.valor}).`
        )
    }

    // SelectionStatement ::= Identifier "=" ReceiverExpression "." Identifier ";"
    function selectionStatement() {
        const destino = esperar(SyntaxKind.IDENTIFICADOR).valor
        esperar(SyntaxKind.ATRIBUICAO)
        const receptor = receiverExpression()
        esperar(SyntaxKind.PONTO)
        const propriedade = esperar(SyntaxKind.IDENTIFICADOR).valor
        esperar(SyntaxKind.PONTO_VIRGULA)

        return {
            tipo: 'selecao',
            destino,
            receptor,
            propriedade
        }
    }

    // UpdateStatement ::= ReceiverExpression "." Identifier "=" PrimaryExpression ";"
    function updateStatement() {
        const receptor = receiverExpression()
        esperar(SyntaxKind.PONTO)
        const propriedade = esperar(SyntaxKind.IDENTIFICADOR).valor
        esperar(SyntaxKind.ATRIBUICAO)
        const valor = primaryExpression()
        esperar(SyntaxKind.PONTO_VIRGULA)

        return {
            tipo: 'atualizacao',
            receptor,
            propriedade,
            valor
        }
    }

    // MethodCallStatement ::= Identifier "=" ReceiverExpression "." Identifier Arguments ";"
    function methodCallStatement() {
        const destino = esperar(SyntaxKind.IDENTIFICADOR).valor
        esperar(SyntaxKind.ATRIBUICAO)
        const receptor = receiverExpression()
        esperar(SyntaxKind.PONTO)
        const metodo = esperar(SyntaxKind.IDENTIFICADOR).valor
        const argumentos = parseArguments()
        esperar(SyntaxKind.PONTO_VIRGULA)

        return {
            tipo: 'chamada_metodo',
            destino,
            receptor,
            metodo,
            argumentos
        }
    }

    // FunctionCallStatement ::= Identifier "=" Identifier Arguments ";"
    function functionCallStatement() {
        const destino = esperar(SyntaxKind.IDENTIFICADOR).valor
        esperar(SyntaxKind.ATRIBUICAO)
        const funcao = esperar(SyntaxKind.IDENTIFICADOR).valor
        const argumentos = parseArguments()
        esperar(SyntaxKind.PONTO_VIRGULA)

        return {
            tipo: 'chamada_funcao',
            destino,
            funcao,
            argumentos
        }
    }

    // AllocationStatement ::= Identifier "=" "namoral" Identifier Arguments ";"
    function allocationStatement() {
        const destino = esperar(SyntaxKind.IDENTIFICADOR).valor
        esperar(SyntaxKind.ATRIBUICAO)
        esperar(SyntaxKind.namoral)
        const construtor = esperar(SyntaxKind.IDENTIFICADOR).valor
        const argumentos = parseArguments()
        esperar(SyntaxKind.PONTO_VIRGULA)

        return {
            tipo: 'alocacao',
            destino,
            construtor,
            argumentos
        }
    }

    // AssignmentStatement ::= Identifier "=" Expression ";"
    function assignmentStatement() {
        const destino = esperar(SyntaxKind.IDENTIFICADOR).valor
        esperar(SyntaxKind.ATRIBUICAO)
        const valor = expression()
        esperar(SyntaxKind.PONTO_VIRGULA)

        return {
            tipo: 'atribuicao',
            destino,
            valor
        }
    }

    // ReceiverExpression ::= "criatura" | Identifier
    function receiverExpression() {
        if (tipoEm(0) === SyntaxKind.criatura) {
            esperar(SyntaxKind.criatura)
            return { tipo: 'este' }
        }
        const id = esperar(SyntaxKind.IDENTIFICADOR)
        return { tipo: 'identificador', nome: id.valor }
    }

    // Block ::= "{" ( StatementList )? "}"
    function block() {
        esperar(SyntaxKind.ABRE_CHAVES)
        const comandos = comecaStatement() ? statementList() : []
        esperar(SyntaxKind.FECHA_CHAVES)
        return {
            tipo: 'bloco',
            comandos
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

    // VariableStatement ::= "receba" VariableDeclarationList ( ";" )?
    function variableStatement() {
        esperar(SyntaxKind.receba)
        const nomes = variableDeclarationList()
        if (tipoEm(0) === SyntaxKind.PONTO_VIRGULA) {
            esperar(SyntaxKind.PONTO_VIRGULA)
        }
        return {
            tipo: 'declaracao_variavel',
            nomes
        }
    }

    // VariableDeclarationList ::= Identifier ( "," Identifier )*
    function variableDeclarationList() {
        const nomes = [esperar(SyntaxKind.IDENTIFICADOR).valor]
        while (tipoEm(0) === SyntaxKind.VIRGULA) {
            esperar(SyntaxKind.VIRGULA)
            nomes.push(esperar(SyntaxKind.IDENTIFICADOR).valor)
        }
        return nomes
    }

    // EmptyStatement ::= ";"
    function emptyStatement() {
        esperar(SyntaxKind.PONTO_VIRGULA)
        return { tipo: 'comando_vazio' }
    }

    // IfStatement ::= "oxente" "(" Expression ")" Statement ( "vixe" Statement )?
    function ifStatement() {
        esperar(SyntaxKind.oxente)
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
            senao
        }
    }

    // IterationStatement ::= "paletada" "(" Expression ")" Statement
    function iterationStatement() {
        esperar(SyntaxKind.paletada)
        esperar(SyntaxKind.ABRE_PARENTESES)
        const condicao = expression()
        esperar(SyntaxKind.FECHA_PARENTESES)
        const corpo = statement()

        return {
            tipo: 'repeticao',
            condicao,
            corpo
        }
    }

    // ReturnStatement ::= "tome" ( PrimaryExpression )? ( ";" )?
    function returnStatement() {
        esperar(SyntaxKind.tome)
        const valor = comecaPrimaryExpression() ? primaryExpression() : null
        if (tipoEm(0) === SyntaxKind.PONTO_VIRGULA) {
            esperar(SyntaxKind.PONTO_VIRGULA)
        }
        return {
            tipo: 'retorno',
            valor
        }
    }

    // ==========================================
    // Expressões e Argumentos 
    // ==========================================

    // PrimaryExpression ::= "criatura" | Identifier | Literal
    function primaryExpression() {
        const token = tokenAtual()

        if (token.tipo === SyntaxKind.criatura) {
            esperar(SyntaxKind.criatura)
            return { tipo: 'este' }
        }
        if (token.tipo === SyntaxKind.IDENTIFICADOR) {
            const id = esperar(SyntaxKind.IDENTIFICADOR)
            return { tipo: 'identificador', nome: id.valor }
        }
        if (comecaLiteral(token.tipo)) {
            return literal()
        }

        throw new Error(
            `Erro sintático na Linha ${token.posicao.linha}, Coluna ${token.posicao.coluna}: esperado expressão primária, encontrado ${nomeDoTipo(token.tipo)} (${token.valor}).`
        )
    }

    // Arguments ::= "(" ( ArgumentList )? ")"
    function parseArguments() {
        esperar(SyntaxKind.ABRE_PARENTESES)
        const args = tipoEm(0) !== SyntaxKind.FECHA_PARENTESES ? argumentList() : []
        esperar(SyntaxKind.FECHA_PARENTESES)
        return args
    }

    // ArgumentList ::= PrimaryExpression ( "," PrimaryExpression )*
    function argumentList() {
        const args = [primaryExpression()]
        while (tipoEm(0) === SyntaxKind.VIRGULA) {
            esperar(SyntaxKind.VIRGULA)
            args.push(primaryExpression())
        }
        return args
    }

    // MemberExpression ::= Identifier | Literal | ParenExpression
    function memberExpression() {
        const token = tokenAtual()

        if (token.tipo === SyntaxKind.IDENTIFICADOR) {
            const id = esperar(SyntaxKind.IDENTIFICADOR)
            return { tipo: 'identificador', nome: id.valor }
        }
        if (comecaLiteral(token.tipo)) {
            return literal()
        }
        if (token.tipo === SyntaxKind.ABRE_PARENTESES) {
            return parenExpression()
        }

        throw new Error(
            `Erro sintático na Linha ${token.posicao.linha}, Coluna ${token.posicao.coluna}: expressão inesperada ${nomeDoTipo(token.tipo)} (${token.valor}).`
        )
    }

    // ParenExpression ::= "(" Expression ")"
    function parenExpression() {
        esperar(SyntaxKind.ABRE_PARENTESES)
        const expr = expression()
        esperar(SyntaxKind.FECHA_PARENTESES)
        return expr
    }

    // MultiplicativeExpression ::= MemberExpression ( ( "*" | "/" | "%" ) MemberExpression )*
    function multiplicativeExpression() {
        let esquerda = memberExpression()

        while (
            tipoEm(0) === SyntaxKind.MULTIPLICACAO ||
            tipoEm(0) === SyntaxKind.DIVISAO ||
            tipoEm(0) === SyntaxKind.MODULO
        ) {
            const operador = esperar(tipoEm(0))
            const direita = memberExpression()
            esquerda = {
                tipo: 'expressao_binaria',
                operador: operador.valor,
                esquerda,
                direita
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
                direita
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
                direita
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
                direita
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
                direita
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
                direita
            }
        }
        return esquerda
    }

    // Literal ::= DECIMAL | HEX | STRING | BOOLEAN | NULL | REGEX
    function literal() {
        const token = tokenAtual()

        if (token.tipo === SyntaxKind.NUMERO) {
            const num = esperar(SyntaxKind.NUMERO)
            return { tipo: 'literal_numero', valor: Number(num.valor) }
        }
        if (token.tipo === SyntaxKind.TEXTO) {
            const texto = esperar(SyntaxKind.TEXTO)
            return { tipo: 'literal_texto', valor: texto.valor.slice(1, -1) }
        }
        if (token.tipo === SyntaxKind.massa) {
            esperar(SyntaxKind.massa)
            return { tipo: 'literal_booleano', valor: true }
        }
        if (token.tipo === SyntaxKind.paia) {
            esperar(SyntaxKind.paia)
            return { tipo: 'literal_booleano', valor: false }
        }
        if (token.tipo === SyntaxKind.liso) {
            esperar(SyntaxKind.liso)
            return { tipo: 'literal_nulo', valor: null }
        }
        if (token.tipo === SyntaxKind.REGEX) {
            const regex = esperar(SyntaxKind.REGEX)
            return { tipo: 'literal_regex', valor: regex.valor }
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
                const id = criarNo(`meu_rei ${no.nome}(${no.parametros.join(', ')})`, 'comando')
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

            case 'declaracao_variavel':
                return criarNo(`receba ${no.nomes.join(', ')}`, 'comando')

            case 'comando_vazio':
                return criarNo('; (vazio)', 'comando')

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

            case 'retorno': {
                const id = criarNo('tome (retorno)', 'comando')
                if (no.valor) {
                    ligar(id, visitar(no.valor), 'valor')
                }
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

            case 'expressao_binaria': {
                const id = criarNo(no.operador, 'operador')
                ligar(id, visitar(no.esquerda), 'esq')
                ligar(id, visitar(no.direita), 'dir')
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
