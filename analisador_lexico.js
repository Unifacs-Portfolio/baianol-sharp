/**
 * @typedef {Object} Posicao
 * @property {number} linha - A linha em que o token começa (baseada em 1).
 * @property {number} coluna - A coluna em que o token começa (baseada em 1).
 */

/**
 * @typedef {Object} Token
 * @property {string} tipo - O tipo do token.
 * @property {string} valor - O valor textual.
 * @property {Posicao} posicao - Informações de linha e coluna.
 */

/**
 * @typedef {Object} EspecificacaoLinguagem
 * @property {string[]} palavrasChave - Lista de palavras reservadas da linguagem.
 */

/**
 * Analisador Léxico de Alto Desempenho (Scanner Manual).
 * Varre a string usando charCodeAt e máquina de estados nativa.
 * 
 * @param {string} codigoFonte - A string contendo o código-fonte.
 * @param {EspecificacaoLinguagem} especificacoes - Configurações do vocabulário.
 * @returns {Token[]} Uma matriz de tokens identificados.
 */
function analisadorLexico(codigoFonte, especificacoes) {
    const tokens = [];
    const tamanho = codigoFonte.length;

    // Controles de estado posicional
    let cursor = 0;
    let linhaAtual = 1;
    let colunaAtual = 1;

    const setPalavrasChave = new Set(especificacoes.palavrasChave || []);

    // Função interna essencial para avançar o cursor e gerenciar a posição
    function avancar() {
        const code = codigoFonte.charCodeAt(cursor);
        cursor++;
        if (code === 10) { // '\n' obs.: funciona tanto para Windows (\r\n), quanto Unix (\n)
            linhaAtual++;
            colunaAtual = 1;
        } else {
            colunaAtual++;
        }
    }

    const ehDigito = (code) => code >= 48 && code <= 57; // [0-9]
    const ehLetraOuUnderscore = (code) =>
        (code >= 65 && code <= 90) || (code >= 97 && code <= 122) || (code === 95); // [a-zA-Z_]

    while (cursor < tamanho) {
        const charCode = codigoFonte.charCodeAt(cursor);

        // Armazena a posição de onde o token atual está começando
        const linhaToken = linhaAtual;
        const colunaToken = colunaAtual;

        // 1. Ignorar espaços em branco
        // 32(\s) 9(\t) 10(\n) 13(\r)
        if (charCode === 32 || charCode === 9 || charCode === 10 || charCode === 13) {
            avancar();
            continue;
        }

        // 2. Comentários (//)
        if (charCode === 47 && cursor + 1 < tamanho && codigoFonte.charCodeAt(cursor + 1) === 47) {
            avancar(); // Pula '/'
            avancar(); // Pula '/'
            while (cursor < tamanho && codigoFonte.charCodeAt(cursor) !== 10) {
                avancar();
            }
            continue; // Reinicia o loop, não gera token de comentário
        }

        // 3. Pontuações de 1 caractere
        const pontuacoes = { 40: '(', 41: ')', 123: '{', 125: '}', 91: '[', 93: ']', 59: ';', 44: ',' };
        if (pontuacoes[charCode]) {
            tokens.push({
                tipo: 'PONTUACAO',
                valor: pontuacoes[charCode],
                posicao: { linha: linhaToken, coluna: colunaToken }
            });
            avancar();
            continue;
        }

        // 4. Strings (Texto) delimitadas por aspas duplas (")
        if (charCode === 34) {
            const inicio = cursor;
            avancar(); // Pula a aspa de abertura

            while (cursor < tamanho && codigoFonte.charCodeAt(cursor) !== 34) {
                if (codigoFonte.charCodeAt(cursor) === 10) {
                    throw new Error(`Erro léxico na Linha ${linhaAtual}, Coluna ${colunaAtual}: Quebra de linha não permitida dentro de string.`);
                }
                avancar();
            }

            if (cursor >= tamanho) {
                throw new Error(`Erro léxico na Linha ${linhaToken}, Coluna ${colunaToken}: String não fechada.`);
            }

            avancar(); // Pula a aspa de fechamento
            tokens.push({
                tipo: 'TEXTO',
                valor: codigoFonte.slice(inicio, cursor),
                posicao: { linha: linhaToken, coluna: colunaToken }
            });
            continue;
        }

        // 5. Números (Inteiros e Decimais)
        if (ehDigito(charCode)) {
            const inicio = cursor;

            while (cursor < tamanho && ehDigito(codigoFonte.charCodeAt(cursor))) {
                avancar();
            }

            // Tratamento de ponto decimal
            if (cursor < tamanho && codigoFonte.charCodeAt(cursor) === 46) {
                avancar();
                while (cursor < tamanho && ehDigito(codigoFonte.charCodeAt(cursor))) {
                    avancar();
                }
            }

            tokens.push({
                tipo: 'NUMERO',
                valor: codigoFonte.slice(inicio, cursor),
                posicao: { linha: linhaToken, coluna: colunaToken }
            });
            continue;
        }

        // 6. Operadores Matemáticos e Lógicos
        // 43 = + (Adição)
        // 45 = - (Subtração)
        // 42 = * (Multiplicação)
        // 47 = / (Divisão)
        // 61 = = (Atribuição / Igualdade)
        // 62 = > (Maior que)
        // 60 = < (Menor que)
        // 33 = ! (Negação / Diferente)
        // 38 = & (AND bit a bit)
        // 124 = | (OR bit a bit)
        const isOperator = (c) => c === 43 || c === 45 || c === 42 || c === 47 || c === 61 || c === 62 || c === 60 || c === 33 || c === 38 || c === 124;
        if (isOperator(charCode)) {
            const inicio = cursor;
            while (cursor < tamanho && isOperator(codigoFonte.charCodeAt(cursor))) {
                avancar();
            }

            tokens.push({
                tipo: 'OPERADOR',
                valor: codigoFonte.slice(inicio, cursor),
                posicao: { linha: linhaToken, coluna: colunaToken }
            });
            continue;
        }

        // 7. Identificadores e Palavras-Chave
        if (ehLetraOuUnderscore(charCode)) {
            const inicio = cursor;

            while (cursor < tamanho && (ehLetraOuUnderscore(codigoFonte.charCodeAt(cursor)) || ehDigito(codigoFonte.charCodeAt(cursor)))) {
                avancar();
            }

            const valor = codigoFonte.slice(inicio, cursor);
            const tipo = setPalavrasChave.has(valor) ? 'PALAVRA_CHAVE' : 'IDENTIFICADOR';

            tokens.push({
                tipo,
                valor,
                posicao: { linha: linhaToken, coluna: colunaToken }
            });
            continue;
        }

        // 8. Tratamento de Erros
        throw new Error(`Erro léxico: Caractere inesperado "${codigoFonte[cursor]}" (ASCII: ${charCode}) na Linha ${linhaAtual}, Coluna ${colunaAtual}.`);
    }

    // Adiciona o token de fim de arquivo para ajudar na etapa do Parser
    tokens.push({
        tipo: 'EOF',
        valor: null,
        posicao: { linha: linhaAtual, coluna: colunaAtual }
    });

    return tokens;
}

// ==========================================
// Exemplo de uso
// ==========================================

const codigoDeExemplo = `
  // Variável declarada
  oxe numero = 10.5;

  bora (numero >= 5) {
      vixe "Funcionou certinho!";
  }
`;

const configBaianol = {
    palavrasChave: ['oxe', 'bora', 'vixe', 'laele']
};

const arrayDeTokens = analisadorLexico(codigoDeExemplo, configBaianol);

console.log(arrayDeTokens);

export default analisadorLexico