#!/usr/bin/env node

import { mkdir, writeFile } from 'node:fs/promises'
import { basename, dirname, relative, resolve } from 'node:path'

import { compilar } from '../CLI/compilador.js'
import { carregarConfiguracao } from '../CLI/config.js'

const USO = `Uso:
  bsc <arquivo.bs> [outro.bs ...] [-o <arquivo.js>]   compila .bs para .js
  bsc [-p <bsconfig.json>]                            compila os arquivos de "files"
  bsc --help                                          mostra esta ajuda

Opções:
  -o, --out <arquivo.js>   arquivo de saída (apenas com um arquivo de entrada)
      --outDir <pasta>     sobrescreve compilerOptions.outDir
      --rootDir <pasta>    sobrescreve compilerOptions.rootDir
      --noEmit             valida sem gravar os arquivos
  -p, --project <arquivo>  usa um bsconfig.json específico

A configuração é lida de bsconfig.json (ou do mais próximo encontrado acima).`

function tratarErro(erro) {
    console.error(`bsc: ${erro.message}`)
    process.exitCode = 1
}

function valorObrigatorio(argv, indice, opcao) {
    const valor = argv[indice]
    if (!valor || valor.startsWith('-')) {
        throw new Error(`a opção ${opcao} exige um valor`)
    }
    return valor
}

function interpretarArgumentos(argv) {
    const opcoes = {
        arquivos: [],
        saida: undefined,
        outDir: undefined,
        rootDir: undefined,
        noEmit: false,
        projeto: undefined,
        ajuda: false,
        versao: false
    }

    for (let i = 0; i < argv.length; i++) {
        const argumento = argv[i]

        switch (argumento) {
            case '--help':
            case '-h':
                opcoes.ajuda = true
                break
            case '--version':
            case '-v':
                opcoes.versao = true
                break
            case '--noEmit':
                opcoes.noEmit = true
                break
            case '-o':
            case '--out':
                opcoes.saida = valorObrigatorio(argv, ++i, argumento)
                break
            case '--outDir':
                opcoes.outDir = valorObrigatorio(argv, ++i, argumento)
                break
            case '--rootDir':
                opcoes.rootDir = valorObrigatorio(argv, ++i, argumento)
                break
            case '-p':
            case '--project':
                opcoes.projeto = valorObrigatorio(argv, ++i, argumento)
                break
            default:
                if (argumento.startsWith('-')) {
                    throw new Error(`opção desconhecida "${argumento}"`)
                }
                opcoes.arquivos.push(argumento)
        }
    }

    return opcoes
}

function caminhoSaida(entrada, opcoes, config) {
    const entradaAbsoluta = resolve(entrada)

    if (opcoes.saida) return resolve(opcoes.saida)

    const outDir = opcoes.outDir ?? config.compilerOptions.outDir
    if (!outDir) return entradaAbsoluta.replace(/\.bs$/i, '.js')

    const rootDir = opcoes.rootDir ?? config.compilerOptions.rootDir
    const base = rootDir ? resolve(config.diretorio, rootDir) : config.diretorio

    let relativo = relative(base, entradaAbsoluta)
    if (relativo.startsWith('..')) relativo = basename(entradaAbsoluta)

    return resolve(config.diretorio, outDir, relativo.replace(/\.bs$/i, '.js'))
}

/** Equivalente ao tsc: lê o fonte, valida e grava o JavaScript gerado. */
async function principal(argv = process.argv.slice(2)) {
    const opcoes = interpretarArgumentos(argv)

    if (opcoes.ajuda) {
        console.log(USO)
        return
    }

    if (opcoes.versao) {
        console.log('bsc 0.1.0')
        return
    }

    const config = await carregarConfiguracao({ projeto: opcoes.projeto })
    const arquivos = opcoes.arquivos.length ? opcoes.arquivos : config.arquivos

    if (!arquivos.length) {
        console.error(USO)
        process.exitCode = 1
        return
    }

    if (opcoes.saida && arquivos.length > 1) {
        throw new Error('-o só pode ser usado com um único arquivo de entrada')
    }

    const noEmit = opcoes.noEmit || config.compilerOptions.noEmit === true

    for (const arquivo of arquivos) {
        const js = compilar(arquivo)

        if (noEmit) continue

        const destino = caminhoSaida(arquivo, opcoes, config)
        await mkdir(dirname(destino), { recursive: true })
        await writeFile(destino, js, 'utf8')
        console.log(`gerado: ${destino}`)
    }
}

principal(process.argv.slice(2)).catch(tratarErro)
