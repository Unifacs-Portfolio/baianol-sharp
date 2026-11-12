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


// ==========================================
// Conversão da AST para Diagrama Mermaid
// ==========================================

/**
 * Converte a AST gerada pelo analisadorSintatico() para um diagrama Mermaid (flowchart).
 *
 * PASSO A PASSO DO QUE A FUNÇÃO FAZ:
 *
 *  Passo 1 - Começa o texto do diagrama com "flowchart TD" (árvore de cima para baixo).
 *  Passo 2 - Percorre a AST recursivamente, a partir do nó "programa" (busca em profundidade).
 *  Passo 3 - Cada nó visitado ganha um ID único (n0, n1, n2...), porque o Mermaid
 *            precisa de IDs sem repetição. Nomes de variáveis repetidos não podem virar ID.
 *  Passo 4 - Monta o rótulo do nó de acordo com o tipo (ex.: "bote idade", "operador: >=")
 *            e escolhe um formato visual (retângulo = comando, círculo = operador, etc.).
 *  Passo 5 - Liga o nó pai ao nó filho com uma seta "-->", colocando na seta o papel
 *            daquele filho (ex.: |condição|, |então|, |senão|, |esq|, |dir|).
 *  Passo 6 - Listas de comandos (corpo de função, de if, de laço) viram um nó "bloco",
 *            e cada comando do bloco vira filho dele, na ordem em que aparece no código.
 *  Passo 7 - Escapa caracteres especiais (aspas, <, >, &, #) para não quebrar a sintaxe do Mermaid.
 *  Passo 8 - No final, adiciona as classes de cor (classDef) e junta tudo numa string só.
 *
 * O resultado pode ser colado em https://mermaid.live, num bloco ```mermaid do GitHub/README
 * ou em qualquer ferramenta que renderize Mermaid.
 *
 * @param {NoAST} ast A raiz "programa" devolvida pelo analisadorSintatico().
 * @returns {string} O código do diagrama no formato Mermaid.
 */
export function astParaMermaid(ast) {
    // Passo 1: cabeçalho do diagrama
    const linhas = ['flowchart TD']
    let contador = 0

    // Passo 3: gera um ID único para cada nó do diagrama
    function novoId() {
        const id = `n${contador}`
        contador = contador + 1
        return id
    }

    // Passo 7: troca caracteres que o Mermaid interpretaria como sintaxe por entidades
    function escapar(texto) {
        return String(texto)
            .replace(/#/g, '#35;')
            .replace(/"/g, '#quot;')
            .replace(/&/g, '#amp;')
            .replace(/</g, '#lt;')
            .replace(/>/g, '#gt;')
    }

    // Passo 4: formato visual de cada categoria de nó
    // [ ] retângulo, (( )) círculo, ([ ]) pílula, [[ ]] sub-rotina, {{ }} hexágono
    const formatos = {
        raiz: ['{{', '}}'],
        comando: ['[', ']'],
        bloco: ['[[', ']]'],
        operador: ['((', '))'],
        valor: ['([', '])']
    }

    // Cria a linha de declaração do nó: n0["rótulo"]:::classe
    function criarNo(rotulo, categoria) {
        const id = novoId()
        const [abre, fecha] = formatos[categoria]
        linhas.push(`    ${id}${abre}"${escapar(rotulo)}"${fecha}:::${categoria}`)
        return id
    }

    // Passo 5: liga pai -> filho, com rótulo opcional na seta
    function ligar(idPai, idFilho, rotuloSeta) {
        if (rotuloSeta) {
            linhas.push(`    ${idPai} -->|"${escapar(rotuloSeta)}"| ${idFilho}`)
        } else {
            linhas.push(`    ${idPai} --> ${idFilho}`)
        }
    }

    // Passo 6: transforma uma lista de comandos em um nó "bloco" com os comandos como filhos
    function visitarBloco(comandos, idPai, rotuloSeta) {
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

    // Passo 2: visita um nó da AST, cria o nó no diagrama e visita os filhos.
    // Devolve o ID criado para que o pai consiga desenhar a seta até ele.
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
                visitarBloco(no.corpo, id, 'corpo')
                return id
            }

            case 'condicional': {
                const id = criarNo('oxente (se)', 'comando')
                ligar(id, visitar(no.condicao), 'condição')
                visitarBloco(no.corpo, id, 'então')
                if (no.senao) {
                    visitarBloco(no.senao, id, 'vixe (senão)')
                }
                return id
            }

            case 'repeticao': {
                const id = criarNo('pense (enquanto)', 'comando')
                ligar(id, visitar(no.condicao), 'condição')
                visitarBloco(no.corpo, id, 'corpo')
                return id
            }

            case 'retorno': {
                const id = criarNo('tome (retorno)', 'comando')
                ligar(id, visitar(no.valor), 'valor')
                return id
            }

            case 'declaracao_variavel': {
                const id = criarNo(`bote ${no.nome}`, 'comando')
                ligar(id, visitar(no.valor), 'valor')
                return id
            }

            case 'atribuicao': {
                const id = criarNo(`${no.nome} =`, 'comando')
                ligar(id, visitar(no.valor), 'valor')
                return id
            }

            case 'saida': {
                const id = criarNo('se_ligue (saída)', 'comando')
                ligar(id, visitar(no.valor), 'valor')
                return id
            }

            case 'erro': {
                const id = criarNo('deu_ruim (erro)', 'comando')
                ligar(id, visitar(no.mensagem), 'mensagem')
                return id
            }

            case 'chamada_funcao': {
                const id = criarNo(`chamada: ${no.nome}()`, 'comando')
                no.argumentos.forEach((argumento, indice) => {
                    ligar(id, visitar(argumento), `arg ${indice + 1}`)
                })
                return id
            }

            case 'expressao_binaria': {
                const id = criarNo(no.operador, 'operador')
                ligar(id, visitar(no.esquerda), 'esq')
                ligar(id, visitar(no.direita), 'dir')
                return id
            }

            case 'literal_numero':
                return criarNo(`número: ${no.valor}`, 'valor')

            case 'literal_texto':
                return criarNo(`texto: "${no.valor}"`, 'valor')

            case 'identificador':
                return criarNo(`id: ${no.nome}`, 'valor')

            // Nó que ainda não tem regra própria (ex.: se a gramática crescer):
            // mostra o tipo e visita qualquer propriedade que seja nó ou lista de nós.
            default: {
                const id = criarNo(no.tipo || 'desconhecido', 'comando')
                for (const [chave, valor] of Object.entries(no)) {
                    if (Array.isArray(valor) && valor.some(item => item && item.tipo)) {
                        visitarBloco(valor, id, chave)
                    } else if (valor && typeof valor === 'object' && valor.tipo) {
                        ligar(id, visitar(valor), chave)
                    }
                }
                return id
            }
        }
    }

    visitar(ast)

    // Passo 8: cores de cada categoria e montagem da string final
    linhas.push('')
    linhas.push('    classDef raiz fill:#1f2937,stroke:#111827,color:#ffffff')
    linhas.push('    classDef comando fill:#dbeafe,stroke:#2563eb,color:#1e3a8a')
    linhas.push('    classDef bloco fill:#f3f4f6,stroke:#6b7280,color:#374151')
    linhas.push('    classDef operador fill:#fef3c7,stroke:#d97706,color:#78350f')
    linhas.push('    classDef valor fill:#dcfce7,stroke:#16a34a,color:#14532d')

    return linhas.join('\n')
}
 