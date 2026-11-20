import { analisadorLexico } from './Analisadores/analisador_lexico.js'
import { analisadorSintatico, astParaMermaid } from './Analisadores/analisador_sintatico.js'
import { abrirDiagramaNoNavegador } from './Diagrama/visualizador_mermaid.js'

// ==========================================
// Exemplo de uso
// ==========================================

const codigoDeExemplo = `
  meu_rei calcularIdade(idade) {
    receba mensagem;
    oxente (idade >= 18 && idade !== 0) {
        mensagem = "Pode entrar, meu rei!";
    } vixe {
        mensagem = "Ainda não, pivete!";
    }
    tome mensagem;
  }

  receba usuario, status, resultado;
  usuario = namoral Pessoa(20, massa);
  criatura.ativo = liso;
  status = usuario.situacao;
  resultado = usuario.verificar("ok", 0x10);
  resultado = calcularIdade(20);

  paletada (resultado === paia || resultado == /erro/i) {
    resultado = (1 + 2) * 3 % 2;
    ;
  }
`
// Análise léxica: código-fonte -> tokens
const tokens = analisadorLexico(codigoDeExemplo)

// Análise sintática: tokens -> AST
const ast = analisadorSintatico(tokens)

// AST -> código Mermaid
const diagrama = astParaMermaid(ast)
console.log(diagrama)

// Gera o diagrama.html e abre no navegador
const caminho = await abrirDiagramaNoNavegador(diagrama)
console.log(`\nDiagrama salvo em: ${caminho}`)
