/**
 * Mapa de funções e APIs nativas do Baianol# -> JavaScript.
 */
export const NATIVAS_BAIANOL = {
    vira_numero: 'Number',
    eh_barril: 'isNaN',
    resenha: 'console',
    diga_ai: 'console.log',
    corre: 'process'
}

const SUGESTOES_JS_PARA_BAIANOL = {
    Number: 'vira_numero',
    isNaN: 'eh_barril',
    console: 'resenha (ou diga_ai para console.log)',
    process: 'corre'
}

/**
 * @param {import('./analisador_sintatico.js').NoAST} ast
 * @returns {import('./analisador_sintatico.js').NoAST} A AST validada.
 */
export function analisarSemantico(ast) {
    if (!ast) return ast

    // Pilha de escopos (tabela de símbolos)
    const escopos = [new Set()]

    function ehNativa(nome) {
        return Object.hasOwn(NATIVAS_BAIANOL, nome)
    }

    function formatarPosicao(posicao) {
        return posicao ? ` na Linha ${posicao.linha}, Coluna ${posicao.coluna}` : ''
    }

    function escopoAtual() {
        return escopos[escopos.length - 1]
    }

    function entrarEscopo() {
        escopos.push(new Set())
    }

    function sairEscopo() {
        escopos.pop()
    }

    function declararSimbolo(nome, posicao) {
        if (ehNativa(nome)) {
            throw new Error(
                `Erro semântico${formatarPosicao(posicao)}: "${nome}" é um identificador nativo do Baianol e não pode ser redeclarado.`
            )
        }
        if (escopoAtual().has(nome)) {
            throw new Error(
                `Erro semântico${formatarPosicao(posicao)}: O identificador "${nome}" já foi declarado neste escopo.`
            )
        }
        escopoAtual().add(nome)
    }

    function verificarIdentificador(noIdentificador, posicaoFallback = null, permitirNativa = true) {
        if (!noIdentificador) return

        let nome = null
        let posicao = posicaoFallback

        if (typeof noIdentificador === 'string') {
            nome = noIdentificador
        } else if (noIdentificador.tipo === 'identificador') {
            nome = noIdentificador.nome
            posicao = noIdentificador.posicao || posicaoFallback
        }

        if (!nome) return

        if (!permitirNativa && ehNativa(nome)) {
            throw new Error(
                `Erro semântico${formatarPosicao(posicao)}: Não é permitido atribuir valor ao identificador nativo "${nome}".`
            )
        }

        // Procura da pilha mais interna (local) para a mais externa (global)
        for (let i = escopos.length - 1; i >= 0; i--) {
            if (escopos[i].has(nome)) return
        }

        if (permitirNativa && ehNativa(nome)) return

        const sugestao = SUGESTOES_JS_PARA_BAIANOL[nome]
            ? ` Dica: use "${SUGESTOES_JS_PARA_BAIANOL[nome]}" no lugar de "${nome}".`
            : ''

        throw new Error(
            `Erro semântico${formatarPosicao(posicao)}: O identificador "${nome}" não foi declarado no Baianol. ` +
            `Acesso direto a APIs do JavaScript (como 'console', 'process', 'Number' ou 'isNaN') é proibido.${sugestao}`
        )
    }

    // Pré-passagem no escopo global para registrar todas as funções (Hoisting)
    if (ast.tipo === 'programa' && Array.isArray(ast.comandos)) {
        ast.comandos.forEach(cmd => {
            if (cmd && cmd.tipo === 'declaracao_funcao') {
                declararSimbolo(cmd.nome, cmd.posicao)
            }
        })
    }

    function validarNo(no) {
        if (!no) return

        switch (no.tipo) {
            case 'programa': {
                no.comandos.forEach(cmd => validarNo(cmd))
                break
            }

            case 'declaracao_funcao': {
                entrarEscopo()
                no.parametros.forEach(p => declararSimbolo(p, no.posicao))
                no.corpo.forEach(cmd => validarNo(cmd))
                if (no.retorno) validarNo(no.retorno)
                sairEscopo()
                break
            }

            case 'bloco': {
                entrarEscopo()
                no.comandos.forEach(cmd => validarNo(cmd))
                sairEscopo()
                break
            }

            case 'declaracao_variavel': {
                if (Array.isArray(no.declaracoes)) {
                    no.declaracoes.forEach(decl => {
                        if (decl.valor) validarNo(decl.valor)
                        declararSimbolo(decl.nome, decl.posicao || no.posicao)
                    })
                } else if (Array.isArray(no.nomes)) {
                    no.nomes.forEach(nome => declararSimbolo(nome, no.posicao))
                }
                break
            }

            case 'comando_expressao': {
                validarNo(no.expressao)
                break
            }

            case 'atribuicao': {
                verificarIdentificador(no.destino, no.posicao, false)
                validarNo(no.valor)
                break
            }

            case 'selecao': {
                verificarIdentificador(no.destino, no.posicao, false)
                validarNo(no.receptor)
                break
            }

            case 'atualizacao': {
                validarNo(no.receptor)
                validarNo(no.valor)
                break
            }

            case 'atualizacao_indice': {
                validarNo(no.objeto)
                validarNo(no.indice)
                validarNo(no.valor)
                break
            }

            case 'chamada_metodo': {
                verificarIdentificador(no.destino, no.posicao, false)
                validarNo(no.receptor)
                no.argumentos.forEach(arg => validarNo(arg))
                break
            }

            case 'chamada_funcao': {
                verificarIdentificador(no.destino, no.posicao, false)
                verificarIdentificador(no.funcao, no.posicaoFuncao || no.posicao, true)
                no.argumentos.forEach(arg => validarNo(arg))
                break
            }

            case 'alocacao': {
                verificarIdentificador(no.destino, no.posicao, false)
                verificarIdentificador(no.construtor, no.posicaoConstrutor || no.posicao, true)
                no.argumentos.forEach(arg => validarNo(arg))
                break
            }

            case 'condicional': {
                validarNo(no.condicao)
                validarNo(no.entao)
                if (no.senao) validarNo(no.senao)
                break
            }

            case 'repeticao': {
                validarNo(no.condicao)
                validarNo(no.corpo)
                break
            }

            case 'laco_for': {
                entrarEscopo()
                if (no.inicializacao) validarNo(no.inicializacao)
                if (no.condicao) validarNo(no.condicao)
                if (no.atualizacao) validarNo(no.atualizacao)
                validarNo(no.corpo)
                sairEscopo()
                break
            }

            case 'tentar_capturar': {
                validarNo(no.blocoTentar)
                entrarEscopo()
                if (no.parametroErro) {
                    declararSimbolo(no.parametroErro, no.posicaoErro || no.posicao)
                }
                validarNo(no.blocoCapturar)
                sairEscopo()
                break
            }

            case 'retorno': {
                if (no.valor) validarNo(no.valor)
                break
            }

            case 'expressao_binaria': {
                validarNo(no.esquerda)
                validarNo(no.direita)
                break
            }

            case 'expressao_unaria': {
                validarNo(no.operando)
                break
            }

            case 'acesso_membro': {
                validarNo(no.objeto)
                break
            }

            case 'acesso_indice': {
                validarNo(no.objeto)
                validarNo(no.indice)
                break
            }

            case 'expressao_chamada': {
                validarNo(no.chamado)
                no.argumentos.forEach(arg => validarNo(arg))
                break
            }

            case 'expressao_alocacao': {
                verificarIdentificador(no.construtor, no.posicaoConstrutor || no.posicao, true)
                no.argumentos.forEach(arg => validarNo(arg))
                break
            }

            case 'aguardar': {
                validarNo(no.expressao)
                break
            }

            case 'literal_array': {
                no.elementos.forEach(elem => validarNo(elem))
                break
            }

            case 'identificador': {
                verificarIdentificador(no, null, true)
                break
            }

            case 'este':
            case 'literal_numero':
            case 'literal_texto':
            case 'literal_booleano':
            case 'literal_nulo':
            case 'literal_regex':
            case 'comando_vazio':
            case 'continuar':
            case 'interromper':
                break

            default:
                throw new Error(
                    `Erro semântico${formatarPosicao(no.posicao)}: Tipo de nó não suportado: "${no.tipo}".`
                )
        }
    }

    validarNo(ast)
    return ast
}