/**
 * Mapa de funções e APIs nativas do Baianol# -> JavaScript.
 */
const NATIVAS_BAIANOL = {
    vira_numero: 'Number',
    eh_barril: 'isNaN',
    diga_ai: 'console.log',
    achegue: 'process.stdin'
}

const METODOS_BAIANOL = {
    limpa: 'trim',
    bota_formato: 'setEncoding',
    escuta: 'on',
    sossega: 'pause',
    fala: 'log'
}

const EVENTOS_BAIANOL = {
    dados: 'data',
    fim: 'end',
    erro: 'error'
}

function traduzirIdentificador(nome) {
    return Object.hasOwn(NATIVAS_BAIANOL, nome) ? NATIVAS_BAIANOL[nome] : nome
}

/**
 * Transpilador Baianol -> JavaScript.
 * Recebe a AST do analisadorSintatico e converte para código JS válido.
 */
export function gerarJS(ast) {
    if (!ast) return ''
    return visitar(ast, 0)
}

function traduzirMetodo(nome) {
    return Object.hasOwn(METODOS_BAIANOL, nome) ? METODOS_BAIANOL[nome] : nome
}

function formatarArgumentosMetodo(nomeMetodo, argumentos) {
    return argumentos
        .map((arg, indice) => {
            if (
                nomeMetodo === 'escuta' &&
                indice === 0 &&
                arg.tipo === 'literal_texto' &&
                Object.hasOwn(EVENTOS_BAIANOL, arg.valor)
            ) {
                return JSON.stringify(EVENTOS_BAIANOL[arg.valor])
            }
            return visitar(arg, 0)
        })
        .join(', ')
}

