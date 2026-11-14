const OP = { '==': '===', '!=': '!==' }

export function gerarJS(ast) {
    const bloco = (cmds, n) =>
        '{\n' + cmds.map(c => comando(c, n + 1)).join('\n') + '\n' + '    '.repeat(n) + '}'

    function comando(no, n) {
        const ind = '    '.repeat(n)
        switch (no.tipo) {
            case 'declaracao_funcao':
                return `${ind}function ${no.nome}(${no.parametros.join(', ')}) ${bloco(no.corpo, n)}`
            case 'declaracao_variavel':
                return `${ind}let ${no.nome} = ${expr(no.valor)};`
            case 'atribuicao':
                return `${ind}${no.nome} = ${expr(no.valor)};`
            case 'condicional': {
                let s = `${ind}if (${expr(no.condicao)}) ${bloco(no.corpo, n)}`
                if (no.senao) {
                    s += no.senao.length === 1 && no.senao[0].tipo === 'condicional'
                        ? ' else ' + comando(no.senao[0], n).trimStart()
                        : ` else ${bloco(no.senao, n)}`
                }
                return s
            }
            case 'repeticao':
                return `${ind}while (${expr(no.condicao)}) ${bloco(no.corpo, n)}`
            case 'retorno':
                return `${ind}return ${expr(no.valor)};`
            case 'saida':
                return `${ind}console.log(${expr(no.valor)});`
            case 'erro':
                return `${ind}throw new Error(${expr(no.mensagem)});`
            case 'chamada_funcao':
                return `${ind}${expr(no)};`
        }
        throw new Error(`Comando desconhecido: ${no.tipo}`)
    }

    function expr(no) {
        switch (no.tipo) {
            case 'literal_numero': return String(no.valor)
            case 'literal_texto': return JSON.stringify(no.valor)
            case 'identificador': return no.nome
            case 'chamada_funcao': return `${no.nome}(${no.argumentos.map(expr).join(', ')})`
            case 'expressao_binaria':
                return `(${expr(no.esquerda)} ${OP[no.operador] || no.operador} ${expr(no.direita)})`
        }
        throw new Error(`Expressão desconhecida: ${no.tipo}`)
    }

    return ast.comandos.map(c => comando(c, 0)).join('\n') + '\n'
}