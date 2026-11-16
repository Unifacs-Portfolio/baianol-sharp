import fs from 'node:fs/promises'
import { analisadorLexico } from './Analisadores/analisador_lexico.js'
import { analisadorSintatico, astParaMermaid } from './Analisadores/analisador_sintatico.js'
import { abrirDiagramaNoNavegador } from './Diagrama/visualizador_mermaid.js'


const filePath = new URL('./subdialeto_baianol.json', import.meta.url)
const especificacoes = JSON.parse(await fs.readFile(filePath, { encoding: 'utf8' }))

// ==========================================
// Exemplo de uso
// ==========================================

const codigoDeExemplo = `
  meu_rei calcularIdade(idade) {
    oxente (idade >= 18) {
        tome "Pode entrar, meu rei!";
    } vixe {
        tome "Ainda não, pivete!";
    }
  }
`
// 1. Análise léxica: código-fonte -> tokens
const tokens = analisadorLexico(codigoDeExemplo, especificacoes)

// 2. Análise sintática: tokens -> AST
const ast = analisadorSintatico(tokens)

// 3. AST -> código Mermaid
const diagrama = astParaMermaid(ast)
console.log(diagrama)

// 4. Gera o diagrama.html e abre no navegador
const caminho = await abrirDiagramaNoNavegador(diagrama)
console.log(`\nDiagrama salvo em: ${caminho}`)
