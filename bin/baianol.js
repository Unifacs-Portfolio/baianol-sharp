#!/usr/bin/env node

import { foiExecutadoDiretamente, tratarErro } from '../CLI/main.js'
import { principal as bsc } from './bsc.js'
import { principal as bsx } from './bsx.js'

const USO = `Uso:
  baianol build <arquivo.bs> [-o <arquivo.js>]   alias de bsc
  baianol run <arquivo.bs>                       alias de bsx
  baianol <arquivo.bs>                           alias de bsx
  baianol --help                                 mostra esta ajuda

Use bsc e bsx diretamente para uma interface mais próxima de tsc/tsx.`

/** Mantém os comandos antigos como atalhos para bsc e bsx. */
export async function principal(argv = process.argv.slice(2)) {
    const [comando, ...argumentos] = argv

    if (!comando || comando === '--help' || comando === '-h') {
        console.log(USO)
        return
    }

    if (comando === '--version' || comando === '-v') {
        console.log('baianol 0.1.0')
        return
    }

    if (comando === 'build') return bsc(argumentos)
    if (comando === 'run') return bsx(argumentos)
    if (comando.toLowerCase().endsWith('.bs')) return bsx([comando, ...argumentos])

    console.error(`baianol: comando desconhecido "${comando}"\n${USO}`)
    process.exitCode = 1
}

if (foiExecutadoDiretamente(import.meta.url)) {
    principal().catch((erro) => tratarErro('baianol', erro))
}