function visitar(no, recuo = 0) {
    if (!no) return ''
    const indent = '  '.repeat(recuo)

    switch (no.tipo) {
        case 'programa': {
            return no.comandos
                .map(cmd => visitar(cmd, recuo))
                .filter(Boolean)
                .join('\n')
        }

        case 'declaracao_funcao': {
            const params = no.parametros.join(', ')
            const prefixo = no.assincrona ? 'async function' : 'function'
            const cabecalho = `${indent}${prefixo} ${no.nome}(${params}) {\n`

            const corpoStr = no.corpo
                .map(cmd => visitar(cmd, recuo + 1))
                .filter(Boolean)
                .join('\n')

            let retornoStr = ''
            if (no.retorno) {
                retornoStr = visitar(no.retorno, recuo + 1) + '\n'
            }

            const fecho = `${indent}}`
            const conteudo = [corpoStr, retornoStr].filter(Boolean).join('\n')
            return `${cabecalho}${conteudo}${conteudo ? '\n' : ''}${fecho}`
        }

        case 'bloco': {
            const comandosStr = no.comandos
                .map(cmd => visitar(cmd, recuo + 1))
                .filter(Boolean)
                .join('\n')

            return `${indent}{\n${comandosStr}${comandosStr ? '\n' : ''}${indent}}`
        }

        case 'declaracao_variavel': {
            if (Array.isArray(no.declaracoes)) {
                const declsStr = no.declaracoes
                    .map(d => d.valor ? `${d.nome} = ${visitar(d.valor, 0)}` : d.nome)
                    .join(', ')
                return `${indent}${no.modificador || 'var'} ${declsStr};`
            }
            return `${indent}${no.modificador || 'var'} ${no.nomes.join(', ')};`
        }

        case 'comando_vazio': {
            return `${indent};`
        }

        case 'comando_expressao': {
            return `${indent}${visitar(no.expressao, 0)};`
        }

        case 'condicional': {
            const condicaoStr = visitar(no.condicao, 0)
            let resultado = `${indent}if (${condicaoStr}) `

            if (no.entao.tipo === 'bloco') {
                resultado += visitar(no.entao, recuo).trimStart()
            } else {
                resultado += '{\n' + visitar(no.entao, recuo + 1) + `\n${indent}}`
            }

            if (no.senao) {
                resultado += ' else '
                if (no.senao.tipo === 'bloco' || no.senao.tipo === 'condicional') {
                    resultado += visitar(no.senao, recuo).trimStart()
                } else {
                    resultado += '{\n' + visitar(no.senao, recuo + 1) + `\n${indent}}`
                }
            }

            return resultado
        }

        case 'repeticao': {
            const condicaoStr = visitar(no.condicao, 0)
            let resultado = `${indent}while (${condicaoStr}) `

            if (no.corpo.tipo === 'bloco') {
                resultado += visitar(no.corpo, recuo).trimStart()
            } else {
                resultado += '{\n' + visitar(no.corpo, recuo + 1) + `\n${indent}}`
            }

            return resultado
        }

        case 'laco_for': {
            const initStr = no.inicializacao ? visitar(no.inicializacao, 0).replace(/;$/, '') : ''
            const condStr = no.condicao ? visitar(no.condicao, 0) : ''
            const atualStr = no.atualizacao ? visitar(no.atualizacao, 0).replace(/;$/, '') : ''

            let resultado = `${indent}for (${initStr}; ${condStr}; ${atualStr}) `
            if (no.corpo.tipo === 'bloco') {
                resultado += visitar(no.corpo, recuo).trimStart()
            } else {
                resultado += '{\n' + visitar(no.corpo, recuo + 1) + `\n${indent}}`
            }
            return resultado
        }

        case 'tentar_capturar': {
            const tentarStr = visitar(no.blocoTentar, recuo).trimStart()
            const paramErro = no.parametroErro ? ` (${no.parametroErro})` : ''
            const capturarStr = visitar(no.blocoCapturar, recuo).trimStart()
            return `${indent}try ${tentarStr} catch${paramErro} ${capturarStr}`
        }

        case 'continuar': {
            return `${indent}continue;`
        }

        case 'interromper': {
            return `${indent}break;`
        }

        case 'retorno': {
            const valorStr = no.valor ? ` ${visitar(no.valor, 0)}` : ''
            return `${indent}return${valorStr};`
        }

        case 'atribuicao': {
            const valorStr = visitar(no.valor, 0)
            return `${indent}${no.destino} = ${valorStr};`
        }

        case 'selecao': {
            const receptorStr = visitar(no.receptor, 0)
            return `${indent}${no.destino} = ${receptorStr}.${no.propriedade};`
        }

        case 'atualizacao': {
            const receptorStr = visitar(no.receptor, 0)
            const valorStr = visitar(no.valor, 0)
            return `${indent}${receptorStr}.${no.propriedade} = ${valorStr};`
        }

        case 'atualizacao_indice': {
            const objStr = visitar(no.objeto, 0)
            const indStr = visitar(no.indice, 0)
            const valStr = visitar(no.valor, 0)
            return `${indent}${objStr}[${indStr}] = ${valStr};`
        }

        case 'chamada_metodo': {
            const receptorStr = visitar(no.receptor, 0)
            const metodoStr = traduzirMetodo(no.metodo)
            const argsStr = formatarArgumentosMetodo(no.metodo, no.argumentos)
            return `${indent}${no.destino} = ${receptorStr}.${metodoStr}(${argsStr});`
        }

        case 'chamada_funcao': {
            const funcaoStr = traduzirIdentificador(no.funcao)
            const argsStr = no.argumentos.map(arg => visitar(arg, 0)).join(', ')
            return `${indent}${no.destino} = ${funcaoStr}(${argsStr});`
        }

        case 'alocacao': {
            const construtorStr = traduzirIdentificador(no.construtor)
            const argsStr = no.argumentos.map(arg => visitar(arg, 0)).join(', ')
            return `${indent}${no.destino} = new ${construtorStr}(${argsStr});`
        }

        case 'expressao_binaria': {
            const esqStr = visitar(no.esquerda, 0)
            const dirStr = visitar(no.direita, 0)
            return `(${esqStr} ${no.operador} ${dirStr})`
        }

        case 'expressao_unaria': {
            return `${no.operador}${visitar(no.operando, 0)}`
        }

        case 'acesso_membro': {
            return `${visitar(no.objeto, 0)}.${no.propriedade}`
        }

        case 'acesso_indice': {
            return `${visitar(no.objeto, 0)}[${visitar(no.indice, 0)}]`
        }

        case 'expressao_chamada': {
            if (no.chamado.tipo === 'acesso_membro') {
                const objetoStr = visitar(no.chamado.objeto, 0)
                const metodoStr = traduzirMetodo(no.chamado.propriedade)
                const argsStr = formatarArgumentosMetodo(no.chamado.propriedade, no.argumentos)
                return `${objetoStr}.${metodoStr}(${argsStr})`
            }
            const argsStr = no.argumentos.map(arg => visitar(arg, 0)).join(', ')
            return `${visitar(no.chamado, 0)}(${argsStr})`
        }

        case 'expressao_alocacao': {
            const construtorStr = traduzirIdentificador(no.construtor)
            const argsStr = no.argumentos.map(arg => visitar(arg, 0)).join(', ')
            return `new ${construtorStr}(${argsStr})`
        }

        case 'aguardar': {
            return `await ${visitar(no.expressao, 0)}`
        }

        case 'literal_array': {
            const elemsStr = no.elementos.map(elem => visitar(elem, 0)).join(', ')
            return `[${elemsStr}]`
        }

        case 'este':
            return 'this'

        case 'identificador':
            return traduzirIdentificador(no.nome)

        case 'literal_numero':
            return String(no.valor)

        case 'literal_texto':
            return JSON.stringify(no.valor)

        case 'literal_booleano':
            return no.valor ? 'true' : 'false'

        case 'literal_nulo':
            return 'null'

        case 'literal_regex':
            return no.valor

        default:
            throw new Error(`[Gerador JS] Tipo de nó não suportado: "${no.tipo}"`)
    }
}