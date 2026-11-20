import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export function foiExecutadoDiretamente(urlModulo) {
    if (!process.argv[1]) return false
    return resolve(process.argv[1]) === fileURLToPath(urlModulo)
}

export function tratarErro(prefixo, erro) {
    console.error(`${prefixo}: ${erro.message}`)
    process.exitCode = 1
}
