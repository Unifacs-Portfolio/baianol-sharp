import fs from 'node:fs/promises'
import { SyntaxKind, analisadorLexico } from './analisador_lexico.js'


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
const tokens = analisadorLexico(codigoDeExemplo, especificacoes)
console.log(SyntaxKind)
console.log(tokens)