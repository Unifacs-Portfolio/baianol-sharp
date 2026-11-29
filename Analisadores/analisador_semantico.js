import { SyntaxKind } from './analisador_lexico.js';

/**
 * Analisador Semântico para a linguagem Baianol.
 * - Valida declaração de variáveis/funções por escopo.
 * - Impede a redeclaração no mesmo escopo.
 * - Garante o isolamento (sandboxing), bloqueando o uso de globais externas como console, process, etc.
 * 
 * @param {import('./analisador_sintatico.js').NoAST} ast 
 * @returns {import('./analisador_sintatico.js').NoAST} A AST validada.
 */
export function analisarSemantico(ast) {
    if (!ast) return ast;

    // Pilha de escopos (tabela de símbolos)
    const escopos = [new Set()];

    // Globais nativas permitidas explicitamente (funções/construtores da runtime)
    const globaisPermitidas = new Set(['Number', 'isNaN']);

    function escopoAtual() {
        return escopos[escopos.length - 1];
    }

    function entrarEscopo() {
        escopos.push(new Set());
    }

    function sairEscopo() {
        escopos.pop();
    }

    function declararSimbolo(nome, posicao) {
        if (escopoAtual().has(nome)) {
            const detalhePos = posicao ? `na Linha ${posicao.linha}, Coluna ${posicao.coluna}` : '';
            throw new Error(`Erro semântico ${detalhePos}: O identificador "${nome}" já foi declarado neste escopo.`);
        }
        escopoAtual().add(nome);
    }

    function verificarIdentificador(noIdentificador) {
        if (!noIdentificador) return;

        let nome = null;
        let posicao = null;

        if (typeof noIdentificador === 'string') {
            nome = noIdentificador;
        } else if (noIdentificador.tipo === 'identificador') {
            nome = noIdentificador.nome;
            posicao = noIdentificador.posicao;
        }

        if (!nome) return;

        // Procura da pilha mais interna (local) para a mais externa (global)
        for (let i = escopos.length - 1; i >= 0; i--) {
            if (escopos[i].has(nome)) return;
        }

        if (globaisPermitidas.has(nome)) return;

        const detalhePos = posicao ? ` na Linha ${posicao.linha}, Coluna ${posicao.coluna}` : '';
        throw new Error(
            `Erro semântico${detalhePos}: O identificador "${nome}" não foi declarado no Baianol. ` +
            `Acesso direto a APIs do JavaScript (como 'console' ou 'process') é proibido.`
        );
    }

    // Pré-passagem no escopo global para registrar todas as funções (Hoisting)
    if (ast.tipo === 'programa' && Array.isArray(ast.comandos)) {
        ast.comandos.forEach(cmd => {
            if (cmd && cmd.tipo === 'declaracao_funcao') {
                declararSimbolo(cmd.nome, cmd.posicao);
            }
        });
    }

    function visitar(no) {
        if (!no) return;

        switch (no.tipo) {
            case 'programa': {
                no.comandos.forEach(cmd => visitar(cmd));
                break;
            }

            case 'declaracao_funcao': {
                // O nome da função já foi registrado no escopo global no pré-passo acima
                entrarEscopo();
                no.parametros.forEach(p => declararSimbolo(p, no.posicao));
                no.corpo.forEach(cmd => visitar(cmd));
                if (no.retorno) visitar(no.retorno);
                sairEscopo();
                break;
            }

            case 'bloco': {
                entrarEscopo();
                no.comandos.forEach(cmd => visitar(cmd));
                sairEscopo();
                break;
            }

            case 'declaracao_variavel': {
                no.nomes.forEach(nome => declararSimbolo(nome, no.posicao));
                break;
            }

            case 'atribuicao': {
                verificarIdentificador(no.destino);
                visitar(no.valor);
                break;
            }

            case 'selecao': {
                verificarIdentificador(no.destino);
                visitar(no.receptor);
                // propriedade (no.propriedade) é acessada diretamente no objeto e não é validada como variável
                break;
            }

            case 'atualizacao': {
                visitar(no.receptor);
                visitar(no.valor);
                // propriedade (no.propriedade) é atribuída diretamente no objeto e não é validada como variável
                break;
            }

            case 'chamada_metodo': {
                verificarIdentificador(no.destino);
                visitar(no.receptor); // Bloqueia 'console' em console.log(...) se não tiver 'receba console;'
                no.argumentos.forEach(arg => visitar(arg));
                break;
            }

            case 'chamada_funcao': {
                verificarIdentificador(no.destino);
                verificarIdentificador(no.funcao);
                no.argumentos.forEach(arg => visitar(arg));
                break;
            }

            case 'alocacao': {
                verificarIdentificador(no.destino);
                verificarIdentificador(no.construtor);
                no.argumentos.forEach(arg => visitar(arg));
                break;
            }

            case 'condicional': {
                visitar(no.condicao);
                visitar(no.entao);
                if (no.senao) visitar(no.senao);
                break;
            }

            case 'repeticao': {
                visitar(no.condicao);
                visitar(no.corpo);
                break;
            }

            case 'retorno': {
                if (no.valor) visitar(no.valor);
                break;
            }

            case 'expressao_binaria': {
                visitar(no.esquerda);
                visitar(no.direita);
                break;
            }

            case 'identificador': {
                verificarIdentificador(no);
                break;
            }

            case 'este':
            case 'literal_numero':
            case 'literal_texto':
            case 'literal_booleano':
            case 'literal_nulo':
            case 'literal_regex':
            case 'comando_vazio':
                break;

            default:
                throw new Error(`Erro semântico: Tipo de nó não suportado: "${no.tipo}".`);
        }
    }

    visitar(ast);
    return ast;
}