#!/usr/bin/env node

import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { foiExecutadoDiretamente, tratarErro } from '../CLI/main.js'

const REGISTER = fileURLToPath(new URL('../CLI/register.js', import.meta.url))

const USO = `Uso:
  bsx <arquivo.bs> [argumentos...]   compila em memória e executa direto
  bsx --help                         mostra esta ajuda

Qualquer argumento depois do arquivo é repassado para o programa .bs.`

/** Equivalente ao tsx: registra o loader e deixa o Node executar o .bs direto. */
export async function principal(argv = process.argv.slice(2)) {
    const [primeiro, ...resto] = argv

    if (!primeiro || primeiro === '--help' || primeiro === '-h') {
        console.log(USO)
        return
    }

    if (primeiro === '--version' || primeiro === '-v') {
        console.log('bsx 0.1.0')
        return
    }

    if (primeiro.startsWith('-')) {
        throw new Error(`opção desconhecida "${primeiro}"`)
    }

    const entrada = resolve(primeiro)
    const resultado = spawnSync(
        process.execPath,
        ['--import', pathToFileURL(REGISTER).href, entrada, ...resto],
        { stdio: 'inherit' }
    )

    if (resultado.error) throw resultado.error
    if (resultado.signal || resultado.status !== 0) {
        process.exitCode = resultado.status ?? 1
    }
}

if (foiExecutadoDiretamente(import.meta.url)) {
    principal().catch((erro) => tratarErro('bsx', erro))
}
