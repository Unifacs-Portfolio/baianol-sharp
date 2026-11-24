/**
 * Transpilador Baianol -> JavaScript.
 * Recebe a AST do analisadorSintatico e converte para código JS válido.
 */
export function gerarJS(ast) {
    if (!ast) return ''
    return visitar(ast, 0)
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
            const cabecalho = `${indent}function ${no.nome}(${params}) {\n`
            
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
            return `${indent}let ${no.nomes.join(', ')};`
        }

        case 'comando_vazio': {
            return `${indent};`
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

        case 'chamada_metodo': {
            const receptorStr = visitar(no.receptor, 0)
            const argsStr = no.argumentos.map(arg => visitar(arg, 0)).join(', ')
            return `${indent}${no.destino} = ${receptorStr}.${no.metodo}(${argsStr});`
        }

        case 'chamada_funcao': {
            const argsStr = no.argumentos.map(arg => visitar(arg, 0)).join(', ')
            return `${indent}${no.destino} = ${no.funcao}(${argsStr});`
        }

        case 'alocacao': {
            const argsStr = no.argumentos.map(arg => visitar(arg, 0)).join(', ')
            return `${indent}${no.destino} = new ${no.construtor}(${argsStr});`
        }

        case 'expressao_binaria': {
            const esqStr = visitar(no.esquerda, 0)
            const dirStr = visitar(no.direita, 0)
            return `(${esqStr} ${no.operador} ${dirStr})`
        }

        case 'este':
            return 'this'

        case 'identificador':
            return no.nome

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